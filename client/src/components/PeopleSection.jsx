import { useEffect, useState } from 'react';
import { api } from '../api';
import Modal from './Modal.jsx';
import PersonHistoryReport from './PersonHistoryReport.jsx';

const emptyForm = { fullName: '', phone: '' };

export default function PeopleSection() {
  const [people, setPeople] = useState([]);
  const [error, setError] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState(emptyForm);
  const [selectedPerson, setSelectedPerson] = useState(null);
  const [personReport, setPersonReport] = useState(null);

  const load = () => api.getPeople().then(setPeople).catch((e) => setError(e.message));

  useEffect(() => {
    load();
  }, []);

  const openAddForm = () => {
    setForm(emptyForm);
    setError('');
    setShowAddForm(true);
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.createPerson(form);
      setShowAddForm(false);
      load();
    } catch (e) {
      setError(e.message);
    }
  };

  const startEdit = (p) => {
    setEditingId(p.id);
    setEditForm({ fullName: p.fullName, phone: p.phone || '' });
  };

  const saveEdit = async (id) => {
    setError('');
    try {
      await api.updatePerson(id, editForm);
      setEditingId(null);
      load();
    } catch (e) {
      setError(e.message);
    }
  };

  const remove = async (id) => {
    if (!confirm('למחוק את האדם? רשומות הכנסה קיימות ישמרו ללא שיוך.')) return;
    setError('');
    try {
      await api.deletePerson(id);
      load();
    } catch (e) {
      setError(e.message);
    }
  };

  const openPersonDetail = (person) => {
    setSelectedPerson(person);
    setPersonReport(null);
    api.getPersonReport(person.id, {}).then(setPersonReport).catch((e) => setError(e.message));
  };

  return (
    <div className="card">
      <div className="card-title-row">
        <h3>אנשים (חברי קהילה)</h3>
        <button type="button" onClick={openAddForm}>הוספת אדם חדש</button>
      </div>
      {error && <div className="error-banner">{error}</div>}

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>שם מלא</th>
              <th>טלפון</th>
              <th>פעולות</th>
            </tr>
          </thead>
          <tbody>
            {people.map((p) =>
              editingId === p.id ? (
                <tr key={p.id}>
                  <td>
                    <input
                      value={editForm.fullName}
                      onChange={(e) => setEditForm({ ...editForm, fullName: e.target.value })}
                    />
                  </td>
                  <td>
                    <input
                      value={editForm.phone}
                      onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                    />
                  </td>
                  <td className="actions-cell">
                    <button className="small" onClick={() => saveEdit(p.id)}>שמור</button>
                    <button className="small secondary" onClick={() => setEditingId(null)}>ביטול</button>
                  </td>
                </tr>
              ) : (
                <tr key={p.id} className="clickable-row" onClick={() => openPersonDetail(p)}>
                  <td>{p.fullName}</td>
                  <td>{p.phone || '—'}</td>
                  <td className="actions-cell" onClick={(e) => e.stopPropagation()}>
                    <button className="small secondary" onClick={() => startEdit(p)}>עריכה</button>
                    <button className="small danger" onClick={() => remove(p.id)}>מחיקה</button>
                  </td>
                </tr>
              )
            )}
            {people.length === 0 && (
              <tr>
                <td colSpan={3}>
                  <div className="empty-state">אין אנשים עדיין — הוסיפו את החבר הראשון למעלה</div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Modal open={showAddForm} onClose={() => setShowAddForm(false)} title="הוספת אדם חדש">
        {error && <div className="error-banner">{error}</div>}
        <form onSubmit={handleAdd}>
          <div className="form-row">
            <div className="field">
              <label>שם מלא</label>
              <input
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                required
              />
            </div>
            <div className="field">
              <label>מספר טלפון</label>
              <input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </div>
          </div>
          <div className="form-row" style={{ justifyContent: 'flex-end' }}>
            <button type="button" className="secondary" onClick={() => setShowAddForm(false)}>סגירה</button>
            <button type="submit">הוסף</button>
          </div>
        </form>
      </Modal>

      <Modal
        open={!!selectedPerson}
        onClose={() => setSelectedPerson(null)}
        title={selectedPerson ? selectedPerson.fullName : ''}
      >
        {personReport ? (
          <PersonHistoryReport report={personReport} />
        ) : (
          <div className="empty-state">טוען נתונים...</div>
        )}
      </Modal>
    </div>
  );
}
