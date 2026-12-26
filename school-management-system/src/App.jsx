import { useState } from 'react';
import { BrowserRouter, Routes, Route, NavLink, Navigate } from 'react-router-dom';
import { LayoutDashboard, Users, GraduationCap, CalendarCheck, CreditCard, LogOut } from 'lucide-react';
import PrincipalDashboard from './pages/PrincipalDashboard';
import Students from './pages/Students';
import Teachers from './pages/Teachers';
import Attendance from './pages/Attendance';
import Fees from './pages/Fees';
import TeacherPortal from './pages/TeacherPortal';
import ParentPortal from './pages/ParentPortal';
import { API_BASE } from './utils/api';
import './App.css';

const emptyRegForm = {
  username: '',
  email: '',
  password: '',
  student_id: '',
  parent_code: '',
};

function App() {
  const [role, setRole] = useState(() => localStorage.getItem('user_role'));
  const [isRegisterMode, setIsRegisterMode] = useState(false);

  // Login State
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [authMessage, setAuthMessage] = useState({ type: '', text: '' });

  // Parent Registration State
  const [regForm, setRegForm] = useState(emptyRegForm);

  async function handleLogin(e) {
    e.preventDefault();
    setAuthMessage({ type: '', text: '' });

    try {
      const res = await fetch(`${API_BASE}/auth/login/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();

      if (res.ok) {
        localStorage.setItem('access_token', data.access);
        localStorage.setItem('refresh_token', data.refresh);
        localStorage.setItem('user_role', data.role);
        setPassword('');
        setRole(data.role);
      } else {
        setAuthMessage({ type: 'error', text: data.detail || 'Invalid credentials' });
      }
    } catch {
      setAuthMessage({ type: 'error', text: 'Cannot reach server. Please try again.' });
    }
  }

  async function handleParentRegister(e) {
    e.preventDefault();
    setAuthMessage({ type: '', text: '' });

    try {
      const res = await fetch(`${API_BASE}/auth/register-parent/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...regForm,
          student_id: regForm.student_id.trim(),
          parent_code: regForm.parent_code.trim().toUpperCase(),
        }),
      });
      const data = await res.json();

      if (res.ok) {
        setAuthMessage({ type: 'success', text: data.message });
        setRegForm(emptyRegForm);
        setIsRegisterMode(false);
      } else {
        const firstError = Object.values(data).flat()[0] || 'Registration failed';
        setAuthMessage({ type: 'error', text: firstError });
      }
    } catch {
      setAuthMessage({ type: 'error', text: 'Cannot reach server. Please try again.' });
    }
  }

  function handleLogout() {
    localStorage.clear();
    setRole(null);
  }

  if (!role) {
    return (
      <div className="login-screen">
        <div className="login-card" style={{ textAlign: 'left' }}>
          <h1 className="logo" style={{ paddingLeft: 0, textAlign: 'center' }}>SchulPlus</h1>
          <p style={{ color: '#64748b', textAlign: 'center', margin: '0.4rem 0 1.25rem' }}>
            {isRegisterMode ? 'Link Parent Account to Student ID' : 'Sign in to your School Portal'}
          </p>

          {authMessage.text && (
            <div
              className={`badge ${authMessage.type === 'success' ? 'badge-success' : 'badge-overdue'}`}
              style={{ display: 'block', padding: '0.65rem', borderRadius: '8px', marginBottom: '1rem', textAlign: 'center' }}
            >
              {authMessage.text}
            </div>
          )}

          {!isRegisterMode ? (
            <form key="login" onSubmit={handleLogin} className="modal-form">
              <label>
                Username
                <input type="text" required value={username} onChange={(e) => setUsername(e.target.value)} />
              </label>
              <label>
                Password
                <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} />
              </label>
              <button type="submit" className="btn-primary" style={{ justifyContent: 'center' }}>
                Sign In
              </button>
            </form>
          ) : (
            <form key="register" onSubmit={handleParentRegister} className="modal-form">
              <label>
                Child's Student ID
                <input
                  type="text"
                  required
                  placeholder="e.g. STU-1051"
                  value={regForm.student_id}
                  onChange={(e) => setRegForm({ ...regForm, student_id: e.target.value })}
                />
              </label>
              <label>
                Parent Code (from the school)
                <input
                  type="text"
                  required
                  maxLength={12}
                  placeholder="8-character code"
                  value={regForm.parent_code}
                  onChange={(e) => setRegForm({ ...regForm, parent_code: e.target.value.toUpperCase() })}
                />
              </label>
              <label>
                Create Username
                <input
                  type="text"
                  required
                  value={regForm.username}
                  onChange={(e) => setRegForm({ ...regForm, username: e.target.value })}
                />
              </label>
              <label>
                Email (Optional)
                <input
                  type="email"
                  value={regForm.email}
                  onChange={(e) => setRegForm({ ...regForm, email: e.target.value })}
                />
              </label>
              <label>
                Password (min 6 characters)
                <input
                  type="password"
                  required
                  minLength={6}
                  value={regForm.password}
                  onChange={(e) => setRegForm({ ...regForm, password: e.target.value })}
                />
              </label>
              <button type="submit" className="btn-primary" style={{ justifyContent: 'center' }}>
                Create & Link Account
              </button>
            </form>
          )}

          <p style={{ textAlign: 'center', marginTop: '1.25rem', fontSize: '0.88rem', color: '#475569' }}>
            {isRegisterMode ? 'Already have an account?' : 'Are you a parent with a Student ID?'}{' '}
            <button
              type="button"
              onClick={() => {
                setIsRegisterMode(!isRegisterMode);
                setAuthMessage({ type: '', text: '' });
              }}
              style={{ background: 'none', border: 'none', color: '#2563eb', fontWeight: 600, cursor: 'pointer' }}
            >
              {isRegisterMode ? 'Sign In' : 'Register Here'}
            </button>
          </p>
        </div>
      </div>
    );
  }

  return (
    <BrowserRouter>
      <div className="app-layout">
        <aside className="sidebar">
          <div>
            <h1 className="logo">SchulPlus</h1>
            <span className="role-badge">{role.toUpperCase()} PORTAL</span>
          </div>

          <nav>
            {role === 'principal' && (
              <>
                <NavLink to="/" end><LayoutDashboard size={18} /> Dashboard</NavLink>
                <NavLink to="/students"><Users size={18} /> Students</NavLink>
                <NavLink to="/teachers"><GraduationCap size={18} /> Teachers</NavLink>
                <NavLink to="/attendance"><CalendarCheck size={18} /> Attendance</NavLink>
                <NavLink to="/fees"><CreditCard size={18} /> Fees</NavLink>
              </>
            )}
            {role === 'teacher' && (
              <NavLink to="/" end><CalendarCheck size={18} /> Class Roll Call</NavLink>
            )}
            {role === 'parent' && (
              <NavLink to="/" end><LayoutDashboard size={18} /> Child Progress</NavLink>
            )}
          </nav>

          <div className="sidebar-footer">
            <button className="logout-btn" onClick={handleLogout}>
              <LogOut size={16} /> Sign Out
            </button>
          </div>
        </aside>

        <main className="main-content">
          <Routes>
            {role === 'principal' && (
              <>
                <Route path="/" element={<PrincipalDashboard />} />
                <Route path="/students" element={<Students />} />
                <Route path="/teachers" element={<Teachers />} />
                <Route path="/attendance" element={<Attendance />} />
                <Route path="/fees" element={<Fees />} />
              </>
            )}
            {role === 'teacher' && <Route path="/" element={<TeacherPortal />} />}
            {role === 'parent' && <Route path="/" element={<ParentPortal />} />}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}

export default App;