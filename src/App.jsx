import { useEffect, useState } from 'react';
import axios from 'axios';
import './App.css';

const API_BASE_URL = 'http://localhost:9090';

function App() {
  const [employees, setEmployees] = useState([]);
  const [token, setToken] = useState(localStorage.getItem('token') || '');
  const [form, setForm] = useState({
    id: null,
    name: '',
    email: '',
    position: '',
    salary: '',
  });
  const [authForm, setAuthForm] = useState({
    username: '',
    password: '',
  });
  const [isRegister, setIsRegister] = useState(false);
  const [authSuccess, setAuthSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const isEditing = form.id !== null;

  const resetForm = () => {
    setForm({
      id: null,
      name: '',
      email: '',
      position: '',
      salary: '',
    });
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    setToken('');
    setEmployees([]);
    resetForm();
    setError('');
    setAuthSuccess('');
  };

  const fetchEmployees = async (currentToken = token) => {
    if (!currentToken) return;
    try {
      setLoading(true);
      setError('');
      const res = await axios.get(`${API_BASE_URL}/employees`, {
        headers: {
          Authorization: `Bearer ${currentToken}`
        }
      });
      setEmployees(res.data);
    } catch (err) {
      console.error(err);
      if (err.response && (err.response.status === 401 || err.response.status === 403)) {
        handleLogout();
        setError('Session expired or unauthorized. Please login again.');
      } else {
        setError('Failed to load employees. Make sure the backend is running.');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchEmployees(token);
    }
  }, [token]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleAuthChange = (e) => {
    const { name, value } = e.target;
    setAuthForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setAuthSuccess('');
    try {
      if (isRegister) {
        const res = await axios.post(`${API_BASE_URL}/auth/register`, {
          username: authForm.username,
          password: authForm.password,
          role: 'USER'
        });
        if (res.data === 'Username already exists') {
          setError('Username already exists.');
        } else {
          setAuthSuccess('Registration successful! You can now log in.');
          setIsRegister(false);
          setAuthForm({ username: authForm.username, password: '' });
        }
      } else {
        const res = await axios.post(`${API_BASE_URL}/auth/login`, {
          username: authForm.username,
          password: authForm.password
        });
        if (res.data === 'Invalid Credentials') {
          setError('Invalid username or password.');
        } else {
          const jwtToken = res.data;
          localStorage.setItem('token', jwtToken);
          setToken(jwtToken);
          setAuthForm({ username: '', password: '' });
        }
      }
    } catch (err) {
      console.error(err);
      setError('Authentication failed. Check your network or credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = {
      name: form.name,
      email: form.email,
      position: form.position,
      salary: form.salary ? Number(form.salary) : null,
    };

    try {
      setLoading(true);
      setError('');
      if (isEditing) {
        await axios.put(`${API_BASE_URL}/employees/${form.id}`, payload, {
          headers: { Authorization: `Bearer ${token}` }
        });
      } else {
        await axios.post(`${API_BASE_URL}/employees`, payload, {
          headers: { Authorization: `Bearer ${token}` }
        });
      }
      await fetchEmployees(token);
      resetForm();
    } catch (err) {
      console.error(err);
      setError('Failed to save employee. Check connection or token validity.');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (employee) => {
    setForm({
      id: employee.id,
      name: employee.name,
      email: employee.email,
      position: employee.position,
      salary: employee.salary ?? '',
    });
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this employee?')) {
      return;
    }
    try {
      setLoading(true);
      setError('');
      await axios.delete(`${API_BASE_URL}/employees/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      await fetchEmployees(token);
    } catch (err) {
      console.error(err);
      setError('Failed to delete employee.');
    } finally {
      setLoading(false);
    }
  };

  if (!token) {
    return (
      <div className="app-container auth-page">
        <header className="app-header">
          <h1>Employee Management System</h1>
          <p>Secure React + Spring Boot + MongoDB CRUD Application</p>
        </header>
        <main className="content auth-content">
          <section className="card auth-card">
            <h2>{isRegister ? 'Register Account' : 'Login'}</h2>
            <form className="auth-form" onSubmit={handleAuthSubmit}>
              <div className="form-row">
                <label htmlFor="username">Username</label>
                <input
                  id="username"
                  name="username"
                  type="text"
                  value={authForm.username}
                  onChange={handleAuthChange}
                  placeholder="Enter username"
                  required
                />
              </div>
              <div className="form-row">
                <label htmlFor="password">Password</label>
                <input
                  id="password"
                  name="password"
                  type="password"
                  value={authForm.password}
                  onChange={handleAuthChange}
                  placeholder="Enter password"
                  required
                />
              </div>
              <div className="form-actions auth-actions">
                <button type="submit" disabled={loading}>
                  {loading ? 'Processing...' : (isRegister ? 'Register' : 'Login')}
                </button>
                <button
                  type="button"
                  className="secondary"
                  onClick={() => {
                    setIsRegister(!isRegister);
                    setError('');
                    setAuthSuccess('');
                  }}
                  disabled={loading}
                >
                  {isRegister ? 'Already have an account? Login' : 'Create an account'}
                </button>
              </div>
            </form>
            {error && <p className="error-text">{error}</p>}
            {authSuccess && <p className="success-text">{authSuccess}</p>}
          </section>
        </main>
      </div>
    );
  }

  return (
    <div className="app-container">
      <header className="app-header">
        <div className="header-top">
          <h1>Employee Management System</h1>
          <button type="button" className="logout-btn" onClick={handleLogout}>
            Logout
          </button>
        </div>
        <p>Secure React + Spring Boot + MongoDB CRUD Application</p>
      </header>

      <main className="content">
        <section className="card">
          <h2>{isEditing ? 'Update Employee' : 'Add New Employee'}</h2>
          <form className="employee-form" onSubmit={handleSubmit}>
            <div className="form-row">
              <label htmlFor="name">Name</label>
              <input
                id="name"
                name="name"
                type="text"
                value={form.name}
                onChange={handleChange}
                placeholder="Enter full name"
                required
              />
            </div>

            <div className="form-row">
              <label htmlFor="email">Email</label>
              <input
                id="email"
                name="email"
                type="email"
                value={form.email}
                onChange={handleChange}
                placeholder="Enter email address"
                required
              />
            </div>

            <div className="form-row">
              <label htmlFor="position">Position</label>
              <input
                id="position"
                name="position"
                type="text"
                value={form.position}
                onChange={handleChange}
                placeholder="e.g. Software Engineer"
                required
              />
            </div>

            <div className="form-row">
              <label htmlFor="salary">Salary (optional)</label>
              <input
                id="salary"
                name="salary"
                type="number"
                value={form.salary}
                onChange={handleChange}
                placeholder="e.g. 50000"
                min="0"
              />
            </div>

            <div className="form-actions">
              <button type="submit" disabled={loading}>
                {isEditing ? 'Update Employee' : 'Add Employee'}
              </button>
              {isEditing && (
                <button
                  type="button"
                  className="secondary"
                  onClick={resetForm}
                  disabled={loading}
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
          {error && <p className="error-text">{error}</p>}
        </section>

        <section className="card">
          <div className="card-header">
            <h2>Employee List</h2>
            <button type="button" onClick={() => fetchEmployees(token)} disabled={loading}>
              Refresh
            </button>
          </div>

          {loading && employees.length === 0 && (
            <p className="muted">Loading employees...</p>
          )}

          {!loading && employees.length === 0 && (
            <p className="muted">No employees found. Add the first one!</p>
          )}

          {employees.length > 0 && (
            <div className="table-responsive">
              <table className="employee-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Position</th>
                    <th>Salary</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {employees.map((emp) => (
                    <tr key={emp.id}>
                      <td>{emp.id}</td>
                      <td>{emp.name}</td>
                      <td>{emp.email}</td>
                      <td>{emp.position}</td>
                      <td>{emp.salary ?? '-'}</td>
                      <td className="action-buttons">
                        <button
                          type="button"
                          className="small"
                          onClick={() => handleEdit(emp)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="small danger"
                          onClick={() => handleDelete(emp.id)}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default App;
