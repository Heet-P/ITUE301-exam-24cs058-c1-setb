import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { homePathFor } from '../utils/homePath';

// No token -> back to login.
// Optional `role` prop: wrong role -> that role's own home page.
export default function ProtectedRoute({ children, role }) {
  const { token, role: userRole } = useAuth();

  if (!token) return <Navigate to="/" replace />;
  if (role && userRole !== role) return <Navigate to={homePathFor(userRole)} replace />;

  return children;
}
