import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../services/api';

const TIME_SLOTS = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30'];

// Today as YYYY-MM-DD in local time, used as the minimum for the date input
function todayString() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

export default function BookAppointmentPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [doctors, setDoctors] = useState([]);
  const [loadingDoctors, setLoadingDoctors] = useState(true);

  // Controlled form inputs
  const [doctorId, setDoctorId] = useState('');
  const [date, setDate] = useState('');
  const [timeSlot, setTimeSlot] = useState(TIME_SLOTS[0]);
  const [visitType, setVisitType] = useState('in-person');

  const [result, setResult] = useState(null); // { type: 'error' | 'success', text }
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    async function loadDoctors() {
      try {
        const data = await apiFetch('/doctors');
        setDoctors(data.doctors);
      } catch {
        setResult({ type: 'error', text: 'Unable to load doctors. Please try again.' });
      } finally {
        setLoadingDoctors(false);
      }
    }
    loadDoctors();
  }, []);

  // Payable fee is derived during render from the chosen doctor + visit type (no extra state)
  const selectedDoctor = doctors.find((doctor) => doctor._id === doctorId);
  const payableFee = selectedDoctor
    ? visitType === 'video'
      ? Math.round(selectedDoctor.consultationFee * 0.8)
      : selectedDoctor.consultationFee
    : null;

  async function handleSubmit(event) {
    event.preventDefault();
    setResult(null);
    setSubmitting(true);
    try {
      const data = await apiFetch('/appointments', {
        method: 'POST',
        token,
        body: { doctorId, date, timeSlot, visitType },
      });
      setResult({ type: 'success', text: `Appointment booked! Your appointment number is ${data.appointment.appointmentNo}` });
    } catch (error) {
      if (error.status === 401) {
        logout();
        navigate('/');
        return;
      }
      setResult({ type: 'error', text: error.message });
    } finally {
      setSubmitting(false);
    }
  }

  if (loadingDoctors) return <div className="page"><p className="muted">Loading doctors…</p></div>;

  return (
    <div className="page narrow">
      <h1>Book an appointment</h1>

      <form className="card form" onSubmit={handleSubmit}>
        <label>
          Doctor
          <select value={doctorId} onChange={(e) => setDoctorId(e.target.value)} required>
            <option value="">Select a doctor</option>
            {doctors.map((doctor) => (
              <option key={doctor._id} value={doctor._id} disabled={!doctor.isAvailable}>
                {doctor.name} · {doctor.specialization} · ₹{doctor.consultationFee}
                {!doctor.isAvailable && ' (unavailable)'}
              </option>
            ))}
          </select>
        </label>

        <label>
          Date
          <input type="date" value={date} min={todayString()} onChange={(e) => setDate(e.target.value)} required />
        </label>

        <label>
          Time slot
          <select value={timeSlot} onChange={(e) => setTimeSlot(e.target.value)}>
            {TIME_SLOTS.map((slot) => (
              <option key={slot} value={slot}>{slot}</option>
            ))}
          </select>
        </label>

        <label>
          Visit type
          <select value={visitType} onChange={(e) => setVisitType(e.target.value)}>
            <option value="in-person">In-person</option>
            <option value="video">Video (20% off)</option>
          </select>
        </label>

        <p className="fee">Payable fee: ₹{payableFee ?? '___'}</p>

        {result && <p className={`message ${result.type}`}>{result.text}</p>}

        <button className="btn btn-primary" disabled={submitting}>
          {submitting ? 'Booking…' : 'Book appointment'}
        </button>
      </form>
    </div>
  );
}
