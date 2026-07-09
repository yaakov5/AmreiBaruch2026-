import { useEffect, useState } from 'react';
import { api } from '../api';
import WeekSelect from '../components/WeekSelect.jsx';

const TYPE_LABELS = {
  INCOME_ONLY: 'הכנסה בלבד',
  EXPENSE_ONLY: 'הוצאה בלבד',
  BOTH: 'הכנסה והוצאה',
};

const emptyForm = { name: '', type: 'INCOME_ONLY', recurrence: 'FIXED', weekDate: '' };

export default function CategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [error, setError] = useState('');
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState(emptyForm);
  const [weekMap, setWeekMap] = useState({});

  const load = () => api.getCategories().then(setCategories).catch((e) => setError(e.message));

  useEffect(() => {
    load();
    api
      .getHebcalWeeks(30)
      .then((weeks) => {
        const map = {};
        weeks.forEach((w) => {
          map[new Date(w.shabbatDate).toISOString().slice(0, 10)] =
            (w.parasha || '').replace('פָּרָשַׁת ', 'פרשת ');
        });
        setWeekMap(map);
      })
      .catch(() => {});
  }, []);

  const recurrenceLabel = (c) => {
    if (c.recurrence !== 'ONE_TIME') return 'קבוע';
    const key = c.weekDate ? new Date(c.weekDate).toISOString().slice(0, 10) : '';
    const parasha = weekMap[key];
    return `חד פעמי · ${parasha || (key ? new Date(key).toLocaleDateString('he-IL') : '')}`;
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.createCategory(form);
      setForm(emptyForm);
      load();
    } catch (e) {
      setError(e.message);
    }
  };

  const startEdit = (c) => {
    setEditingId(c.id);
    setEditForm({
      name: c.name,
      type: c.type,
      recurrence: c.recurrence || 'FIXED',
      weekDate: c.weekDate ? new Date(c.weekDate).toISOString().slice(0, 10) : '',
    });
  };

  const saveEdit = async (id) => {
    setError('');
    try {
      await api.updateCategory(id, editForm);
      setEditingId(null);
      load();
    } catch (e) {
      setError(e.message);
    }
  };

  const remove = async (id) => {
    if (!confirm('למחוק את הקטגוריה? רשומות קיימות ישמרו ללא שיוך לקטגוריה.')) return;
    setError('');
    try {
      await api.deleteCategory(id);
      load();
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1>קטגוריות</h1>
        <p className="page-subtitle">הגדרת סוגי ההכנסות וההוצאות — קבועות או חד־פעמיות לשבת מסוימת</p>
      </div>
      {error && <div className="error-banner">{error}</div>}

      <form className="card" onSubmit={handleAdd}>
        <h3>הוספת קטגוריה חדשה</h3>
        <div className="form-row">
          <div className="field">
            <label>שם קטגוריה</label>
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          </div>
          <div className="field">
            <label>סוג</label>
            <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              {Object.entries(TYPE_LABELS).map(([val, label]) => (
                <option key={val} value={val}>{label}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>קבוע או חד פעמי</label>
            <select value={form.recurrence} onChange={(e) => setForm({ ...form, recurrence: e.target.value })}>
              <option value="FIXED">קבוע (כל שבוע)</option>
              <option value="ONE_TIME">חד פעמי (שבת מסוימת)</option>
            </select>
          </div>
          {form.recurrence === 'ONE_TIME' && (
            <WeekSelect value={form.weekDate} onChange={(d) => setForm({ ...form, weekDate: d })} label="לאיזו פרשה" />
          )}
          <button type="submit">הוסף</button>
        </div>
        {form.recurrence === 'ONE_TIME' && (
          <p className="muted" style={{ marginTop: 4 }}>
            קטגוריה חד־פעמית תופיע רק בצ'קליסט של אותה שבת.
          </p>
        )}
      </form>

      <div className="card table-wrap">
        <table>
          <thead>
            <tr>
              <th>שם קטגוריה</th>
              <th>סוג</th>
              <th>קבוע / חד פעמי</th>
              <th>פעולות</th>
            </tr>
          </thead>
          <tbody>
            {categories.map((c) =>
              editingId === c.id ? (
                <tr key={c.id}>
                  <td>
                    <input value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} />
                  </td>
                  <td>
                    <select value={editForm.type} onChange={(e) => setEditForm({ ...editForm, type: e.target.value })}>
                      {Object.entries(TYPE_LABELS).map(([val, label]) => (
                        <option key={val} value={val}>{label}</option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <select value={editForm.recurrence} onChange={(e) => setEditForm({ ...editForm, recurrence: e.target.value })}>
                      <option value="FIXED">קבוע</option>
                      <option value="ONE_TIME">חד פעמי</option>
                    </select>
                    {editForm.recurrence === 'ONE_TIME' && (
                      <WeekSelect value={editForm.weekDate} onChange={(d) => setEditForm({ ...editForm, weekDate: d })} label="פרשה" />
                    )}
                  </td>
                  <td className="actions-cell">
                    <button className="small" onClick={() => saveEdit(c.id)}>שמור</button>
                    <button className="small secondary" onClick={() => setEditingId(null)}>ביטול</button>
                  </td>
                </tr>
              ) : (
                <tr key={c.id}>
                  <td>{c.name}</td>
                  <td>{TYPE_LABELS[c.type]}</td>
                  <td>{recurrenceLabel(c)}</td>
                  <td className="actions-cell">
                    <button className="small secondary" onClick={() => startEdit(c)}>עריכה</button>
                    <button className="small danger" onClick={() => remove(c.id)}>מחיקה</button>
                  </td>
                </tr>
              )
            )}
            {categories.length === 0 && (
              <tr>
                <td colSpan={4}>
                  <div className="empty-state">אין קטגוריות עדיין</div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
