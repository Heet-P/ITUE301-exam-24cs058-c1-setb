import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../services/api';

export default function LoginPage() {
  const { token, role, login } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState('login'); // 'login' or 'register'
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' });
  const [message, setMessage] = useState(null); // { type: 'error' | 'success', text }
  const [submitting, setSubmitting] = useState(false);

  // Already logged in: go straight to the right page
  if (token) return <Navigate to={role === 'doctor' ? '/doctor' : '/my-appointments'} replace />;

  function handleChange(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage(null);
    setSubmitting(true);
    try {
      if (mode === 'register') {
        await apiFetch('/auth/register', { method: 'POST', body: form });
        setMode('login');
        setMessage({ type: 'success', text: 'Registered! Please log in.' });
      } else {
        const data = await apiFetch('/auth/login', {
          method: 'POST',
          body: { email: form.email, password: form.password },
        });
        login(data.token, data.user);
        navigate(data.user.role === 'doctor' ? '/doctor' : '/my-appointments');
      }
    } catch (error) {
      setMessage({ type: 'error', text: error.message });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="page narrow">
      <h1>{mode === 'login' ? 'Welcome back' : 'Create patient account'}</h1>
      <p className="muted">Book and track your clinic appointments.</p>

      <form className="card form" onSubmit={handleSubmit}>
        {mode === 'register' && (
          <>
            <label>
              Name
              <input name="name" value={form.name} onChange={handleChange} required />
            </label>
            <label>
              Phone (10 digits)
              <input name="phone" value={form.phone} onChange={handleChange} pattern="\d{10}" required />
            </label>
          </>
        )}
        <label>
          Email
          <input type="email" name="email" value={form.email} onChange={handleChange} required />
        </label>
        <label>
          Password
          <input type="password" name="password" value={form.password} onChange={handleChange} minLength={6} required />
        </label>

        {message && <p className={`message ${message.type}`}>{message.text}</p>}

        <button className="btn btn-primary" disabled={submitting}>
          {submitting ? 'Please wait…' : mode === 'login' ? 'Login' : 'Register'}
        </button>

        <button
          type="button"
          className="link-button"
          onClick={() => {
            setMode(mode === 'login' ? 'register' : 'login');
            setMessage(null);
          }}
        >
          {mode === 'login' ? 'New patient? Register' : 'Already registered? Login'}
        </button>
      </form>
    </div>
  );
}
