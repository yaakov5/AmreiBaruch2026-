import { useEffect, useState } from 'react';
import { api } from '../api';
import Modal from '../components/Modal.jsx';
import WeekSelect from '../components/WeekSelect.jsx';
import { PAYMENT_METHODS, PAYMENT_METHOD_LABELS } from '../constants';

const todayISO = () => new Date().toISOString().slice(0, 10);

const emptyForm = {
  categoryId: '',
  description: '',
  amount: '',
  date: todayISO(),
  invoice: null,
  paymentMethod: 'CASH',
};

export default function ExpensesPage() {
  const [categories, setCategories] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState('');
  const [filterWeek, setFilterWeek] = useState(todayISO());
  const [showAddForm, setShowAddForm] = useState(false);
  const [justAdded, setJustAdded] = useState(false);
  const [fileInputKey, setFileInputKey] = useState(0);
  const [editId, setEditId] = useState(null);
  const [editForm, setEditForm] = useState(null);
  const [editFileKey, setEditFileKey] = useState(0);

  const expenseCategories = categories.filter((c) => c.type === 'EXPENSE_ONLY' || c.type === 'BOTH');

  const load = () => {
    api.getExpenses({ weekOf: filterWeek }).then(setExpenses).catch((e) => setError(e.message));
  };

  useEffect(() => {
    api.getCategories().then(setCategories).catch((e) => setError(e.message));
  }, []);

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterWeek]);

  const openAddForm = () => {
    setForm({ ...emptyForm, date: filterWeek });
    setJustAdded(false);
    setError('');
    setShowAddForm(true);
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    setError('');
    setJustAdded(false);
    try {
      if (!form.description.trim()) throw new Error('יש להזין תיאור');
      if (!form.amount) throw new Error('יש להזין סכום');

      const fd = new FormData();
      if (form.categoryId) fd.append('categoryId', form.categoryId);
      fd.append('description', form.description);
      fd.append('amount', form.amount);
      fd.append('gregorianDate', form.date);
      fd.append('paymentMethod', form.paymentMethod);
      if (form.invoice) fd.append('invoice', form.invoice);

      await api.createExpense(fd);
      setForm({ ...emptyForm, date: form.date });
      setFileInputKey((k) => k + 1);
      setJustAdded(true);
      if (form.date === filterWeek) load();
      else setFilterWeek(form.date);
    } catch (e) {
      setError(e.message);
    }
  };

  const openEdit = (ex) => {
    setError('');
    setEditForm({
      categoryId: ex.categoryId ? String(ex.categoryId) : '',
      description: ex.description || '',
      amount: String(ex.amount),
      date: ex.gregorianDate.slice(0, 10),
      paymentMethod: ex.paymentMethod || 'CASH',
      invoice: null,
    });
    setEditFileKey((k) => k + 1);
    setEditId(ex.id);
  };

  const saveEdit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      if (!editForm.description.trim()) throw new Error('יש להזין תיאור');
      if (!editForm.amount) throw new Error('יש להזין סכום');
      const fd = new FormData();
      fd.append('categoryId', editForm.categoryId || '');
      fd.append('description', editForm.description);
      fd.append('amount', editForm.amount);
      fd.append('gregorianDate', editForm.date);
      fd.append('paymentMethod', editForm.paymentMethod);
      if (editForm.invoice) fd.append('invoice', editForm.invoice);
      await api.updateExpense(editId, fd);
      setEditId(null);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const remove = async (id) => {
    if (!confirm('למחוק את רשומת ההוצאה?')) return;
    try {
      await api.deleteExpense(id);
      load();
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1>הוצאות</h1>
        <p className="page-subtitle">רישום הוצאות עם אפשרות לצירוף תמונת חשבונית</p>
      </div>
      {error && !showAddForm && <div className="error-banner">{error}</div>}

      <div className="card">
        <div className="card-title-row">
          <h3 style={{ margin: 0 }}>הוצאות לשבוע נבחר</h3>
          <button type="button" onClick={openAddForm}>הוספת הוצאה</button>
        </div>
        <div className="field" style={{ maxWidth: 220 }}>
          <label>שבוע לתצוגה</label>
          <input type="date" value={filterWeek} onChange={(e) => setFilterWeek(e.target.value)} />
        </div>
      </div>

      <Modal open={showAddForm} onClose={() => setShowAddForm(false)} title="הוספת הוצאה">
        {error && <div className="error-banner">{error}</div>}
        {justAdded && <div className="add-toast">ההוצאה נוספה בהצלחה — אפשר להמשיך להוסיף עוד</div>}
        <form onSubmit={handleAdd}>
          <div className="form-row">
            <div className="field">
              <label>קטגוריה</label>
              <select value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })}>
                <option value="">— ללא קטגוריה —</option>
                {expenseCategories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>תיאור</label>
              <input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
          </div>
          <div className="form-row">
            <div className="field">
              <label>סכום</label>
              <input
                type="number"
                step="0.1"
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
              />
            </div>
            <WeekSelect value={form.date} onChange={(d) => setForm({ ...form, date: d })} label="בחר שבת / פרשה" />
            <div className="field">
              <label>או תאריך מדויק</label>
              <input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
            </div>
          </div>
          <div className="form-row">
            <div className="field">
              <label>אופן תשלום</label>
              <select
                value={form.paymentMethod}
                onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}
              >
                {PAYMENT_METHODS.map((m) => (
                  <option key={m.value} value={m.value}>{m.label}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>תמונת חשבונית</label>
              <input
                key={fileInputKey}
                type="file"
                accept="image/*,application/pdf"
                onChange={(e) => setForm({ ...form, invoice: e.target.files[0] })}
              />
            </div>
          </div>
          <div className="form-row" style={{ justifyContent: 'flex-end' }}>
            <button type="button" className="secondary" onClick={() => setShowAddForm(false)}>סגירה</button>
            <button type="submit">הוסף הוצאה</button>
          </div>
        </form>
      </Modal>

      <div className="card">
        <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>קטגוריה</th>
              <th>תיאור</th>
              <th>סכום</th>
              <th>תאריך</th>
              <th>אופן תשלום</th>
              <th>חשבונית</th>
              <th>פעולות</th>
            </tr>
          </thead>
          <tbody>
            {expenses.map((ex) => (
              <tr key={ex.id}>
                <td>{ex.category?.name || '—'}</td>
                <td>{ex.description}</td>
                <td>{ex.amount}</td>
                <td>{new Date(ex.gregorianDate).toLocaleDateString('he-IL')}</td>
                <td>{PAYMENT_METHOD_LABELS[ex.paymentMethod] || '—'}</td>
                <td>
                  {ex.invoiceImagePath ? (
                    <a href={ex.invoiceImagePath} target="_blank" rel="noreferrer">צפייה</a>
                  ) : (
                    '—'
                  )}
                </td>
                <td className="actions-cell">
                  <button className="small secondary" onClick={() => openEdit(ex)}>עריכה</button>
                  <button className="small danger" onClick={() => remove(ex.id)}>מחיקה</button>
                </td>
              </tr>
            ))}
            {expenses.length === 0 && (
              <tr>
                <td colSpan={7}>
                  <div className="empty-state">אין הוצאות רשומות לשבוע זה — לחצו על "הוספת הוצאה" למעלה</div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
        </div>
      </div>

      <Modal open={!!editId} onClose={() => setEditId(null)} title="עריכת הוצאה">
        {editForm && (
          <>
            {error && <div className="error-banner">{error}</div>}
            <form onSubmit={saveEdit}>
              <div className="form-row">
                <div className="field">
                  <label>קטגוריה</label>
                  <select value={editForm.categoryId} onChange={(e) => setEditForm({ ...editForm, categoryId: e.target.value })}>
                    <option value="">— ללא קטגוריה —</option>
                    {expenseCategories.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label>תיאור</label>
                  <input value={editForm.description} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} />
                </div>
              </div>
              <div className="form-row">
                <div className="field">
                  <label>סכום</label>
                  <input
                    type="number"
                    step="0.1"
                    value={editForm.amount}
                    onChange={(e) => setEditForm({ ...editForm, amount: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>תאריך</label>
                  <input type="date" value={editForm.date} onChange={(e) => setEditForm({ ...editForm, date: e.target.value })} />
                </div>
                <div className="field">
                  <label>אופן תשלום</label>
                  <select value={editForm.paymentMethod} onChange={(e) => setEditForm({ ...editForm, paymentMethod: e.target.value })}>
                    {PAYMENT_METHODS.map((m) => (
                      <option key={m.value} value={m.value}>{m.label}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="field">
                  <label>החלפת תמונת חשבונית (אופציונלי)</label>
                  <input
                    key={editFileKey}
                    type="file"
                    accept="image/*,application/pdf"
                    onChange={(e) => setEditForm({ ...editForm, invoice: e.target.files[0] })}
                  />
                </div>
              </div>
              <div className="form-row" style={{ justifyContent: 'flex-end' }}>
                <button type="button" className="secondary" onClick={() => setEditId(null)}>ביטול</button>
                <button type="submit">שמירה</button>
              </div>
            </form>
          </>
        )}
      </Modal>
    </div>
  );
}
