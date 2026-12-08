import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { homePathFor } from '../utils/homePath';

export default function NavBar() {
  const { user, token, role, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/');
  }

  return (
    <nav className="navbar">
      <Link to={token ? homePathFor(role) : '/'} className="brand">
        Medi<span>Slot</span>
      </Link>

      <div className="nav-links">
        {!token && <Link to="/">Login</Link>}
        {token && role === 'patient' && (
          <>
            <Link to="/book">Book Appointment</Link>
            <Link to="/my-appointments">My Appointments</Link>
          </>
        )}
        {token && role === 'doctor' && <Link to="/doctor">Doctor Panel</Link>}
      </div>

      {token && (
        <div className="nav-user">
          <span>{user.name} · {role}</span>
          <button className="btn btn-outline" onClick={handleLogout}>Logout</button>
        </div>
      )}
    </nav>
  );
}
