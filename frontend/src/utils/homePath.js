// Where each role lands after login (or when sent away from a page they may not use)
export function homePathFor(role) {
  if (role === 'doctor') return '/doctor';
  if (role === 'admin') return '/admin';
  return '/my-appointments';
}
