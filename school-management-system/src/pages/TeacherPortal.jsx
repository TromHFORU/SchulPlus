import { useState, useEffect } from 'react';
import { CheckCircle, XCircle, Save } from 'lucide-react';
import { authFetch } from '../utils/api';
import './PrincipalDashboard.css';

function TeacherPortal() {
  const [students, setStudents] = useState([]);
  const [attendance, setAttendance] = useState({});
  const [statusMsg, setStatusMsg] = useState('');
  const [markForm, setMarkForm] = useState({
    student: '',
    subject: 'Mathematics',
    test_score: '',
    homework_rate: '',
    behavior_rating: 'Excellent',
    teacher_remark: '',
  });

  useEffect(() => {
    async function loadStudents() {
      const res = await authFetch('/students/');
      if (res.ok) {
        const data = await res.json();
        setStudents(data);
        setAttendance(data.reduce((acc, s) => ({ ...acc, [s.id]: true }), {}));
        if (data.length > 0) setMarkForm((f) => ({ ...f, student: data[0].id }));
      }
    }
    loadStudents();
  }, []);

  async function submitRollCall() {
    const records = Object.entries(attendance).map(([student_id, is_present]) => ({
      student_id: Number(student_id),
      is_present,
    }));
    const res = await authFetch('/teacher/roll-call/', {
      method: 'POST',
      body: JSON.stringify({ records }),
    });
    if (res.ok) setStatusMsg('Daily roll call saved to database!');
  }

  async function submitMarks(e) {
    e.preventDefault();
    const res = await authFetch('/teacher/progress/', {
      method: 'POST',
      body: JSON.stringify(markForm),
    });
    if (res.ok) {
      setStatusMsg('Monthly subject performance saved!');
      setMarkForm({ ...markForm, test_score: '', homework_rate: '', teacher_remark: '' });
    }
  }

  return (
    <div className="principal-dashboard">
      <header className="dashboard-header">
        <div>
          <h1>Teacher Workspace</h1>
          <p>Submit live attendance and monthly subject evaluations</p>
        </div>
        <button className="btn-primary" onClick={submitRollCall}>
          <Save size={18} /> Save Today's Roll Call
        </button>
      </header>

      {statusMsg && <div className="badge badge-success" style={{ padding: '0.75rem', borderRadius: '8px' }}>{statusMsg}</div>}

      <section className="table-card">
        <h3>Daily Roll Call</h3>
        <table className="data-table">
          <thead>
            <tr><th>ID</th><th>Name</th><th>Grade</th><th>Status</th></tr>
          </thead>
          <tbody>
            {students.map((s) => (
              <tr key={s.id}>
                <td className="font-mono">{s.student_id}</td>
                <td className="font-semibold">{s.name}</td>
                <td>{s.grade}</td>
                <td>
                  <button
                    className={`badge ${attendance[s.id] ? 'badge-success' : 'badge-overdue'}`}
                    style={{ border: 'none', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                    onClick={() => setAttendance({ ...attendance, [s.id]: !attendance[s.id] })}
                  >
                    {attendance[s.id] ? <CheckCircle size={14} /> : <XCircle size={14} />}
                    {attendance[s.id] ? 'Present' : 'Absent'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="table-card">
        <h3>Log Monthly Subject Performance</h3>
        <form onSubmit={submitMarks} className="modal-form">
          <label>
            Student
            <select value={markForm.student} onChange={(e) => setMarkForm({ ...markForm, student: e.target.value })}>
              {students.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.student_id})</option>)}
            </select>
          </label>
          <label>
            Subject
            <input type="text" required value={markForm.subject} onChange={(e) => setMarkForm({ ...markForm, subject: e.target.value })} />
          </label>
          <label>
            Test Score (out of 100)
            <input type="number" required min="0" max="100" value={markForm.test_score} onChange={(e) => setMarkForm({ ...markForm, test_score: e.target.value })} />
          </label>
          <label>
            Homework Completion (%)
            <input type="number" required min="0" max="100" value={markForm.homework_rate} onChange={(e) => setMarkForm({ ...markForm, homework_rate: e.target.value })} />
          </label>
          <label>
            Teacher Remark
            <input type="text" value={markForm.teacher_remark} onChange={(e) => setMarkForm({ ...markForm, teacher_remark: e.target.value })} />
          </label>
          <button type="submit" className="btn-primary">Submit Evaluation</button>
        </form>
      </section>
    </div>
  );
}

export default TeacherPortal;
