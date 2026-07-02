import { useEffect, useState } from 'react';
import { supabase } from '../supabase';
import { api } from '../api';
import { AuthContext } from '../authContext';

export default function AuthGate({ children }) {
  const [session, setSession] = useState(undefined); // undefined = loading
  const [allowed, setAllowed] = useState(null); // null = unknown, true/false
  const [checking, setChecking] = useState(false);
  const [authInfo, setAuthInfo] = useState({ email: '', isAdmin: false });

  const [mode, setMode] = useState('signin'); // signin | signup
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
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
        setAuthInfo({ email: info?.email || session.user.email, isAdmin: !!info?.isAdmin });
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
    setNotice('');
    setBusy(true);
    try {
      if (mode === 'signup') {
        const { error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        setNotice('נשלח אימות למייל (אם נדרש). ניתן כעת להתחבר.');
        setMode('signin');
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }
    } catch (err) {
      setError(err.message || 'שגיאה בהתחברות');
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

  // Not signed in → login page.
  return (
    <div className="auth-gate">
      <div className="auth-gate-card">
        <h1>קהילות אמרי ברוך</h1>
        <p className="page-subtitle">התחברות למערכת ניהול הכספים</p>
        {error && <div className="error-banner">{error}</div>}
        {notice && <div className="add-toast">{notice}</div>}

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
              autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
            />
          </div>
          <button type="submit" disabled={busy} style={{ marginTop: 14 }}>
            {mode === 'signup' ? 'יצירת חשבון' : 'כניסה'}
          </button>
        </form>

        <button
          type="button"
          className="link-btn"
          onClick={() => {
            setMode(mode === 'signup' ? 'signin' : 'signup');
            setError('');
            setNotice('');
          }}
        >
          {mode === 'signup' ? 'כבר יש לי חשבון — כניסה' : 'אין לי חשבון — יצירת חשבון'}
        </button>
      </div>
    </div>
  );
}
