import { useEffect, useState } from 'react';
import { api, getStoredPassword, setStoredPassword, clearStoredPassword } from '../api';

export default function AuthGate({ children }) {
  const [status, setStatus] = useState('checking'); // checking | ok | needed
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!getStoredPassword()) {
      setStatus('needed');
      return;
    }
    api
      .checkAuth()
      .then(() => setStatus('ok'))
      .catch(() => {
        clearStoredPassword();
        setStatus('needed');
      });
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    setStoredPassword(password);
    try {
      await api.checkAuth();
      setStatus('ok');
    } catch {
      clearStoredPassword();
      setError('סיסמה שגויה');
    } finally {
      setSubmitting(false);
    }
  };

  if (status === 'checking') return null;

  if (status === 'needed') {
    return (
      <div className="auth-gate">
        <form className="auth-gate-card" onSubmit={handleSubmit}>
          <h1>קהילות אמרי ברוך</h1>
          <p className="page-subtitle">יש להזין סיסמה כדי להיכנס</p>
          {error && <div className="error-banner">{error}</div>}
          <div className="field">
            <label>סיסמה</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoFocus
            />
          </div>
          <button type="submit" disabled={submitting}>כניסה</button>
        </form>
      </div>
    );
  }

  return children;
}
