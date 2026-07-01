import { useEffect, useState } from 'react';
import { api } from '../api';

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
            <div className="field">
              <label>תאריך בתוך השבוע</label>
              <input type="date" value={weekOf} onChange={(e) => setWeekOf(e.target.value)} />
            </div>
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
            תאריך עברי: {report.meta.hebrewDate} &nbsp;·&nbsp; פרשה: {report.meta.parasha || '—'}
          </div>
        )}
      </div>

      {report && (
        <>
          <div className="card">
            <div className="summary-bar">
              <div className="summary-item positive">
                <div className="value">{report.totals.income}</div>
                <div className="label">סה"כ הכנסות</div>
              </div>
              <div className="summary-item negative">
                <div className="value">{report.totals.expense}</div>
                <div className="label">סה"כ הוצאות</div>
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
                  </tr>
                </thead>
                <tbody>
                  {report.incomeTable.map((r) => (
                    <tr key={r.id}>
                      <td>{r.categoryName}</td>
                      <td>{r.personName}</td>
                      <td>{r.pledged}</td>
                      <td>{r.paid}</td>
                    </tr>
                  ))}
                  {report.incomeTable.length === 0 && (
                    <tr>
                      <td colSpan={4}>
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
                  </tr>
                </thead>
                <tbody>
                  {report.expenseTable.map((r) => (
                    <tr key={r.id}>
                      <td>{r.categoryName}</td>
                      <td>{r.description}</td>
                      <td>{r.amount}</td>
                    </tr>
                  ))}
                  {report.expenseTable.length === 0 && (
                    <tr>
                      <td colSpan={3}>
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
