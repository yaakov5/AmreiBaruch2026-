export default function PersonHistoryReport({ report }) {
  if (!report) return null;

  return (
    <div>
      <div className="summary-bar" style={{ marginBottom: 16 }}>
        <div className="summary-item">
          <div className="value">{report.totals.pledged}</div>
          <div className="label">סה"כ התחייב</div>
        </div>
        <div className="summary-item positive">
          <div className="value">{report.totals.paid}</div>
          <div className="label">סה"כ שילם</div>
        </div>
        <div className={`summary-item ${report.totals.balance > 0 ? 'negative' : ''}`}>
          <div className="value">{report.totals.balance}</div>
          <div className="label">סה"כ חייב</div>
        </div>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>קטגוריה</th>
              <th>תאריך</th>
              <th>התחייבות</th>
              <th>שולם</th>
              <th>יתרה</th>
            </tr>
          </thead>
          <tbody>
            {report.rows.map((r) => (
              <tr key={r.id}>
                <td>{r.categoryName}</td>
                <td>{new Date(r.date).toLocaleDateString('he-IL')}</td>
                <td>{r.pledged}</td>
                <td>{r.paid}</td>
                <td>{r.balance}</td>
              </tr>
            ))}
            {report.rows.length === 0 && (
              <tr>
                <td colSpan={5}>
                  <div className="empty-state">אין נתונים לתקופה זו</div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
