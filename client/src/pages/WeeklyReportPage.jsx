import { useEffect, useState } from 'react';
import { api } from '../api';
import WeekSelect from '../components/WeekSelect.jsx';

const todayISO = () => new Date().toISOString().slice(0, 10);

export default function WeeklyReportPage() {
  const [mode, setMode] = useState('WEEK'); // WEEK | RANGE
  const [weekOf, setWeekOf] = useState(todayISO());
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [report, setReport] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const params = mode === 'WEEK' ? { weekOf } : { from, to };
    api.getWeeklyReport(params).then(setReport).catch((e) => setError(e.message));
  }, [mode, weekOf, from, to]);

  return (
    <div>
      <div className="page-header">
        <h1>דוח שבועי לפי פרשה</h1>
        <p className="page-subtitle">סיכום כספי של הכנסות והוצאות, לשבת בודדת או לטווח תאריכים</p>
      </div>
      {error && <div className="error-banner">{error}</div>}

      <div className="card">
        <div className="form-row">
          <div className="field">
            <label>אופן הצגה</label>
            <select value={mode} onChange={(e) => setMode(e.target.value)}>
              <option value="WEEK">שבת נבחרת</option>
              <option value="RANGE">טווח תאריכים מותאם אישית</option>
            </select>
          </div>
          {mode === 'WEEK' ? (
            <WeekSelect value={weekOf} onChange={setWeekOf} label="בחר פרשה" />
          ) : (
            <>
              <div className="field">
                <label>מתאריך</label>
                <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
              </div>
              <div className="field">
                <label>עד תאריך</label>
                <input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
              </div>
            </>
          )}
        </div>
        {report?.meta.mode === 'week' && (
          <div className="hebrew-date-box">
            פרשה: {report.meta.parasha || '—'}
          </div>
        )}
      </div>

      {report && (
        <>
          <div className="card">
            <div className="summary-bar">
              <div className="summary-item">
                <div className="value">{report.totals.pledged}</div>
                <div className="label">סה"כ התחייבויות</div>
              </div>
              <div className="summary-item positive">
                <div className="value">{report.totals.income}</div>
                <div className="label">סה"כ שהתקבל</div>
              </div>
              <div className="summary-item">
                <div className="value">{report.totals.bills}</div>
                <div className="label">סה"כ הוצאות (התחייבות)</div>
              </div>
              <div className="summary-item negative">
                <div className="value">{report.totals.expense}</div>
                <div className="label">סה"כ ששולם</div>
              </div>
              <div className={`summary-item ${report.totals.net >= 0 ? 'positive' : 'negative'}`}>
                <div className="value">{report.totals.net}</div>
                <div className="label">רווח / הפסד נטו</div>
              </div>
            </div>
          </div>

          <div className="two-col-row">
            <div className="card">
              <h3>הכנסות</h3>
              <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>קטגוריה</th>
                    <th>תורם</th>
                    <th>התחייבות</th>
                    <th>שולם</th>
                    <th>יתרה</th>
                  </tr>
                </thead>
                <tbody>
                  {report.incomeTable.map((r) => (
                    <tr key={r.id}>
                      <td>{r.categoryName}</td>
                      <td>{r.personName}</td>
                      <td>{r.pledged}</td>
                      <td>{r.paid}</td>
                      <td>{r.pledged - r.paid}</td>
                    </tr>
                  ))}
                  {report.incomeTable.length === 0 && (
                    <tr>
                      <td colSpan={5}>
                        <div className="empty-state">אין הכנסות בתקופה זו</div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
              </div>
            </div>

            <div className="card">
              <h3>הוצאות</h3>
              <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>קטגוריה</th>
                    <th>תיאור</th>
                    <th>סכום</th>
                    <th>שולם</th>
                    <th>יתרה</th>
                  </tr>
                </thead>
                <tbody>
                  {report.expenseTable.map((r) => (
                    <tr key={r.id}>
                      <td>{r.categoryName}</td>
                      <td>{r.description}</td>
                      <td>{r.amount}</td>
                      <td>{r.paid}</td>
                      <td>{r.amount - r.paid}</td>
                    </tr>
                  ))}
                  {report.expenseTable.length === 0 && (
                    <tr>
                      <td colSpan={5}>
                        <div className="empty-state">אין הוצאות בתקופה זו</div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
