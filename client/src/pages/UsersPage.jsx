import { useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../authContext';
import { TABS } from '../constants';

const ALL_KEYS = TABS.map((t) => t.key);

export default function UsersPage() {
  const { isAdmin } = useAuth();
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState({ email: '', name: '', password: '' });
  const [formTabs, setFormTabs] = useState(new Set(ALL_KEYS));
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

  // A user's tabs; empty array in DB means "all tabs".
  const effectiveTabs = (u) => (u.tabs && u.tabs.length ? u.tabs : ALL_KEYS);

  const toggleUserTab = async (u, key) => {
    setError('');
    const cur = new Set(effectiveTabs(u));
    cur.has(key) ? cur.delete(key) : cur.add(key);
    const tabs = ALL_KEYS.filter((k) => cur.has(k));
    try {
      await api.updateAllowedUser(u.id, { tabs });
      load();
    } catch (e) {
      setError(e.message);
    }
  };

  const toggleFormTab = (key) => {
    setFormTabs((prev) => {
      const next = new Set(prev);
      next.has(key) ? next.delete(key) : next.add(key);
      return next;
    });
  };

  const add = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    try {
      await api.addAllowedUser({ ...form, tabs: ALL_KEYS.filter((k) => formTabs.has(k)) });
      if (form.password) {
        setNotice(
          `המשתמש נוצר. מסרו לו: אימייל ${form.email} וסיסמה ${form.password}. הוא יכול להתחבר מיד.`
        );
      } else {
        setNotice('המשתמש נוסף לרשימת המורשים.');
      }
      setForm({ email: '', name: '', password: '' });
      setFormTabs(new Set(ALL_KEYS));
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
        <p className="page-subtitle">
          רק אנשים ברשימה יכולים להתחבר. סמנו לכל אחד אילו לשוניות הוא רשאי לראות.
        </p>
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
        </div>
        <div className="field" style={{ minWidth: '100%' }}>
          <label>לשוניות מותרות</label>
          <div className="tab-checks">
            {TABS.map((t) => (
              <label key={t.key} className="tab-check">
                <input type="checkbox" checked={formTabs.has(t.key)} onChange={() => toggleFormTab(t.key)} />
                {t.label}
              </label>
            ))}
          </div>
        </div>
        <div className="form-row" style={{ justifyContent: 'flex-end' }}>
          <button type="submit">הוסף</button>
        </div>
        <p className="muted" style={{ marginTop: 4 }}>
          עם סיסמה — נוצר חשבון מיד. בלי סיסמה — המשתמש יתחבר עם Google.
        </p>
      </form>

      <div className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>אימייל</th>
                <th>שם</th>
                <th>לשוניות מותרות</th>
                <th>פעולות</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => {
                const et = effectiveTabs(u);
                return (
                  <tr key={u.id}>
                    <td>{u.email}</td>
                    <td>{u.name || '—'}</td>
                    <td>
                      <div className="tab-checks">
                        {TABS.map((t) => (
                          <label key={t.key} className="tab-check">
                            <input
                              type="checkbox"
                              checked={et.includes(t.key)}
                              onChange={() => toggleUserTab(u, t.key)}
                            />
                            {t.label}
                          </label>
                        ))}
                      </div>
                    </td>
                    <td className="actions-cell">
                      <button className="small danger" onClick={() => remove(u.id)}>הסרה</button>
                    </td>
                  </tr>
                );
              })}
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
    </div>
  );
}
