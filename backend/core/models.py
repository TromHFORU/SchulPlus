import secrets

from django.contrib.auth.models import AbstractUser
from django.db import models
from django.utils import timezone

CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'  # no look-alikes (0/O, 1/I)


def make_parent_code():
    return ''.join(secrets.choice(CODE_ALPHABET) for _ in range(8))


class User(AbstractUser):
    ROLE_CHOICES = (
        ('principal', 'Principal'),
        ('teacher', 'Teacher'),
        ('parent', 'Parent'),
    )
    role = models.CharField(max_length=20, choices=ROLE_CHOICES, default='parent')


class Student(models.Model):
    student_id = models.CharField(max_length=20, unique=True)
    name = models.CharField(max_length=120)
    grade = models.CharField(max_length=30)
    guardian = models.CharField(max_length=120)
    phone = models.CharField(max_length=20)
    parent_user = models.ForeignKey(
        User, on_delete=models.SET_NULL, null=True, blank=True, related_name='children'
    )
    parent_code = models.CharField(max_length=12, blank=True, editable=False)
    status = models.CharField(max_length=30, default='Active')
    fee_status = models.CharField(max_length=30, default='Pending')

    def save(self, *args, **kwargs):
        if not self.parent_code:
            self.parent_code = make_parent_code()
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.student_id} - {self.name}"


class AttendanceRecord(models.Model):
    student = models.ForeignKey(Student, on_delete=models.CASCADE, related_name='attendance')
    date = models.DateField(default=timezone.localdate)
    is_present = models.BooleanField(default=True)

    class Meta:
        unique_together = ('student', 'date')


class MonthlyProgress(models.Model):
    student = models.ForeignKey(Student, on_delete=models.CASCADE, related_name='progress')
    subject = models.CharField(max_length=60)
    test_score = models.IntegerField()
    homework_rate = models.IntegerField()
    behavior_rating = models.CharField(max_length=30, default='Good')
    teacher_remark = models.CharField(max_length=255, blank=True)


class FeeRecord(models.Model):
    STATUS_CHOICES = (
        ('Paid', 'Paid'),
        ('Pending', 'Pending'),
        ('Overdue', 'Overdue'),
    )
    invoice = models.CharField(max_length=20, unique=True)
    student = models.ForeignKey(Student, on_delete=models.CASCADE, related_name='fees')
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    due_date = models.DateField()
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='Pending')

    def __str__(self):
        return f"{self.invoice} - {self.student.name}"


class TeacherProfile(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='teacher_profile')
    staff_id = models.CharField(max_length=20, unique=True)
    subject = models.CharField(max_length=80)
    class_teacher = models.CharField(max_length=30)
    phone = models.CharField(max_length=20)
    status = models.CharField(max_length=20, default='Present')

    def __str__(self):
        return f"{self.staff_id} - {self.user.get_full_name() or self.user.username}"