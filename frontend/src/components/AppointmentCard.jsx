// Presentational card: shows data and calls onCancel, but never calls the API itself.
const STATUS_COLORS = {
  booked: '#2563eb',
  'checked-in': '#0d9488',
  'in-consultation': '#ea580c',
  completed: '#16a34a',
  cancelled: '#737373',
};

// "2030-05-01T00:00:00.000Z" -> "01/05/2030" (string slicing avoids timezone shifts)
function formatDate(isoDate) {
  const [year, month, day] = isoDate.slice(0, 10).split('-');
  return `${day}/${month}/${year}`;
}

export default function AppointmentCard({
  appointmentNo,
  doctorName,
  date,
  timeSlot,
  visitType,
  status,
  fee,
  onCancel,
}) {
  return (
    <div className="card appointment-card">
      <div className="card-top">
        <span className="appointment-no">{appointmentNo}</span>
        <span className="pill" style={{ backgroundColor: STATUS_COLORS[status] }}>
          {status}
        </span>
      </div>

      <h3>
        {doctorName}
        {visitType === 'video' && <span className="tag-video">VIDEO</span>}
      </h3>

      <dl className="details">
        <div><dt>Date</dt><dd>{formatDate(date)}</dd></div>
        <div><dt>Time</dt><dd>{timeSlot}</dd></div>
        <div><dt>Visit type</dt><dd>{visitType}</dd></div>
        <div><dt>Fee</dt><dd>₹{fee}</dd></div>
      </dl>

      {status === 'booked' && (
        <button className="btn btn-danger" onClick={() => onCancel(appointmentNo)}>
          Cancel
        </button>
      )}
    </div>
  );
}
