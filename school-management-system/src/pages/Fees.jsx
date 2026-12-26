import { useState, useEffect } from 'react';
import { Search, PlusCircle, CheckCircle, FileDown, X } from 'lucide-react';
import { authFetch, downloadAuthPdf } from '../utils/api';
import './PrincipalDashboard.css';

function Fees() {
  const [fees, setFees] = useState([]);
  const [students, setStudents] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [newInvoice, setNewInvoice] = useState({
    invoice: '',
    student: '',
    amount: '',
    due_date: '',
    status: 'Pending',
  });

  async function loadData() {
    const [feeRes, stuRes] = await Promise.all([
      authFetch('/fees/'),
      authFetch('/students/'),
    ]);
    if (feeRes.ok) setFees(await feeRes.json());
    if (stuRes.ok) {
      const stuData = await stuRes.json();
      setStudents(stuData);
      if (stuData.length > 0) {
        setNewInvoice((prev) => ({ ...prev, student: stuData[0].id }));
      }
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  async function handleCreateInvoice(e) {
    e.preventDefault();
    const res = await authFetch('/fees/', {
      method: 'POST',
      body: JSON.stringify(newInvoice),
    });
    if (res.ok) {
      await loadData();
      setNewInvoice({ invoice: '', student: students[0]?.id || '', amount: '', due_date: '', status: 'Pending' });
      setIsModalOpen(false);
    } else {
      alert('Could not save the invoice. Check that the invoice number is not already used.');
    }
  }

  async function handleMarkPaid(id) {
    const res = await authFetch(`/fees/${id}/mark-paid/`, { method: 'PATCH' });
    if (res.ok) {
      loadData();
    }
  }

  const filteredFees = fees.filter((fee) => {
    const matchesSearch =
      fee.student_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      fee.invoice.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'All' || fee.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="principal-dashboard">
      <header className="dashboard-header">
        <div>
          <h1>Fee Management</h1>
          <p>Live tuition invoices, payment collection, and overdue tracking</p>
        </div>
        <button className="btn-primary" onClick={() => setIsModalOpen(true)}>
          <PlusCircle size={18} /> Create Invoice
        </button>
      </header>

      <section className="table-card">
        <div className="table-header filter-bar">
          <div className="search-box">
            <Search size={16} />
            <input
              type="text"
              placeholder="Search student or invoice..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <select
            className="filter-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="All">All Statuses</option>
            <option value="Paid">Paid</option>
            <option value="Pending">Pending</option>
            <option value="Overdue">Overdue</option>
          </select>
        </div>

        <div className="table-responsive">
          <table className="data-table">
            <thead>
              <tr>
                <th>Invoice</th>
                <th>Student ID</th>
                <th>Student Name</th>
                <th>Class</th>
                <th>Amount</th>
                <th>Due Date</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredFees.map((fee) => (
                <tr key={fee.id}>
                  <td className="font-mono">{fee.invoice}</td>
                  <td className="font-mono">{fee.student_code}</td>
                  <td className="font-semibold">{fee.student_name}</td>
                  <td>{fee.grade}</td>
                  <td className="font-semibold">NPR {Number(fee.amount).toLocaleString()}</td>
                  <td>{fee.due_date}</td>
                  <td>
                    <span className={`badge badge-${fee.status.toLowerCase()}`}>
                      {fee.status}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      {fee.status !== 'Paid' && (
                        <button
                          className="btn-secondary"
                          style={{ padding: '0.35rem 0.65rem', fontSize: '0.8rem' }}
                          onClick={() => handleMarkPaid(fee.id)}
                        >
                          <CheckCircle size={14} /> Mark Paid
                        </button>
                      )}
                      <button
                        className="btn-secondary"
                        style={{ padding: '0.35rem 0.65rem', fontSize: '0.8rem' }}
                        onClick={async () => {
                          const ok = await downloadAuthPdf(`/fees/${fee.id}/receipt-pdf/`, `Receipt_${fee.invoice}.pdf`);
                          if (!ok) alert('Could not download the receipt.');
                        }}
                      >
                        <FileDown size={14} /> Receipt
                      </button>
                    </div>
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
              <h3>Issue Tuition Invoice</h3>
              <button className="icon-btn" onClick={() => setIsModalOpen(false)}><X size={20} /></button>
            </div>
            <form onSubmit={handleCreateInvoice} className="modal-form">
              <label>
                Invoice Number
                <input
                  type="text"
                  required
                  placeholder="INV-504"
                  value={newInvoice.invoice}
                  onChange={(e) => setNewInvoice({ ...newInvoice, invoice: e.target.value })}
                />
              </label>
              <label>
                Student
                <select
                  value={newInvoice.student}
                  onChange={(e) => setNewInvoice({ ...newInvoice, student: e.target.value })}
                >
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>{s.name} ({s.student_id})</option>
                  ))}
                </select>
              </label>
              <label>
                Amount (NPR)
                <input
                  type="number"
                  required
                  placeholder="12500"
                  value={newInvoice.amount}
                  onChange={(e) => setNewInvoice({ ...newInvoice, amount: e.target.value })}
                />
              </label>
              <label>
                Due Date
                <input
                  type="date"
                  required
                  value={newInvoice.due_date}
                  onChange={(e) => setNewInvoice({ ...newInvoice, due_date: e.target.value })}
                />
              </label>
              <label>
                Status
                <select
                  value={newInvoice.status}
                  onChange={(e) => setNewInvoice({ ...newInvoice, status: e.target.value })}
                >
                  <option value="Pending">Pending</option>
                  <option value="Overdue">Overdue</option>
                  <option value="Paid">Paid</option>
                </select>
              </label>
              <div className="modal-actions">
                <button type="button" className="btn-secondary" onClick={() => setIsModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn-primary">Save Invoice</button>
              </div>
            </form>
          </div>
        </div>
        
      )}
    </div>
  );
}

export default Fees;