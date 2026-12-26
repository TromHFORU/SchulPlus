from django.db import transaction
from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

from .models import FeeRecord, MonthlyProgress, Student, TeacherProfile, User


class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        token['role'] = user.role
        token['username'] = user.username
        return token

    def validate(self, attrs):
        data = super().validate(attrs)
        data['role'] = self.user.role
        data['username'] = self.user.username
        return data


class StudentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Student
        exclude = ['parent_code']
        read_only_fields = ['parent_user']

    def to_representation(self, instance):
        data = super().to_representation(instance)
        request = self.context.get('request')
        # Only the principal may see the registration code
        if request and getattr(request.user, 'role', None) == 'principal':
            data['parent_code'] = instance.parent_code
        return data


class MonthlyProgressSerializer(serializers.ModelSerializer):
    test_score = serializers.IntegerField(min_value=0, max_value=100)
    homework_rate = serializers.IntegerField(min_value=0, max_value=100)

    class Meta:
        model = MonthlyProgress
        fields = '__all__'


class ParentRegisterSerializer(serializers.Serializer):
    username = serializers.CharField(max_length=150)
    email = serializers.EmailField(required=False, allow_blank=True)
    password = serializers.CharField(write_only=True, min_length=6)
    student_id = serializers.CharField(max_length=20)
    parent_code = serializers.CharField(write_only=True, max_length=12)

    def validate_username(self, value):
        if User.objects.filter(username=value).exists():
            raise serializers.ValidationError('This username is already taken.')
        return value

    def validate(self, attrs):
        student = Student.objects.filter(
            student_id=attrs['student_id'],
            parent_code=attrs['parent_code'].upper(),
            parent_user__isnull=True,
        ).first()
        if not student:
            # One message for every case, so IDs cannot be probed
            raise serializers.ValidationError(
                'Student ID or parent code is incorrect, or already used. Contact the school.'
            )
        attrs['student'] = student
        return attrs

    @transaction.atomic
    def create(self, validated_data):
        user = User.objects.create_user(
            username=validated_data['username'],
            email=validated_data.get('email', ''),
            password=validated_data['password'],
            role='parent',
        )
        linked = Student.objects.filter(
            pk=validated_data['student'].pk, parent_user__isnull=True
        ).update(parent_user=user)
        if not linked:
            raise serializers.ValidationError('This student is already linked.')
        return user


class FeeRecordSerializer(serializers.ModelSerializer):
    student_code = serializers.CharField(source='student.student_id', read_only=True)
    student_name = serializers.CharField(source='student.name', read_only=True)
    grade = serializers.CharField(source='student.grade', read_only=True)
    amount = serializers.DecimalField(max_digits=10, decimal_places=2, min_value=1)

    class Meta:
        model = FeeRecord
        fields = ['id', 'invoice', 'student', 'student_code', 'student_name', 'grade', 'amount', 'due_date', 'status']


class TeacherProfileSerializer(serializers.ModelSerializer):
    username = serializers.CharField(write_only=True, max_length=150)
    password = serializers.CharField(write_only=True, min_length=6)
    full_name = serializers.CharField(write_only=True, max_length=150)
    name = serializers.SerializerMethodField(read_only=True)

    class Meta:
        model = TeacherProfile
        fields = ['id', 'staff_id', 'name', 'full_name', 'username', 'password', 'subject', 'class_teacher', 'phone', 'status']

    def get_name(self, obj):
        return obj.user.get_full_name() or obj.user.username

    def validate_username(self, value):
        if User.objects.filter(username=value).exists():
            raise serializers.ValidationError('This username is already taken.')
        return value

    @transaction.atomic
    def create(self, validated_data):
        user = User.objects.create_user(
            username=validated_data.pop('username'),
            password=validated_data.pop('password'),
            first_name=validated_data.pop('full_name'),
            role='teacher',
        )
        return TeacherProfile.objects.create(user=user, **validated_data)