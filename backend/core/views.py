import io
import zipfile

import openpyxl
from django.db.models import Count, Sum
from django.http import HttpResponse
from django.utils import timezone
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle
from rest_framework import generics, permissions, status
from rest_framework.parsers import MultiPartParser
from rest_framework.response import Response
from rest_framework.throttling import AnonRateThrottle
from rest_framework.views import APIView
from rest_framework_simplejwt.views import TokenObtainPairView

from .models import AttendanceRecord, FeeRecord, MonthlyProgress, Student, TeacherProfile, User
from .serializers import (
    CustomTokenObtainPairSerializer,
    FeeRecordSerializer,
    MonthlyProgressSerializer,
    ParentRegisterSerializer,
    StudentSerializer,
    TeacherProfileSerializer,
)


# ---------- Permissions ----------
class HasRole(permissions.BasePermission):
    roles = ()

    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.role in self.roles


class IsPrincipal(HasRole):
    roles = ('principal',)


class IsTeacher(HasRole):
    roles = ('teacher',)


class IsParent(HasRole):
    roles = ('parent',)


class IsStaffRole(HasRole):
    roles = ('principal', 'teacher')


def refresh_fee_status(student):
    """Set the student's overall status from all of their invoices."""
    unpaid = student.fees.exclude(status='Paid')
    if unpaid.filter(status='Overdue').exists():
        student.fee_status = 'Overdue'
    elif unpaid.exists():
        student.fee_status = 'Pending'
    else:
        student.fee_status = 'Paid'
    student.save(update_fields=['fee_status'])


def attendance_stats(student):
    total = student.attendance.count()
    present = student.attendance.filter(is_present=True).count()
    rate = round(present / total * 100, 1) if total else None
    return rate, present, total


# ---------- Auth ----------
class CustomLoginView(TokenObtainPairView):
    serializer_class = CustomTokenObtainPairSerializer


class RegisterThrottle(AnonRateThrottle):
    scope = 'register'
    rate = '10/hour'  # slows down code guessing


class ParentRegisterView(generics.CreateAPIView):
    throttle_classes = [RegisterThrottle]
    serializer_class = ParentRegisterSerializer
    permission_classes = [permissions.AllowAny]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(
            {'message': 'Parent account created and linked to your child! Please sign in.'},
            status=status.HTTP_201_CREATED,
        )


# ---------- Students ----------
class SampleExcelTemplateView(APIView):
    permission_classes = [IsPrincipal]

    def get(self, request):
        wb = openpyxl.Workbook()
        ws = wb.active
        ws.title = 'StudentsTemplate'
        ws.append(['student_id', 'name', 'grade', 'guardian', 'phone', 'fee_status'])
        ws.append(['STU-1051', 'Aarav Sharma', 'Grade 8', 'Ramesh Sharma', '9841234567', 'Paid'])

        response = HttpResponse(
            content_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        )
        response['Content-Disposition'] = 'attachment; filename="student_import_template.xlsx"'
        wb.save(response)
        return response


class StudentListCreateView(generics.ListCreateAPIView):
    queryset = Student.objects.all().order_by('-id')
    serializer_class = StudentSerializer

    def get_permissions(self):
        if self.request.method == 'POST':
            return [IsPrincipal()]
        return [IsStaffRole()]


class StudentExcelUploadView(APIView):
    permission_classes = [IsPrincipal]
    parser_classes = [MultiPartParser]

    def post(self, request):
        excel_file = request.FILES.get('file')
        if not excel_file or not excel_file.name.lower().endswith('.xlsx'):
            return Response({'error': 'Upload a valid .xlsx file'}, status=400)

        try:
            sheet = openpyxl.load_workbook(excel_file, data_only=True).active
        except (zipfile.BadZipFile, KeyError):
            return Response({'error': 'The file could not be read as .xlsx'}, status=400)

        created_count, updated_count, skipped = 0, 0, []

        for number, row in enumerate(sheet.iter_rows(min_row=2, values_only=True), start=2):
            cells = ['' if v is None else str(v).strip() for v in row][:6]
            cells += [''] * (6 - len(cells))
            if not any(cells):
                continue
            student_id, name, grade, guardian, phone, fee_status = cells
            if not student_id or not name or not grade:
                skipped.append(number)
                continue

            _, created = Student.objects.update_or_create(
                student_id=student_id,
                defaults={
                    'name': name,
                    'grade': grade,
                    'guardian': guardian,
                    'phone': phone,
                    'fee_status': fee_status or 'Pending',
                },
            )
            created_count += int(created)
            updated_count += int(not created)

        message = f'Imported: {created_count} added, {updated_count} updated.'
        if skipped:
            message += f" Skipped incomplete rows: {', '.join(map(str, skipped))}."
        return Response({'message': message})


# ---------- Teacher ----------
class TeacherRollCallView(APIView):
    permission_classes = [IsTeacher]

    def post(self, request):
        records = request.data.get('records', [])
        today = timezone.localdate()
        for item in records:
            AttendanceRecord.objects.update_or_create(
                student_id=item['student_id'],
                date=today,
                defaults={'is_present': item['is_present']},
            )
        return Response({'message': 'Attendance saved for today!'})


class TeacherProgressCreateView(generics.CreateAPIView):
    queryset = MonthlyProgress.objects.all()
    serializer_class = MonthlyProgressSerializer
    permission_classes = [IsTeacher]


# ---------- Parent ----------
class ParentChildDashboardView(APIView):
    permission_classes = [IsParent]

    def get(self, request):
        student = Student.objects.filter(parent_user=request.user).first()
        if not student:
            return Response({'error': 'No student linked to this parent account.'}, status=404)

        rate, present, total = attendance_stats(student)
        return Response({
            'student': StudentSerializer(student).data,
            'attendance_rate': rate,
            'present_days': present,
            'total_days': total,
            'subjects': MonthlyProgressSerializer(student.progress.all().order_by('-id'), many=True).data,
            'invoices': FeeRecordSerializer(student.fees.all().order_by('-id'), many=True).data,
        })


# ---------- Principal ----------
class PrincipalDashboardStatsView(APIView):
    permission_classes = [IsPrincipal]

    def get(self, request):
        total_students = Student.objects.count()
        total_teachers = User.objects.filter(role='teacher').count()

        today_records = AttendanceRecord.objects.filter(date=timezone.localdate())
        total_today = today_records.count()
        present_today = today_records.filter(is_present=True).count()
        rate = f'{round(present_today / total_today * 100, 1)}%' if total_today else '0%'

        pending_total = FeeRecord.objects.exclude(status='Paid').aggregate(total=Sum('amount'))['total'] or 0
        overdue_count = FeeRecord.objects.filter(status='Overdue').count()

        return Response({
            'stats': [
                {'id': 1, 'label': 'Total Students', 'value': str(total_students), 'change': 'Active roster', 'type': 'blue'},
                {'id': 2, 'label': 'Teaching Staff', 'value': str(total_teachers), 'change': 'Registered faculty', 'type': 'purple'},
                {'id': 3, 'label': "Today's Attendance", 'value': rate, 'change': f'{present_today}/{total_today} marked today', 'type': 'green'},
                {'id': 4, 'label': 'Pending Fees', 'value': f'NPR {pending_total:,.0f}', 'change': f'{overdue_count} overdue invoices', 'type': 'amber'},
            ],
            'recent_admissions': StudentSerializer(Student.objects.order_by('-id')[:5], many=True).data,
        })


class FeeListCreateView(generics.ListCreateAPIView):
    queryset = FeeRecord.objects.select_related('student').order_by('-id')
    serializer_class = FeeRecordSerializer
    permission_classes = [IsPrincipal]

    def perform_create(self, serializer):
        fee = serializer.save()
        refresh_fee_status(fee.student)


class FeeMarkPaidView(APIView):
    permission_classes = [IsPrincipal]

    def patch(self, request, pk):
        fee = FeeRecord.objects.select_related('student').filter(pk=pk).first()
        if not fee:
            return Response({'error': 'Invoice not found'}, status=404)
        fee.status = 'Paid'
        fee.save()
        refresh_fee_status(fee.student)
        return Response(FeeRecordSerializer(fee).data)


class TeacherListCreateView(generics.ListCreateAPIView):
    queryset = TeacherProfile.objects.select_related('user').order_by('staff_id')
    serializer_class = TeacherProfileSerializer
    permission_classes = [IsPrincipal]


class TeacherStatusToggleView(APIView):
    permission_classes = [IsPrincipal]

    def patch(self, request, pk):
        teacher = TeacherProfile.objects.filter(pk=pk).first()
        if not teacher:
            return Response({'error': 'Teacher not found'}, status=404)
        teacher.status = 'On Leave' if teacher.status == 'Present' else 'Present'
        teacher.save()
        return Response(TeacherProfileSerializer(teacher).data)


class AttendanceSummaryView(APIView):
    permission_classes = [IsPrincipal]

    def get(self, request):
        query_date = request.query_params.get('date') or str(timezone.localdate())
        grades = Student.objects.values('grade').annotate(total=Count('id')).order_by('grade')
        summary = []

        for g in grades:
            records = AttendanceRecord.objects.filter(student__grade=g['grade'], date=query_date)
            present = records.filter(is_present=True).count()
            absent = records.filter(is_present=False).count()
            marked = present + absent
            summary.append({
                'grade': g['grade'],
                'total': g['total'],
                'present': present,
                'absent': absent,
                'percentage': f'{round(present / marked * 100, 1)}%' if marked else 'Not Marked',
            })

        return Response({'date': query_date, 'summary': summary})


# ---------- PDFs ----------
def pdf_response(elements, filename):
    buffer = io.BytesIO()
    SimpleDocTemplate(buffer, pagesize=A4).build(elements)
    response = HttpResponse(buffer.getvalue(), content_type='application/pdf')
    response['Content-Disposition'] = f'attachment; filename="{filename}"'
    return response


class FeeReceiptPDFView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, pk):
        fee = FeeRecord.objects.select_related('student').filter(pk=pk).first()
        if not fee:
            return Response({'error': 'Invoice not found'}, status=404)

        # Only the principal or the child's own parent
        is_own_parent = request.user.role == 'parent' and fee.student.parent_user == request.user
        if request.user.role != 'principal' and not is_own_parent:
            return Response({'error': 'Unauthorized'}, status=403)

        styles = getSampleStyleSheet()
        paid = fee.status == 'Paid'
        data = [
            ['Invoice No:', fee.invoice, 'Status:', fee.status.upper()],
            ['Student Name:', fee.student.name, 'Student ID:', fee.student.student_id],
            ['Class / Grade:', fee.student.grade, 'Due Date:', str(fee.due_date)],
            ['Guardian Name:', fee.student.guardian, 'Contact:', fee.student.phone],
            ['Total Tuition Amount:', f'NPR {fee.amount:,.2f}', '', ''],
        ]
        table = Table(data, colWidths=[140, 140, 90, 110])
        table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#f1f5f9')),
            ('FONTNAME', (0, 0), (0, -1), 'Helvetica-Bold'),
            ('FONTNAME', (2, 0), (2, -1), 'Helvetica-Bold'),
            ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#cbd5e1')),
            ('PADDING', (0, 0), (-1, -1), 8),
        ]))
        elements = [
            Paragraph('<b>SCHULPLUS SECONDARY SCHOOL</b>', styles['Title']),
            Paragraph('Official Tuition Fee Receipt' if paid else 'Tuition Fee Invoice (Unpaid)', styles['Heading2']),
            Spacer(1, 14),
            table,
            Spacer(1, 30),
            Paragraph('Authorized Signature: _______________________', styles['Normal']),
        ]
        name = 'Receipt' if paid else 'Invoice'
        return pdf_response(elements, f'{name}_{fee.invoice}.pdf')


class StudentReportCardPDFView(APIView):
    permission_classes = [IsParent]

    def get(self, request):
        student = Student.objects.filter(parent_user=request.user).first()
        if not student:
            return Response({'error': 'No linked student found'}, status=404)

        rate, present, total = attendance_stats(student)
        attendance = f'{rate}% ({present}/{total} days)' if total else 'Not recorded'
        styles = getSampleStyleSheet()

        rows = [['Subject', 'Test Score (100)', 'Homework Rate', 'Behavior', 'Teacher Remark']]
        for sub in student.progress.all():
            rows.append([sub.subject, str(sub.test_score), f'{sub.homework_rate}%',
                         sub.behavior_rating, sub.teacher_remark or '—'])
        if len(rows) == 1:
            rows.append(['No evaluations recorded yet', '-', '-', '-', '-'])

        table = Table(rows, colWidths=[100, 95, 90, 80, 130])
        table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#1e293b')),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
            ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
            ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#cbd5e1')),
            ('PADDING', (0, 0), (-1, -1), 8),
        ]))
        info = (f'<b>Student:</b> {student.name} ({student.student_id}) | '
                f'<b>Class:</b> {student.grade} | <b>Attendance:</b> {attendance}')
        elements = [
            Paragraph('<b>SCHULPLUS SECONDARY SCHOOL</b>', styles['Title']),
            Paragraph('Monthly Academic &amp; Behavior Report Card', styles['Heading2']),
            Spacer(1, 12),
            Paragraph(info, styles['Normal']),
            Spacer(1, 16),
            table,
            Spacer(1, 30),
            Paragraph('Principal Signature: _______________________', styles['Normal']),
        ]
        return pdf_response(elements, f'ReportCard_{student.student_id}.pdf')