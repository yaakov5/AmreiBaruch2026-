import { useEffect, useState } from 'react';
import { supabase } from '../supabase';
import { api } from '../api';
import { AuthContext } from '../authContext';

export default function AuthGate({ children }) {
  const [session, setSession] = useState(undefined); // undefined = loading
  const [allowed, setAllowed] = useState(null); // null = unknown, true/false
  const [checking, setChecking] = useState(false);
  const [authInfo, setAuthInfo] = useState({ email: '', isAdmin: false, tabs: [] });

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s);
      setAllowed(null);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  // Once we have a session, verify with the backend that this email is allowed.
  useEffect(() => {
    if (!session) return;
    setChecking(true);
    api
      .checkAuth()
      .then((info) => {
        setAuthInfo({
          email: info?.email || session.user.email,
          isAdmin: !!info?.isAdmin,
          tabs: info?.tabs || [],
        });
        setAllowed(true);
      })
      .catch(() => setAllowed(false))
      .finally(() => setChecking(false));
  }, [session]);

  const signInGoogle = async () => {
    setError('');
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    });
    if (error) setError(error.message);
  };

  const submitEmail = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
    } catch (err) {
      setError('אימייל או סיסמה שגויים, או שאין לך הרשאה. פנה לגבאי.');
    } finally {
      setBusy(false);
    }
  };

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  // Loading the initial session.
  if (session === undefined) return null;

  // Signed in and allowed → show the app.
  if (session && allowed === true) {
    return <AuthContext.Provider value={authInfo}>{children}</AuthContext.Provider>;
  }

  // Signed in but not on the allowlist.
  if (session && allowed === false && !checking) {
    return (
      <div className="auth-gate">
        <div className="auth-gate-card">
          <h1>קהילות אמרי ברוך</h1>
          <div className="error-banner">
            החשבון {session.user.email} אינו מורשה לגשת למערכת. פנה לגבאי כדי לקבל הרשאה.
          </div>
          <button onClick={signOut}>התנתקות</button>
        </div>
      </div>
    );
  }

  // Signed in, still checking allowlist.
  if (session && checking) return null;

  // Not signed in → login page (no self-signup; accounts are created by the admin).
  return (
    <div className="auth-gate">
      <div className="auth-gate-card">
        <h1>קהילות אמרי ברוך</h1>
        <p className="page-subtitle">התחברות למערכת ניהול הכספים</p>
        {error && <div className="error-banner">{error}</div>}

        <button className="google-btn" onClick={signInGoogle}>
          התחברות עם Google
        </button>

        <div className="auth-divider"><span>או</span></div>

        <form onSubmit={submitEmail}>
          <div className="field">
            <label>אימייל</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
          </div>
          <div className="field" style={{ marginTop: 10 }}>
            <label>סיסמה</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
            />
          </div>
          <button type="submit" disabled={busy} style={{ marginTop: 14 }}>
            כניסה
          </button>
        </form>

        <p className="muted" style={{ marginTop: 16, textAlign: 'center' }}>
          אין לך גישה? פנה לגבאי כדי שיוסיף אותך.
        </p>
      </div>
    </div>
  );
}
