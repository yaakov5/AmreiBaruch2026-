import { useEffect, useState } from 'react';
import { api } from '../api';

const todayISO = () => new Date().toISOString().slice(0, 10);

export default function ChecklistPage() {
  const [weekOf, setWeekOf] = useState(todayISO());
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.getChecklist({ weekOf }).then(setData).catch((e) => setError(e.message));
  }, [weekOf]);

  const covered = data?.rows.filter((r) => r.hasContributor).length ?? 0;
  const missing = data?.rows.filter((r) => !r.hasContributor).length ?? 0;

  return (
    <div>
      <div className="page-header">
        <h1>צ'קליסט שבועי - סטטוס תורמים</h1>
        <p className="page-subtitle">מי כבר תרם השבוע, ומה עוד חשוף ללא תורם</p>
      </div>
      {error && <div className="error-banner">{error}</div>}

      <div className="card">
        <div className="form-row">
          <div className="field">
            <label>תאריך בתוך השבוע</label>
            <input type="date" value={weekOf} onChange={(e) => setWeekOf(e.target.value)} />
          </div>
        </div>
        {data && (
          <div className="hebrew-date-box">
            תאריך עברי: {data.hebrewDate} &nbsp;·&nbsp; פרשה: {data.parasha || '—'}
          </div>
        )}
      </div>

      {data && (
        <div className="summary-bar" style={{ marginBottom: 18 }}>
          <div className="summary-item positive">
            <div className="value">{covered}</div>
            <div className="label">יש תורם</div>
          </div>
          <div className={`summary-item ${missing > 0 ? 'negative' : ''}`}>
            <div className="value">{missing}</div>
            <div className="label">עדיין חשוף</div>
          </div>
        </div>
      )}

      {data && (
        <div className="card">
          <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>קטגוריה / הכנסה חד פעמית</th>
                <th>סטטוס</th>
              </tr>
            </thead>
            <tbody>
              {data.rows.map((r, idx) => (
                <tr key={idx}>
                  <td>{r.label}{r.isOneTime ? ' (חד פעמי)' : ''}</td>
                  <td>
                    {r.hasContributor ? (
                      <span className="pill ok">יש תורם: {r.contributors.join(', ')}</span>
                    ) : (
                      <span className="pill missing">אין תורם עדיין</span>
                    )}
                  </td>
                </tr>
              ))}
              {data.rows.length === 0 && (
                <tr>
                  <td colSpan={2}>
                    <div className="empty-state">אין קטגוריות מוגדרות</div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
          </div>
        </div>
      )}
    </div>
  );
}
