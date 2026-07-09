import { useEffect, useRef, useState } from 'react';
import { api } from '../api';
import Modal from './Modal.jsx';
import PersonHistoryReport from './PersonHistoryReport.jsx';

const emptyForm = { fullName: '', phone: '' };

// Try to read a name/phone from an arbitrary spreadsheet row object.
function pickFields(row) {
  const keys = Object.keys(row);
  const findKey = (patterns) =>
    keys.find((k) => patterns.some((p) => p.test(k.toString())));
  const nameKey =
    findKey([/שם/, /name/i]) || keys[0];
  const phoneKey =
    findKey([/טלפון/, /נייד/, /פלאפון/, /מספר/, /phone/i, /mobile/i, /tel/i]) || keys[1];
  return {
    fullName: nameKey ? (row[nameKey] ?? '').toString().trim() : '',
    phone: phoneKey && phoneKey !== nameKey ? (row[phoneKey] ?? '').toString().trim() : '',
  };
}

export default function PeopleSection() {
  const [people, setPeople] = useState([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [importing, setImporting] = useState(false);
  const fileRef = useRef(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState(emptyForm);
  const [selectedPerson, setSelectedPerson] = useState(null);
  const [personReport, setPersonReport] = useState(null);
  const [search, setSearch] = useState('');

  const load = () => api.getPeople().then(setPeople).catch((e) => setError(e.message));

  useEffect(() => {
    load();
  }, []);

  const openAddForm = () => {
    setForm(emptyForm);
    setError('');
    setNotice('');
    setShowAddForm(true);
  };

  const handleImportFile = async (e) => {
    const file = e.target.files?.[0];
    if (file) e.target.value = '';
    if (!file) return;
    setError('');
    setNotice('');
    setImporting(true);
    try {
      const XLSX = await import('xlsx');
      const buf = await file.arrayBuffer();
      const wb = XLSX.read(buf, { type: 'array' });
      const sheet = wb.Sheets[wb.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json(sheet, { defval: '' });
      const parsed = rows.map(pickFields).filter((p) => p.fullName);
      if (parsed.length === 0) {
        throw new Error('לא נמצאו שמות בקובץ. ודאו שיש עמודה עם שם.');
      }
      const result = await api.bulkImportPeople(parsed);
      setNotice(
        `נוספו ${result.created} אנשים${result.skipped ? ` · דילוג על ${result.skipped} (ריקים או כפולים)` : ''}.`
      );
      load();
    } catch (err) {
      setError(err.message || 'ייבוא הקובץ נכשל');
    } finally {
      setImporting(false);
    }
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

  const q = search.trim().toLowerCase();
  const filteredPeople = q
    ? people.filter(
        (p) =>
          p.fullName.toLowerCase().includes(q) ||
          (p.phone || '').toLowerCase().includes(q)
      )
    : people;

  return (
    <div className="card">
      <div className="card-title-row">
        <h3>אנשים (חברי קהילה)</h3>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <input
            ref={fileRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            style={{ display: 'none' }}
            onChange={handleImportFile}
          />
          <button
            type="button"
            className="secondary"
            disabled={importing}
            onClick={() => fileRef.current?.click()}
          >
            {importing ? 'מייבא…' : 'ייבוא מאקסל'}
          </button>
          <button type="button" onClick={openAddForm}>הוספת אדם חדש</button>
        </div>
      </div>
      {error && <div className="error-banner">{error}</div>}
      {notice && <div className="add-toast">{notice}</div>}

      <div className="field" style={{ marginBottom: 14, maxWidth: 320 }}>
        <input
          type="search"
          placeholder="חיפוש לפי שם או טלפון…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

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
            {filteredPeople.map((p) =>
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
            {filteredPeople.length === 0 && (
              <tr>
                <td colSpan={3}>
                  <div className="empty-state">
                    {people.length === 0
                      ? 'אין אנשים עדיין — הוסיפו את החבר הראשון למעלה'
                      : 'לא נמצאו תוצאות לחיפוש'}
                  </div>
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
