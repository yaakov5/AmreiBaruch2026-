import { useEffect, useState } from 'react';
import { api } from '../api';
import Modal from '../components/Modal.jsx';
import WeekSelect from '../components/WeekSelect.jsx';
import { PAYMENT_METHODS, PAYMENT_METHOD_LABELS } from '../constants';

const todayISO = () => new Date().toISOString().slice(0, 10);

const emptyForm = {
  categoryChoice: '',
  oneTimeLabel: '',
  personChoice: '',
  newPersonName: '',
  newPersonPhone: '',
  pledgedAmount: '',
  firstPayment: '',
  firstPaymentMethod: 'CASH',
};

export default function IncomePage() {
  const [date, setDate] = useState(todayISO());
  const [hebInfo, setHebInfo] = useState(null);
  const [parashaOverride, setParashaOverride] = useState('');
  const [categories, setCategories] = useState([]);
  const [people, setPeople] = useState([]);
  const [records, setRecords] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [justAdded, setJustAdded] = useState(false);
  const [paymentsModalId, setPaymentsModalId] = useState(null);
  const [paymentDraft, setPaymentDraft] = useState({ amount: '', method: 'CASH' });
  const [editRecord, setEditRecord] = useState(null);
  const [editForm, setEditForm] = useState(null);

  const paymentsModalRecord = records.find((r) => r.id === paymentsModalId) || null;

  const incomeCategories = categories.filter((c) => {
    if (c.type !== 'INCOME_ONLY' && c.type !== 'BOTH') return false;
    // One-time categories only appear in the dropdown for their own week.
    if (c.recurrence === 'ONE_TIME') {
      return c.weekDate && new Date(c.weekDate).toISOString().slice(0, 10) === date;
    }
    return true;
  });

  const loadWeek = () => {
    api.getIncome({ weekOf: date }).then(setRecords).catch((e) => setError(e.message));
  };

  useEffect(() => {
    api.getCategories().then(setCategories).catch((e) => setError(e.message));
    api.getPeople().then(setPeople).catch((e) => setError(e.message));
  }, []);

  useEffect(() => {
    api.getHebcalInfo(date).then(setHebInfo).catch(() => setHebInfo(null));
    loadWeek();
    setParashaOverride('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date]);

  const openAddForm = () => {
    setForm(emptyForm);
    setJustAdded(false);
    setError('');
    setShowAddForm(true);
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    setError('');
    setJustAdded(false);
    try {
      let personId = form.personChoice ? Number(form.personChoice) : null;
      if (form.personChoice === 'NEW') {
        if (!form.newPersonName.trim()) {
          throw new Error('יש להזין שם לאדם החדש');
        }
        const created = await api.createPerson({
          fullName: form.newPersonName,
          phone: form.newPersonPhone,
        });
        personId = created.id;
        setPeople((prev) => [...prev, created].sort((a, b) => a.fullName.localeCompare(b.fullName, 'he')));
      }

      const isOneTime = form.categoryChoice === 'ONE_TIME';
      if (!isOneTime && !form.categoryChoice) {
        throw new Error('יש לבחור קטגוריה');
      }
      if (!form.pledgedAmount) {
        throw new Error('יש להזין סכום התחייבות');
      }

      const created = await api.createIncome({
        categoryId: isOneTime ? null : Number(form.categoryChoice),
        isOneTime,
        oneTimeLabel: isOneTime ? form.oneTimeLabel : null,
        personId,
        gregorianDate: date,
        parashaOverride: parashaOverride || null,
        pledgedAmount: Number(form.pledgedAmount),
      });

      if (form.firstPayment) {
        await api.addPayment(created.id, {
          amount: Number(form.firstPayment),
          date,
          method: form.firstPaymentMethod,
        });
      }

      setForm(emptyForm);
      setJustAdded(true);
      loadWeek();
    } catch (e) {
      setError(e.message);
    }
  };

  const removeRecord = async (id) => {
    if (!confirm('למחוק רשומת הכנסה זו?')) return;
    try {
      await api.deleteIncome(id);
      loadWeek();
    } catch (e) {
      setError(e.message);
    }
  };

  const openEdit = (r) => {
    setError('');
    setEditForm({
      categoryChoice: r.isOneTime ? 'ONE_TIME' : r.categoryId ? String(r.categoryId) : '',
      oneTimeLabel: r.oneTimeLabel || '',
      personChoice: r.personId ? String(r.personId) : '',
      pledgedAmount: String(r.pledgedAmount),
      gregorianDate: r.gregorianDate.slice(0, 10),
    });
    setEditRecord(r);
  };

  const saveEdit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const isOneTime = editForm.categoryChoice === 'ONE_TIME';
      if (!isOneTime && !editForm.categoryChoice) throw new Error('יש לבחור קטגוריה');
      if (isOneTime && !editForm.oneTimeLabel.trim()) throw new Error('יש להזין תיאור');
      if (!editForm.pledgedAmount) throw new Error('יש להזין סכום התחייבות');
      await api.updateIncome(editRecord.id, {
        categoryId: isOneTime ? null : Number(editForm.categoryChoice),
        isOneTime,
        oneTimeLabel: isOneTime ? editForm.oneTimeLabel : null,
        personId: editForm.personChoice ? Number(editForm.personChoice) : null,
        gregorianDate: editForm.gregorianDate,
        pledgedAmount: Number(editForm.pledgedAmount),
      });
      setEditRecord(null);
      loadWeek();
    } catch (err) {
      setError(err.message);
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
      await api.addPayment(paymentsModalId, {
        amount: Number(paymentDraft.amount),
        date,
        method: paymentDraft.method || 'CASH',
      });
      setPaymentDraft({ amount: '', method: 'CASH' });
      loadWeek();
    } catch (e) {
      setError(e.message);
    }
  };

  const removePayment = async (paymentId) => {
    try {
      await api.deletePayment(paymentId);
      loadWeek();
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1>הכנסות</h1>
        <p className="page-subtitle">רישום תרומות והתחייבויות לפי שבת, עם מעקב תשלומים</p>
      </div>
      {error && !showAddForm && <div className="error-banner">{error}</div>}

      <div className="card">
        <div className="card-title-row">
          <h3 style={{ margin: 0 }}>שבת נבחרת</h3>
          <button type="button" onClick={openAddForm}>הוספת תורם</button>
        </div>
        <div className="form-row">
          <WeekSelect value={date} onChange={setDate} label="בחר שבת / פרשה" />
        </div>
        {hebInfo && (
          <div className="hebrew-date-box">
            פרשה: {parashaOverride || hebInfo.parasha || '—'}
          </div>
        )}
      </div>

      <Modal open={showAddForm} onClose={() => setShowAddForm(false)} title="הוספת תורם">
        {error && <div className="error-banner">{error}</div>}
        {justAdded && <div className="add-toast">התורם נוסף בהצלחה — אפשר להמשיך להוסיף עוד</div>}
        <form onSubmit={handleAdd}>
          <div className="form-row">
            <div className="field">
              <label>קטגוריה</label>
              <select
                value={form.categoryChoice}
                onChange={(e) => setForm({ ...form, categoryChoice: e.target.value })}
              >
                <option value="">— בחר קטגוריה —</option>
                <option value="ONE_TIME">חד פעמי</option>
                {incomeCategories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            {form.categoryChoice === 'ONE_TIME' && (
              <div className="field">
                <label>תיאור ההכנסה החד-פעמית</label>
                <input
                  value={form.oneTimeLabel}
                  onChange={(e) => setForm({ ...form, oneTimeLabel: e.target.value })}
                />
              </div>
            )}
          </div>

          <div className="form-row">
            <div className="field">
              <label>שם התורם</label>
              <select
                value={form.personChoice}
                onChange={(e) => setForm({ ...form, personChoice: e.target.value })}
              >
                <option value="">— ללא תורם / עדיין לא ידוע —</option>
                <option value="NEW">+ אדם חדש</option>
                {people.map((p) => (
                  <option key={p.id} value={p.id}>{p.fullName}</option>
                ))}
              </select>
            </div>
            {form.personChoice === 'NEW' && (
              <>
                <div className="field">
                  <label>שם מלא</label>
                  <input
                    value={form.newPersonName}
                    onChange={(e) => setForm({ ...form, newPersonName: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>טלפון</label>
                  <input
                    value={form.newPersonPhone}
                    onChange={(e) => setForm({ ...form, newPersonPhone: e.target.value })}
                  />
                </div>
              </>
            )}
          </div>

          <div className="form-row">
            <div className="field">
              <label>סכום התחייבות</label>
              <input
                type="number"
                step="0.1"
                value={form.pledgedAmount}
                onChange={(e) => setForm({ ...form, pledgedAmount: e.target.value })}
              />
            </div>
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
          </div>
          <div className="form-row" style={{ justifyContent: 'flex-end' }}>
            <button type="button" className="secondary" onClick={() => setShowAddForm(false)}>סגירה</button>
            <button type="submit">הוסף תורם</button>
          </div>
        </form>
      </Modal>

      <div className="card">
        <h3>הכנסות לשבת זו</h3>
        <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>קטגוריה</th>
              <th>תורם</th>
              <th>התחייבות</th>
              <th>שולם</th>
              <th>יתרה</th>
              <th>תשלומים</th>
              <th>פעולות</th>
            </tr>
          </thead>
          <tbody>
            {records.map((r) => {
              const paid = r.payments.reduce((s, p) => s + p.amount, 0);
              const balance = r.pledgedAmount - paid;
              return (
                <tr key={r.id}>
                  <td>{r.isOneTime ? `${r.oneTimeLabel} (חד פעמי)` : r.category?.name || '—'}</td>
                  <td>{r.person?.fullName || '—'}</td>
                  <td>{r.pledgedAmount}</td>
                  <td>{paid}</td>
                  <td>{balance}</td>
                  <td>
                    <button className="pay-btn" onClick={() => openPaymentsModal(r)}>
                      תשלומים
                      {r.payments.length > 0 && <span className="pay-count">{r.payments.length}</span>}
                    </button>
                  </td>
                  <td className="actions-cell">
                    <button className="small secondary" onClick={() => openEdit(r)}>עריכה</button>
                    <button className="small danger" onClick={() => removeRecord(r.id)}>מחיקה</button>
                  </td>
                </tr>
              );
            })}
            {records.length === 0 && (
              <tr>
                <td colSpan={7}>
                  <div className="empty-state">אין הכנסות רשומות לשבת זו — לחצו על "הוספת תורם" למעלה</div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
        </div>
      </div>

      <Modal open={!!editRecord} onClose={() => setEditRecord(null)} title="עריכת הכנסה">
        {editRecord && editForm && (
          <>
            {error && <div className="error-banner">{error}</div>}
            <form onSubmit={saveEdit}>
              <div className="form-row">
                <div className="field">
                  <label>קטגוריה</label>
                  <select
                    value={editForm.categoryChoice}
                    onChange={(e) => setEditForm({ ...editForm, categoryChoice: e.target.value })}
                  >
                    <option value="">— בחר קטגוריה —</option>
                    <option value="ONE_TIME">חד פעמי</option>
                    {incomeCategories.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                {editForm.categoryChoice === 'ONE_TIME' && (
                  <div className="field">
                    <label>תיאור</label>
                    <input
                      value={editForm.oneTimeLabel}
                      onChange={(e) => setEditForm({ ...editForm, oneTimeLabel: e.target.value })}
                    />
                  </div>
                )}
              </div>
              <div className="form-row">
                <div className="field">
                  <label>תורם</label>
                  <select
                    value={editForm.personChoice}
                    onChange={(e) => setEditForm({ ...editForm, personChoice: e.target.value })}
                  >
                    <option value="">— ללא תורם —</option>
                    {people.map((p) => (
                      <option key={p.id} value={p.id}>{p.fullName}</option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label>סכום התחייבות</label>
                  <input
                    type="number"
                    step="0.1"
                    value={editForm.pledgedAmount}
                    onChange={(e) => setEditForm({ ...editForm, pledgedAmount: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>תאריך</label>
                  <input
                    type="date"
                    value={editForm.gregorianDate}
                    onChange={(e) => setEditForm({ ...editForm, gregorianDate: e.target.value })}
                  />
                </div>
              </div>
              <div className="form-row" style={{ justifyContent: 'flex-end' }}>
                <button type="button" className="secondary" onClick={() => setEditRecord(null)}>ביטול</button>
                <button type="submit">שמירה</button>
              </div>
            </form>
          </>
        )}
      </Modal>

      <Modal
        open={!!paymentsModalRecord}
        onClose={() => setPaymentsModalId(null)}
        title={
          paymentsModalRecord
            ? `תשלומים — ${paymentsModalRecord.isOneTime ? paymentsModalRecord.oneTimeLabel : paymentsModalRecord.category?.name || ''}${paymentsModalRecord.person ? ' · ' + paymentsModalRecord.person.fullName : ''}`
            : ''
        }
      >
        {paymentsModalRecord && (
          <>
            {error && <div className="error-banner">{error}</div>}
            <div className="summary-bar" style={{ marginBottom: 16 }}>
              <div className="summary-item">
                <div className="value">{paymentsModalRecord.pledgedAmount}</div>
                <div className="label">התחייבות</div>
              </div>
              <div className="summary-item positive">
                <div className="value">{paymentsModalRecord.payments.reduce((s, p) => s + p.amount, 0)}</div>
                <div className="label">שולם</div>
              </div>
              <div
                className={`summary-item ${
                  paymentsModalRecord.pledgedAmount - paymentsModalRecord.payments.reduce((s, p) => s + p.amount, 0) > 0
                    ? 'negative'
                    : ''
                }`}
              >
                <div className="value">
                  {paymentsModalRecord.pledgedAmount - paymentsModalRecord.payments.reduce((s, p) => s + p.amount, 0)}
                </div>
                <div className="label">יתרה</div>
              </div>
            </div>

            <h3 style={{ fontSize: 15 }}>תשלומים שהתקבלו</h3>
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
                  {paymentsModalRecord.payments.map((p) => (
                    <tr key={p.id}>
                      <td>{p.amount}₪</td>
                      <td>{PAYMENT_METHOD_LABELS[p.method] || '—'}</td>
                      <td>{new Date(p.date).toLocaleDateString('he-IL')}</td>
                      <td className="actions-cell">
                        <button className="small danger" onClick={() => removePayment(p.id)}>מחיקה</button>
                      </td>
                    </tr>
                  ))}
                  {paymentsModalRecord.payments.length === 0 && (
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
