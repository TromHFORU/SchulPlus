import { useState, useEffect } from 'react';
import { UserPlus, X } from 'lucide-react';
import { authFetch } from '../utils/api';
import './PrincipalDashboard.css';

function Teachers() {
  const [teachers, setTeachers] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    staff_id: '',
    full_name: '',
    username: '',
    password: '',
    subject: '',
    class_teacher: 'Grade 8',
    phone: '',
  });

  async function loadTeachers() {
    const res = await authFetch('/teachers/');
    if (res.ok) setTeachers(await res.json());
  }

  useEffect(() => {
    loadTeachers();
  }, []);

  async function handleAddTeacher(e) {
    e.preventDefault();
    const res = await authFetch('/teachers/', {
      method: 'POST',
      body: JSON.stringify(formData),
    });
    if (res.ok) {
      await loadTeachers();
      setFormData({ staff_id: '', full_name: '', username: '', password: '', subject: '', class_teacher: 'Grade 8', phone: '' });
      setIsModalOpen(false);
    }
  }

  async function toggleStatus(id) {
    const res = await authFetch(`/teachers/${id}/toggle-status/`, { method: 'PATCH' });
    if (res.ok) loadTeachers();
  }

  return (
    <div className="principal-dashboard">
      <header className="dashboard-header">
        <div>
          <h1>Teaching Staff</h1>
          <p>Live faculty directory, login creation, and daily leave status</p>
        </div>
        <button className="btn-primary" onClick={() => setIsModalOpen(true)}>
          <UserPlus size={18} /> Add Teacher
        </button>
      </header>

      <section className="table-card">
        <div className="table-responsive">
          <table className="data-table">
            <thead>
              <tr>
                <th>Staff ID</th>
                <th>Name</th>
                <th>Subject</th>
                <th>Class Teacher</th>
                <th>Phone</th>
                <th>Today (Click to Toggle)</th>
              </tr>
            </thead>
            <tbody>
              {teachers.map((t) => (
                <tr key={t.id}>
                  <td className="font-mono">{t.staff_id}</td>
                  <td className="font-semibold">{t.name}</td>
                  <td>{t.subject}</td>
                  <td>{t.class_teacher}</td>
                  <td>{t.phone}</td>
                  <td>
                    <button
                      onClick={() => toggleStatus(t.id)}
                      className={`badge ${t.status === 'Present' ? 'badge-success' : 'badge-warning'}`}
                      style={{ border: 'none', cursor: 'pointer' }}
                    >
                      {t.status}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {isModalOpen && (
        <div className="modal-overlay">
          <div className="modal-card">
            <div className="modal-header">
              <h3>Add New Teacher</h3>
              <button className="icon-btn" onClick={() => setIsModalOpen(false)}><X size={20} /></button>
            </div>
            <form onSubmit={handleAddTeacher} className="modal-form">
              <label>
                Staff ID
                <input type="text" required placeholder="TCH-205" value={formData.staff_id} onChange={(e) => setFormData({ ...formData, staff_id: e.target.value })} />
              </label>
              <label>
                Full Name
                <input type="text" required placeholder="Anil Karki" value={formData.full_name} onChange={(e) => setFormData({ ...formData, full_name: e.target.value })} />
              </label>
              <label>
                Login Username
                <input type="text" required value={formData.username} onChange={(e) => setFormData({ ...formData, username: e.target.value })} />
              </label>
              <label>
                Login Password
                <input type="password" required minLength={6} value={formData.password} onChange={(e) => setFormData({ ...formData, password: e.target.value })} />
              </label>
              <label>
                Subject
                <input type="text" required placeholder="Mathematics" value={formData.subject} onChange={(e) => setFormData({ ...formData, subject: e.target.value })} />
              </label>
              <label>
                Assigned Class
                <input type="text" required placeholder="Grade 10" value={formData.class_teacher} onChange={(e) => setFormData({ ...formData, class_teacher: e.target.value })} />
              </label>
              <label>
                Phone
                <input type="tel" required value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} />
              </label>
              <div className="modal-actions">
                <button type="button" className="btn-secondary" onClick={() => setIsModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn-primary">Save Teacher</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Teachers;
