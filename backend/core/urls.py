from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView
from .views import (
    CustomLoginView,
    ParentRegisterView,
    SampleExcelTemplateView,
    StudentListCreateView,
    StudentExcelUploadView,
    TeacherRollCallView,
    TeacherProgressCreateView,
    ParentChildDashboardView,
)
from .views import PrincipalDashboardStatsView, FeeListCreateView, FeeMarkPaidView
from .views import TeacherListCreateView, TeacherStatusToggleView, AttendanceSummaryView
from .views import FeeReceiptPDFView, StudentReportCardPDFView

urlpatterns = [
    path('auth/login/', CustomLoginView.as_view(), name='token_obtain_pair'),
    path('auth/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('auth/register-parent/', ParentRegisterView.as_view(), name='register-parent'),
    path('students/', StudentListCreateView.as_view(), name='student-list'),
    path('students/template/', SampleExcelTemplateView.as_view(), name='student-template'),
    path('students/upload-excel/', StudentExcelUploadView.as_view(), name='student-upload'),
    path('teacher/roll-call/', TeacherRollCallView.as_view(), name='teacher-roll-call'),
    path('teacher/progress/', TeacherProgressCreateView.as_view(), name='teacher-progress'),
    path('parent/dashboard/', ParentChildDashboardView.as_view(), name='parent-dashboard'),
    path('principal/dashboard/', PrincipalDashboardStatsView.as_view(), name='principal-dashboard'),
    path('fees/', FeeListCreateView.as_view(), name='fee-list-create'),
    path('fees/<int:pk>/mark-paid/', FeeMarkPaidView.as_view(), name='fee-mark-paid'),
    path('teachers/', TeacherListCreateView.as_view(), name='teacher-list-create'),
    path('teachers/<int:pk>/toggle-status/', TeacherStatusToggleView.as_view(), name='teacher-toggle'),
    path('attendance/summary/', AttendanceSummaryView.as_view(), name='attendance-summary'),
    path('fees/<int:pk>/receipt-pdf/', FeeReceiptPDFView.as_view(), name='fee-receipt-pdf'),
        path('parent/report-card-pdf/', StudentReportCardPDFView.as_view(), name='report-card-pdf'),
]





