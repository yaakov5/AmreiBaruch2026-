import { useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../authContext';

export default function UsersPage() {
  const { isAdmin } = useAuth();
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState({ email: '', name: '', password: '' });
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = () => api.getAllowedUsers().then(setUsers).catch((e) => setError(e.message));

  useEffect(() => {
    if (isAdmin) load();
  }, [isAdmin]);

  if (!isAdmin) {
    return (
      <div>
        <div className="page-header">
          <h1>משתמשים</h1>
        </div>
        <div className="card">
          <div className="empty-state">רק מנהל יכול לנהל את רשימת המשתמשים.</div>
        </div>
      </div>
    );
  }

  const add = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    try {
      await api.addAllowedUser(form);
      if (form.password) {
        setNotice(
          `המשתמש נוצר. מסרו לו: אימייל ${form.email} וסיסמה ${form.password}. הוא יכול להתחבר מיד.`
        );
      } else {
        setNotice('המשתמש נוסף לרשימת המורשים.');
      }
      setForm({ email: '', name: '', password: '' });
      load();
    } catch (e) {
      setError(e.message);
    }
  };

  const remove = async (id) => {
    if (!confirm('להסיר את המשתמש? הוא לא יוכל להתחבר יותר.')) return;
    setError('');
    try {
      await api.deleteAllowedUser(id);
      load();
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1>משתמשים מורשים</h1>
        <p className="page-subtitle">רק אנשים ברשימה יכולים להתחבר למערכת (בגוגל או באימייל/סיסמה)</p>
      </div>
      {error && <div className="error-banner">{error}</div>}
      {notice && <div className="add-toast">{notice}</div>}

      <form className="card" onSubmit={add}>
        <h3>הוספת משתמש מורשה</h3>
        <div className="form-row">
          <div className="field">
            <label>אימייל</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
            />
          </div>
          <div className="field">
            <label>שם (אופציונלי)</label>
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="field">
            <label>סיסמה (אופציונלי)</label>
            <input
              type="text"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="לפחות 6 תווים"
            />
          </div>
          <button type="submit">הוסף</button>
        </div>
        <p className="muted" style={{ marginTop: 4 }}>
          אם תזינו סיסמה — ייווצר למשתמש חשבון מיד, ותוכלו למסור לו את האימייל והסיסמה.
          אם תשאירו ריק — המשתמש יתחבר עם Google בלבד.
        </p>
      </form>

      <div className="card table-wrap">
        <table>
          <thead>
            <tr>
              <th>אימייל</th>
              <th>שם</th>
              <th>נוסף בתאריך</th>
              <th>פעולות</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td>{u.email}</td>
                <td>{u.name || '—'}</td>
                <td>{new Date(u.createdAt).toLocaleDateString('he-IL')}</td>
                <td className="actions-cell">
                  <button className="small danger" onClick={() => remove(u.id)}>הסרה</button>
                </td>
              </tr>
            ))}
            {users.length === 0 && (
              <tr>
                <td colSpan={4}>
                  <div className="empty-state">אין עדיין משתמשים מורשים נוספים. הוסיפו למעלה.</div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
