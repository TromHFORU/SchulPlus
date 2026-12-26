export const schoolStats = [
  { id: 1, label: 'Total Students', value: '1,240', change: '+32 this term', type: 'blue' },
  { id: 2, label: 'Teaching Staff', value: '68', change: '4 on leave today', type: 'purple' },
  { id: 3, label: "Today's Attendance", value: '94.2%', change: '+1.5% vs yesterday', type: 'green' },
  { id: 4, label: 'Pending Fees', value: 'NPR 4,85,000', change: '42 students overdue', type: 'amber' },
];

export const recentAdmissions = [
  { id: 'STU-1041', name: 'Aarav Sharma', grade: 'Grade 8', guardian: 'Ramesh Sharma', phone: '9841234567', status: 'Active', feeStatus: 'Paid' },
  { id: 'STU-1042', name: 'Sita Rai', grade: 'Grade 5', guardian: 'Bina Rai', phone: '9804567890', status: 'Active', feeStatus: 'Pending' },
  { id: 'STU-1043', name: 'Nabin Thapa', grade: 'Grade 10', guardian: 'Hari Thapa', phone: '9851098765', status: 'Active', feeStatus: 'Paid' },
  { id: 'STU-1044', name: 'Priya Gurung', grade: 'Grade 7', guardian: 'Suman Gurung', phone: '9812340987', status: 'Pending Docs', feeStatus: 'Overdue' },
];

export const teachersList = [
  { id: 'TCH-201', name: 'Anil Karki', subject: 'Mathematics', classTeacher: 'Grade 10', phone: '9842112233', status: 'Present' },
  { id: 'TCH-202', name: 'Sunita Adhikari', subject: 'Science', classTeacher: 'Grade 8', phone: '9803445566', status: 'Present' },
  { id: 'TCH-203', name: 'Bikash Limbu', subject: 'English', classTeacher: 'Grade 9', phone: '9849778899', status: 'On Leave' },
  { id: 'TCH-204', name: 'Meena Shrestha', subject: 'Computer Science', classTeacher: 'Grade 7', phone: '9818223344', status: 'Present' },
];

export const attendanceSummary = [
  { grade: 'Grade 10', total: 120, present: 115, absent: 5, percentage: '95.8%' },
  { grade: 'Grade 9', total: 118, present: 110, absent: 8, percentage: '93.2%' },
  { grade: 'Grade 8', total: 125, present: 119, absent: 6, percentage: '95.2%' },
  { grade: 'Grade 7', total: 110, present: 101, absent: 9, percentage: '91.8%' },
];

export const feeRecords = [
  { invoice: 'INV-501', studentId: 'STU-1041', name: 'Aarav Sharma', grade: 'Grade 8', amount: 'NPR 12,500', dueDate: '2083-08-15', status: 'Paid' },
  { invoice: 'INV-502', studentId: 'STU-1042', name: 'Sita Rai', grade: 'Grade 5', amount: 'NPR 10,000', dueDate: '2083-08-15', status: 'Pending' },
  { invoice: 'INV-503', studentId: 'STU-1044', name: 'Priya Gurung', grade: 'Grade 7', amount: 'NPR 11,500', dueDate: '2083-07-30', status: 'Overdue' },
];
