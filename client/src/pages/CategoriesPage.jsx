import { useEffect, useState } from 'react';
import { api } from '../api';

const TYPE_LABELS = {
  INCOME_ONLY: 'הכנסה בלבד',
  EXPENSE_ONLY: 'הוצאה בלבד',
  BOTH: 'הכנסה והוצאה',
};

export default function CategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ name: '', type: 'INCOME_ONLY' });
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({ name: '', type: 'INCOME_ONLY' });

  const load = () => api.getCategories().then(setCategories).catch((e) => setError(e.message));

  useEffect(() => {
    load();
  }, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.createCategory(form);
      setForm({ name: '', type: 'INCOME_ONLY' });
      load();
    } catch (e) {
      setError(e.message);
    }
  };

  const startEdit = (c) => {
    setEditingId(c.id);
    setEditForm({ name: c.name, type: c.type });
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
        <p className="page-subtitle">הגדרת סוגי ההכנסות וההוצאות</p>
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
          <button type="submit">הוסף</button>
        </div>
      </form>

      <div className="card table-wrap">
        <table>
          <thead>
            <tr>
              <th>שם קטגוריה</th>
              <th>סוג</th>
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
                  <td className="actions-cell">
                    <button className="small" onClick={() => saveEdit(c.id)}>שמור</button>
                    <button className="small secondary" onClick={() => setEditingId(null)}>ביטול</button>
                  </td>
                </tr>
              ) : (
                <tr key={c.id}>
                  <td>{c.name}</td>
                  <td>{TYPE_LABELS[c.type]}</td>
                  <td className="actions-cell">
                    <button className="small secondary" onClick={() => startEdit(c)}>עריכה</button>
                    <button className="small danger" onClick={() => remove(c.id)}>מחיקה</button>
                  </td>
                </tr>
              )
            )}
            {categories.length === 0 && (
              <tr>
                <td colSpan={3}>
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
