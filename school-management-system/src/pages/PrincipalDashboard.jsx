import { useState, useEffect } from 'react';
import { Users, GraduationCap, CalendarCheck, Wallet, UserPlus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { authFetch } from '../utils/api';
import './PrincipalDashboard.css';

const iconMap = {
  blue: <Users size={22} />,
  purple: <GraduationCap size={22} />,
  green: <CalendarCheck size={22} />,
  amber: <Wallet size={22} />,
};

function PrincipalDashboard() {
  const [stats, setStats] = useState([]);
  const [recentAdmissions, setRecentAdmissions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadDashboard() {
      const res = await authFetch('/principal/dashboard/');
      if (res.ok) {
        const data = await res.json();
        setStats(data.stats);
        setRecentAdmissions(data.recent_admissions);
      }
      setLoading(false);
    }
    loadDashboard();
  }, []);

  if (loading) return <p>Loading school metrics...</p>;

  return (
    <div className="principal-dashboard">
      <header className="dashboard-header">
        <div>
          <h1>Principal Overview</h1>
          <p>Live School Metrics & Recent Enrollments</p>
        </div>

        <div className="header-actions">
          <Link to="/students" className="btn-primary">
            <UserPlus size={18} /> Manage Students
          </Link>
        </div>
      </header>

      <section className="stats-grid">
        {stats.map((stat) => (
          <div key={stat.id} className={`stat-card stat-${stat.type}`}>
            <div className="stat-icon">{iconMap[stat.type]}</div>
            <div className="stat-info">
              <span className="stat-label">{stat.label}</span>
              <h2 className="stat-value">{stat.value}</h2>
              <span className="stat-change">{stat.change}</span>
            </div>
          </div>
        ))}
      </section>

      <section className="table-card">
        <div className="table-header">
          <h3>Recent Student Admissions</h3>
          <Link to="/students" className="view-all-link">View All Students →</Link>
        </div>

        <div className="table-responsive">
          <table className="data-table">
            <thead>
              <tr>
                <th>Student ID</th>
                <th>Full Name</th>
                <th>Class</th>
                <th>Guardian</th>
                <th>Enrollment</th>
                <th>Fee Status</th>
              </tr>
            </thead>
            <tbody>
              {recentAdmissions.map((student) => (
                <tr key={student.id}>
                  <td className="font-mono">{student.student_id}</td>
                  <td className="font-semibold">{student.name}</td>
                  <td>{student.grade}</td>
                  <td>{student.guardian}</td>
                  <td>
                    <span className={`badge ${student.status === 'Active' ? 'badge-success' : 'badge-warning'}`}>
                      {student.status}
                    </span>
                  </td>
                  <td>
                    <span className={`badge badge-${student.fee_status.toLowerCase()}`}>
                      {student.fee_status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

export default PrincipalDashboard;
