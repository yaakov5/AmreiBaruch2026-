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
  firstPayment: '',
  firstPaymentMethod: 'CASH',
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
  const [paymentsModalId, setPaymentsModalId] = useState(null);
  const [paymentDraft, setPaymentDraft] = useState({ amount: '', method: 'CASH' });

  const paymentsModalRecord = expenses.find((e) => e.id === paymentsModalId) || null;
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
      if (form.firstPayment) {
        fd.append('firstPayment', form.firstPayment);
        fd.append('firstPaymentMethod', form.firstPaymentMethod);
      }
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

  const openPaymentsModal = (record) => {
    setPaymentsModalId(record.id);
    setPaymentDraft({ amount: '', method: 'CASH' });
    setError('');
  };

  const addPayment = async (e) => {
    e.preventDefault();
    if (!paymentDraft.amount) return;
    setError('');
    try {
      await api.addExpensePayment(paymentsModalId, {
        amount: Number(paymentDraft.amount),
        date: paymentsModalRecord?.gregorianDate?.slice(0, 10),
        method: paymentDraft.method || 'CASH',
      });
      setPaymentDraft({ amount: '', method: 'CASH' });
      load();
    } catch (e) {
      setError(e.message);
    }
  };

  const removePayment = async (paymentId) => {
    try {
      await api.deleteExpensePayment(paymentId);
      load();
    } catch (e) {
      setError(e.message);
    }
  };

  const paidOf = (ex) => (ex.payments || []).reduce((s, p) => s + p.amount, 0);

  return (
    <div>
      <div className="page-header">
        <h1>הוצאות</h1>
        <p className="page-subtitle">רישום הוצאות והתחייבויות, עם מעקב תשלומים וצירוף חשבונית</p>
      </div>
      {error && !showAddForm && !paymentsModalRecord && !editId && <div className="error-banner">{error}</div>}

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
              <label>סכום ההוצאה</label>
              <input
                type="number"
                step="0.1"
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
              />
            </div>
            <WeekSelect value={form.date} onChange={(d) => setForm({ ...form, date: d })} label="בחר שבת / פרשה" />
          </div>
          <div className="form-row">
            <div className="field">
              <label>תשלום ראשוני (אופציונלי)</label>
              <input
                type="number"
                step="0.1"
                value={form.firstPayment}
                onChange={(e) => setForm({ ...form, firstPayment: e.target.value })}
              />
            </div>
            {form.firstPayment && (
              <div className="field">
                <label>אופן תשלום</label>
                <select
                  value={form.firstPaymentMethod}
                  onChange={(e) => setForm({ ...form, firstPaymentMethod: e.target.value })}
                >
                  {PAYMENT_METHODS.map((m) => (
                    <option key={m.value} value={m.value}>{m.label}</option>
                  ))}
                </select>
              </div>
            )}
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
              <th>שולם</th>
              <th>יתרה</th>
              <th>תשלומים</th>
              <th>חשבונית</th>
              <th>פעולות</th>
            </tr>
          </thead>
          <tbody>
            {expenses.map((ex) => {
              const paid = paidOf(ex);
              return (
                <tr key={ex.id}>
                  <td>{ex.category?.name || '—'}</td>
                  <td>{ex.description}</td>
                  <td>{ex.amount}</td>
                  <td>{paid}</td>
                  <td>{ex.amount - paid}</td>
                  <td>
                    <button className="pay-btn" onClick={() => openPaymentsModal(ex)}>
                      תשלומים
                      {(ex.payments || []).length > 0 && <span className="pay-count">{ex.payments.length}</span>}
                    </button>
                  </td>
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
              );
            })}
            {expenses.length === 0 && (
              <tr>
                <td colSpan={8}>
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
                  <label>סכום ההוצאה</label>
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

      <Modal
        open={!!paymentsModalRecord}
        onClose={() => setPaymentsModalId(null)}
        title={paymentsModalRecord ? `תשלומים — ${paymentsModalRecord.description}` : ''}
      >
        {paymentsModalRecord && (
          <>
            {error && <div className="error-banner">{error}</div>}
            <div className="summary-bar" style={{ marginBottom: 16 }}>
              <div className="summary-item">
                <div className="value">{paymentsModalRecord.amount}</div>
                <div className="label">סכום ההוצאה</div>
              </div>
              <div className="summary-item positive">
                <div className="value">{paidOf(paymentsModalRecord)}</div>
                <div className="label">שולם</div>
              </div>
              <div className={`summary-item ${paymentsModalRecord.amount - paidOf(paymentsModalRecord) > 0 ? 'negative' : ''}`}>
                <div className="value">{paymentsModalRecord.amount - paidOf(paymentsModalRecord)}</div>
                <div className="label">יתרה</div>
              </div>
            </div>

            <h3 style={{ fontSize: 15 }}>תשלומים שבוצעו</h3>
            <div className="table-wrap" style={{ marginBottom: 16 }}>
              <table>
                <thead>
                  <tr>
                    <th>סכום</th>
                    <th>אופן תשלום</th>
                    <th>תאריך</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {(paymentsModalRecord.payments || []).map((p) => (
                    <tr key={p.id}>
                      <td>{p.amount}₪</td>
                      <td>{PAYMENT_METHOD_LABELS[p.method] || '—'}</td>
                      <td>{new Date(p.date).toLocaleDateString('he-IL')}</td>
                      <td className="actions-cell">
                        <button className="small danger" onClick={() => removePayment(p.id)}>מחיקה</button>
                      </td>
                    </tr>
                  ))}
                  {(paymentsModalRecord.payments || []).length === 0 && (
                    <tr>
                      <td colSpan={4}>
                        <div className="empty-state">אין תשלומים עדיין</div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <h3 style={{ fontSize: 15 }}>הוספת תשלום</h3>
            <form onSubmit={addPayment}>
              <div className="form-row">
                <div className="field">
                  <label>סכום</label>
                  <input
                    type="number"
                    step="0.1"
                    value={paymentDraft.amount}
                    onChange={(e) => setPaymentDraft({ ...paymentDraft, amount: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>אופן תשלום</label>
                  <select
                    value={paymentDraft.method}
                    onChange={(e) => setPaymentDraft({ ...paymentDraft, method: e.target.value })}
                  >
                    {PAYMENT_METHODS.map((m) => (
                      <option key={m.value} value={m.value}>{m.label}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="form-row" style={{ justifyContent: 'flex-end' }}>
                <button type="submit">הוסף תשלום</button>
              </div>
            </form>
          </>
        )}
      </Modal>
    </div>
  );
}
