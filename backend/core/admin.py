from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from .models import User, Student, AttendanceRecord, MonthlyProgress

@admin.register(User)
class CustomUserAdmin(UserAdmin):
    list_display = ('username', 'email', 'role', 'is_staff')
    list_filter = ('role', 'is_staff')
    fieldsets = UserAdmin.fieldsets + (
        ('School Role', {'fields': ('role',)}),
    )
    add_fieldsets = UserAdmin.add_fieldsets + (
        ('School Role', {'fields': ('role',)}),
    )

@admin.register(Student)
class StudentAdmin(admin.ModelAdmin):
    list_display = ('student_id', 'name', 'grade', 'guardian', 'parent_user', 'fee_status')
    search_fields = ('student_id', 'name', 'guardian')
    list_filter = ('grade', 'fee_status')

@admin.register(AttendanceRecord)
class AttendanceAdmin(admin.ModelAdmin):
    list_display = ('student', 'date', 'is_present')
    list_filter = ('date', 'is_present')

@admin.register(MonthlyProgress)
class MonthlyProgressAdmin(admin.ModelAdmin):
    list_display = ('student', 'subject', 'test_score', 'homework_rate', 'behavior_rating')
from .models import FeeRecord

@admin.register(FeeRecord)
class FeeRecordAdmin(admin.ModelAdmin):
    list_display = ('invoice', 'student', 'amount', 'due_date', 'status')
    list_filter = ('status',)
from .models import TeacherProfile

@admin.register(TeacherProfile)
class TeacherProfileAdmin(admin.ModelAdmin):
    list_display = ('staff_id', 'user', 'subject', 'class_teacher', 'status')
    list_filter = ('status', 'class_teacher')
