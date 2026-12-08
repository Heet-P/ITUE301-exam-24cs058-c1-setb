import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../services/api';

// Each status and the one it moves to (the API only allows moving forward one step)
const NEXT_STATUS = {
  booked: 'checked-in',
  'checked-in': 'in-consultation',
  'in-consultation': 'completed',
};

// "2030-05-01T00:00:00.000Z" -> "01/05/2030"
function formatDate(isoDate) {
  const [year, month, day] = isoDate.slice(0, 10).split('-');
  return `${day}/${month}/${year}`;
}

export default function DoctorPanel() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [updatingId, setUpdatingId] = useState(null); // row whose button was just clicked

  function handleUnauthorized() {
    logout();
    navigate('/');
  }

  useEffect(() => {
    async function loadAppointments() {
      try {
        const data = await apiFetch('/appointments', { token });
        setAppointments(data.appointments);
      } catch (err) {
        if (err.status === 401) {
          handleUnauthorized();
          return;
        }
        setError('Unable to load appointments. Please try again.');
      } finally {
        setLoading(false);
      }
    }
    loadAppointments();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function moveToNextStatus(appointment) {
    setActionError(null);
    setUpdatingId(appointment._id);
    try {
      const data = await apiFetch(`/appointments/${appointment._id}/status`, { method: 'PATCH', token });
      // Update only the status of this row (the response has no patient name populated)
      setAppointments(
        appointments.map((a) => (a._id === appointment._id ? { ...a, status: data.appointment.status } : a))
      );
    } catch (err) {
      if (err.status === 401) return handleUnauthorized();
      setActionError(err.message);
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <div className="page">
      <h1>Doctor Panel</h1>
      <p className="muted">Move patients through the visit: booked → checked-in → in-consultation → completed.</p>

      {actionError && <p className="message error">{actionError}</p>}
      {loading && <p className="muted">Loading appointments…</p>}
      {error && <p className="message error">{error}</p>}

      {!loading && !error && appointments.length === 0 && (
        <div className="card placeholder">No appointments yet.</div>
      )}

      {appointments.length > 0 && (
        <div className="card table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Appointment</th>
                <th>Patient</th>
                <th>Doctor</th>
                <th>Date</th>
                <th>Time</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {appointments.map((a) => (
                <tr key={a._id}>
                  <td data-label="Appointment" className="appointment-no">{a.appointmentNo}</td>
                  <td data-label="Patient">{a.patientId?.name ?? 'Unknown'}</td>
                  <td data-label="Doctor">{a.doctorId?.name ?? 'Unknown'}</td>
                  <td data-label="Date">{formatDate(a.date)}</td>
                  <td data-label="Time">{a.timeSlot}</td>
                  <td data-label="Status"><span className="pill pill-plain">{a.status}</span></td>
                  <td data-label="Action">
                    {NEXT_STATUS[a.status] ? (
                      <button
                        className="btn btn-primary btn-small"
                        disabled={updatingId === a._id}
                        onClick={() => moveToNextStatus(a)}
                      >
                        {updatingId === a._id ? 'Updating…' : `Mark ${NEXT_STATUS[a.status]}`}
                      </button>
                    ) : (
                      <span className="muted">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
