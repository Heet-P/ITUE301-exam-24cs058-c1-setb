import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../services/api';
import AppointmentCard from '../components/AppointmentCard';

export default function MyAppointmentsPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionError, setActionError] = useState(null); // error from cancelling

  const [statusFilter, setStatusFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');

  // Expired/invalid token: log out and go to login
  function handleUnauthorized() {
    logout();
    navigate('/');
  }

  useEffect(() => {
    async function loadAppointments() {
      try {
        const data = await apiFetch('/appointments/my', { token });
        setAppointments(data.appointments);
      } catch (err) {
        if (err.status === 401) {
          handleUnauthorized();
          return;
        }
        setError(
          err.status === 403
            ? 'This page is for patient accounts only.'
            : 'Unable to load your appointments. Please try again.'
        );
      } finally {
        setLoading(false);
      }
    }
    loadAppointments();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // onCancel receives the appointmentNo; the API needs the database _id
  async function handleCancel(appointmentNo) {
    const target = appointments.find((a) => a.appointmentNo === appointmentNo);
    setActionError(null);
    try {
      const data = await apiFetch(`/appointments/${target._id}/cancel`, { method: 'PATCH', token });
      // Replace just this appointment with the server's updated copy (no re-fetch)
      setAppointments(appointments.map((a) => (a._id === target._id ? data.appointment : a)));
    } catch (err) {
      if (err.status === 401) return handleUnauthorized();
      setActionError(err.message);
    }
  }

  // Both filters combine on the already-fetched array
  const visibleAppointments = appointments.filter(
    (a) =>
      (statusFilter === 'All' || a.status === statusFilter) &&
      (typeFilter === 'All' || a.visitType === typeFilter)
  );

  return (
    <div className="page">
      <h1>My appointments</h1>

      <div className="filters">
        <label>
          Status
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            {['All', 'booked', 'checked-in', 'in-consultation', 'completed', 'cancelled'].map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </label>
        <label>
          Visit type
          <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
            {['All', 'in-person', 'video'].map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </label>
      </div>

      {actionError && <p className="message error">{actionError}</p>}
      {loading && <p className="muted">Loading your appointments…</p>}
      {error && <p className="message error">{error}</p>}

      {!loading && !error && visibleAppointments.length === 0 && (
        <div className="card placeholder">No appointments to show.</div>
      )}

      <div className="card-grid">
        {visibleAppointments.map((a) => (
          <AppointmentCard
            key={a._id}
            appointmentNo={a.appointmentNo}
            doctorName={a.doctorId?.name ?? 'Unknown doctor'}
            date={a.date}
            timeSlot={a.timeSlot}
            visitType={a.visitType}
            status={a.status}
            fee={a.fee}
            onCancel={handleCancel}
          />
        ))}
      </div>
    </div>
  );
}
