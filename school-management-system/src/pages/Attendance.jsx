import { useState, useEffect } from 'react';
import { authFetch } from '../utils/api';
import './PrincipalDashboard.css';

function Attendance() {
  const [selectedDate, setSelectedDate] = useState(() => new Date().toLocaleDateString('en-CA') // local YYYY-MM-DD, not UTC
  );
  const [summary, setSummary] = useState([]);

  useEffect(() => {
    async function loadAttendance() {
      const res = await authFetch(`/attendance/summary/?date=${selectedDate}`);
      if (res.ok) {
        const data = await res.json();
        setSummary(data.summary);
      }
    }
    loadAttendance();
  }, [selectedDate]);

  return (
    <div className="principal-dashboard">
      <header className="dashboard-header">
        <div>
          <h1>Daily Attendance</h1>
          <p>Live class-by-class attendance summary</p>
        </div>

        <input
          type="date"
          className="filter-select"
          value={selectedDate}
          onChange={(e) => setSelectedDate(e.target.value)}
        />
      </header>

      <section className="table-card">
        <div className="table-responsive">
          <table className="data-table">
            <thead>
              <tr>
                <th>Class</th>
                <th>Total Enrolled</th>
                <th>Present</th>
                <th>Absent</th>
                <th>Attendance Rate</th>
              </tr>
            </thead>
            <tbody>
              {summary.length > 0 ? (
                summary.map((row) => (
                  <tr key={row.grade}>
                    <td className="font-semibold">{row.grade}</td>
                    <td>{row.total}</td>
                    <td>{row.present}</td>
                    <td>{row.absent}</td>
                    <td>
                      <span className={`badge ${row.percentage === 'Not Marked' ? 'badge-warning' : 'badge-success'}`}>
                        {row.percentage}
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="5" style={{ textAlign: 'center', color: '#64748b' }}>
                    No classes enrolled yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

export default Attendance;