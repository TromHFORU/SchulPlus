import { useState, useEffect } from 'react';
import { FileDown } from 'lucide-react';
import { authFetch, downloadAuthPdf } from '../utils/api';
import './PrincipalDashboard.css';

function ParentPortal() {
  const [data, setData] = useState({});
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadPortal() {
      try {
        // Change this path to match your Django urls.py
        const res = await authFetch('/parent/dashboard/');
        if (res.ok) setData(await res.json());
        else setError(`Could not load your child's data (error ${res.status}).`);
      } catch {
        setError('Cannot reach server. Please try again.');
      }
    }
    loadPortal();
  }, []);

  const student = data.student || {};
  const invoices = data.invoices || [];
  const amountDue = invoices
    .filter((inv) => inv.status !== 'Paid')
    .reduce((sum, inv) => sum + Number(inv.amount), 0);

  const subjects = data.subjects || [];
  const latest = subjects[0]; // newest first
  const homeworkAvg = subjects.length
    ? Math.round(subjects.reduce((sum, s) => sum + Number(s.homework_rate), 0) / subjects.length)
    : null;

  const handleReportDownload = () => {
    const studentId = student.student_id || 'Student';
    downloadAuthPdf(
      '/parent/report-card-pdf/',
      `ReportCard_${studentId}.pdf`
    );
  };

  const handleReceiptDownload = (invoice) => {
    downloadAuthPdf(
      `/fees/${invoice.id}/receipt-pdf/`,
      `Receipt_${invoice.invoice}.pdf`
    );
  };

  return (
    <div className="principal-dashboard">

      {/* Dashboard Header */}
      <header className="dashboard-header">
        <div>
          <h1>Parent Portal</h1>
          <p>
            Linked Student: {student.name || '—'}
            {' '}({student.student_id || '—'})
            {' '}• Grade {student.grade || '—'}
          </p>
        </div>

        <button
          className="btn-primary"
          onClick={handleReportDownload}
        >
          <FileDown size={18} />
          Download Report Card (PDF)
        </button>
      </header>

      {error && <div className="badge badge-overdue" style={{ padding: '0.75rem', borderRadius: '8px' }}>{error}</div>}

      {/* Statistics */}
      <section className="stats-grid">

        <div className="stat-card stat-green">
          <div className="stat-info">
            <span className="stat-label">Attendance</span>
            <h2 className="stat-value">
              {data.attendance_rate != null ? `${data.attendance_rate}%` : '—'}
            </h2>
            <span className="stat-change">
              {data.total_days ? `${data.present_days} of ${data.total_days} recorded days` : 'Not recorded yet'}
            </span>
          </div>
        </div>

        <div className="stat-card stat-blue">
          <div className="stat-info">
            <span className="stat-label">Behavior & Discipline</span>
            <h2 className="stat-value">{latest?.behavior_rating || '—'}</h2>
            <span className="stat-change">
              {homeworkAvg != null ? `${homeworkAvg}% average homework completion` : 'No evaluations yet'}
            </span>
          </div>
        </div>

        <div className="stat-card stat-amber">
          <div className="stat-info">
            <span className="stat-label">
              Tuition Fee Status
            </span>
            <h2 className="stat-value">
              {data.invoices ? `NPR ${amountDue.toLocaleString()} Due` : '—'}
            </h2>
            <span className="stat-change">
              Based on your invoices
            </span>
          </div>
        </div>

      </section>

      {/* Subject Performance */}
      <section className="table-card">
        <div className="table-header">
          <h3>Subject Performance (Monthly Pulse)</h3>
        </div>

        <table className="data-table">
          <thead>
            <tr>
              <th>Subject</th>
              <th>Test Score</th>
              <th>Homework Rate</th>
              <th>Teacher Remark</th>
            </tr>
          </thead>

          <tbody>
            {subjects.length > 0 ? (
              subjects.map((sub) => (
                <tr key={sub.id}>
                  <td className="font-semibold">{sub.subject}</td>
                  <td>{sub.test_score} / 100</td>
                  <td>{sub.homework_rate}%</td>
                  <td>{sub.teacher_remark || '—'}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="4" style={{ textAlign: 'center' }}>No evaluations recorded yet.</td>
              </tr>
            )}
          </tbody>
        </table>
      </section>

      {/* Fee Invoices & Receipts */}
      <section className="table-card">
        <div className="table-header">
          <h3>Fee Invoices & Receipts</h3>
        </div>

        <table className="data-table">
          <thead>
            <tr>
              <th>Invoice</th>
              <th>Amount</th>
              <th>Due Date</th>
              <th>Status</th>
              <th>Receipt</th>
            </tr>
          </thead>

          <tbody>
            {invoices.length > 0 ? (
              invoices.map((inv) => (
                <tr key={inv.id}>
                  <td className="font-mono">
                    {inv.invoice}
                  </td>

                  <td className="font-semibold">
                    NPR {Number(inv.amount).toLocaleString()}
                  </td>

                  <td>{inv.due_date}</td>

                  <td>
                    <span
                      className={`badge badge-${String(
                        inv.status
                      ).toLowerCase()}`}
                    >
                      {inv.status}
                    </span>
                  </td>

                  <td>
                    <button
                      className="btn-secondary"
                      style={{
                        padding: '0.35rem 0.65rem',
                        fontSize: '0.8rem'
                      }}
                      onClick={() => handleReceiptDownload(inv)}
                    >
                      <FileDown size={14} />
                      Download PDF
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="5" style={{ textAlign: 'center' }}>
                  No fee invoices available.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </section>

    </div>
  );
}

export default ParentPortal;