import { useState, useEffect } from 'react';
import { UserPlus, Upload, Download, Search, X } from 'lucide-react';
import { authFetch, downloadAuthPdf } from '../utils/api';
import './PrincipalDashboard.css';

function Students() {
  const [students, setStudents] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedGrade, setSelectedGrade] = useState('All');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [uploadMsg, setUploadMsg] = useState('');

  const [formData, setFormData] = useState({
    student_id: '',
    name: '',
    grade: 'Grade 8',
    guardian: '',
    phone: '',
  });

  // 1. Fetch students from Django on page load
  async function fetchStudents() {
    const res = await authFetch('/students/');
    if (res.ok) {
      const data = await res.json();
      setStudents(data);
    }
  }

  useEffect(() => {
    fetchStudents();
  }, []);

  // 2. Save single student via POST
  async function handleAddStudent(e) {
    e.preventDefault();
    const res = await authFetch('/students/', {
      method: 'POST',
      body: JSON.stringify(formData),
    });

    if (res.ok) {
      await fetchStudents();
      setFormData({ student_id: '', name: '', grade: 'Grade 8', guardian: '', phone: '' });
      setIsModalOpen(false);
    } else {
      alert('Could not save the student. Check that the Student ID is not already used.');
    }
  }

  // 3. Upload Excel (.xlsx) file via FormData
  async function handleExcelUpload(e) {
    const input = e.target;
    const file = input.files[0];
    if (!file) return;

    const data = new FormData();
    data.append('file', file);

    const res = await authFetch('/students/upload-excel/', {
      method: 'POST',
      body: data, // Do NOT set Content-Type header; browser adds boundary automatically
    });

    const result = await res.json().catch(() => ({}));
    setUploadMsg(result.message || result.error || result.detail || 'Upload failed.');
    if (res.ok) fetchStudents();
    input.value = ''; // Reset input
  }

  async function handleDownloadTemplate() {
    const ok = await downloadAuthPdf('/students/template/', 'student_import_template.xlsx');
    if (!ok) alert('Could not download the template.');
  }

  const filteredStudents = students.filter((s) => {
    const matchesSearch =
      s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.student_id.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesGrade = selectedGrade === 'All' || s.grade === selectedGrade;
    return matchesSearch && matchesGrade;
  });

  return (
    <div className="principal-dashboard">
      <header className="dashboard-header">
        <div>
          <h1>Student Directory</h1>
          <p>Connected to Django REST API • Bulk Excel Import Ready</p>
        </div>

        <div className="header-actions">
          <button className="btn-secondary" onClick={handleDownloadTemplate}>
            <Download size={18} /> Template
          </button>
          <label className="btn-secondary" style={{ cursor: 'pointer' }}>
            <Upload size={18} /> Import Excel (.xlsx)
            <input type="file" accept=".xlsx" hidden onChange={handleExcelUpload} />
          </label>
          <button className="btn-primary" onClick={() => setIsModalOpen(true)}>
            <UserPlus size={18} /> Add New Student
          </button>
        </div>
      </header>

      {uploadMsg && (
        <div className="badge badge-success" style={{ padding: '0.75rem 1rem', borderRadius: '8px' }}>
          {uploadMsg}
        </div>
      )}

      <section className="table-card">
        <div className="table-header filter-bar">
          <div className="search-box">
            <Search size={16} />
            <input
              type="text"
              placeholder="Search by name or ID..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <select
            className="filter-select"
            value={selectedGrade}
            onChange={(e) => setSelectedGrade(e.target.value)}
          >
            <option value="All">All Grades</option>
            <option value="Grade 5">Grade 5</option>
            <option value="Grade 7">Grade 7</option>
            <option value="Grade 8">Grade 8</option>
            <option value="Grade 10">Grade 10</option>
          </select>
        </div>

        <div className="table-responsive">
          <table className="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Student Name</th>
                <th>Grade</th>
                <th>Guardian</th>
                <th>Phone</th>
                <th>Parent Code</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {filteredStudents.map((s) => (
                <tr key={s.id}>
                  <td className="font-mono">{s.student_id}</td>
                  <td className="font-semibold">{s.name}</td>
                  <td>{s.grade}</td>
                  <td>{s.guardian}</td>
                  <td>{s.phone}</td>
                  <td className="font-mono">{s.parent_user ? 'Linked' : s.parent_code}</td>
                  <td>
                    <span className={`badge ${s.status === 'Active' ? 'badge-success' : 'badge-warning'}`}>
                      {s.status}
                    </span>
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
              <h3>Enroll New Student</h3>
              <button className="icon-btn" onClick={() => setIsModalOpen(false)}><X size={20} /></button>
            </div>
            <form onSubmit={handleAddStudent} className="modal-form">
              <label>
                Student ID
                <input
                  type="text"
                  required
                  placeholder="STU-1050"
                  value={formData.student_id}
                  onChange={(e) => setFormData({ ...formData, student_id: e.target.value })}
                />
              </label>
              <label>
                Full Name
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                />
              </label>
              <label>
                Grade
                <select
                  value={formData.grade}
                  onChange={(e) => setFormData({ ...formData, grade: e.target.value })}
                >
                  <option value="Grade 5">Grade 5</option>
                  <option value="Grade 7">Grade 7</option>
                  <option value="Grade 8">Grade 8</option>
                  <option value="Grade 10">Grade 10</option>
                </select>
              </label>
              <label>
                Guardian Name
                <input
                  type="text"
                  required
                  value={formData.guardian}
                  onChange={(e) => setFormData({ ...formData, guardian: e.target.value })}
                />
              </label>
              <label>
                Phone
                <input
                  type="tel"
                  required
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                />
              </label>
              <div className="modal-actions">
                <button type="button" className="btn-secondary" onClick={() => setIsModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn-primary">Save Student</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Students;