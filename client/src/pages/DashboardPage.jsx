import { useEffect, useState } from 'react';
import { api } from '../api';
import PeopleSection from '../components/PeopleSection.jsx';

export default function DashboardPage() {
  const [weekly, setWeekly] = useState(null);
  const [checklist, setChecklist] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.getWeeklyReport({}).then(setWeekly).catch((e) => setError(e.message));
    api.getChecklist({}).then(setChecklist).catch((e) => setError(e.message));
  }, []);

  const missingCount = checklist?.rows.filter((r) => !r.hasContributor).length ?? null;

  return (
    <div>
      <div className="dashboard-hero">
        <h1>קהילות אמרי ברוך</h1>
        <p className="page-subtitle">מצב כספי שבועי</p>
        {weekly?.meta.mode === 'week' && (
          <div className="hebrew-date-box">
            {weekly.meta.hebrewDate} &nbsp;·&nbsp; פרשת השבוע: {weekly.meta.parasha || '—'}
          </div>
        )}
      </div>

      {error && <div className="error-banner">{error}</div>}

      <div className="stat-grid">
        <div className="stat-card">
          <span className="stat-value">{weekly ? weekly.totals.income : '—'}</span>
          <span className="stat-label">הכנסות השבוע</span>
        </div>
        <div className="stat-card">
          <span className="stat-value">{weekly ? weekly.totals.expense : '—'}</span>
          <span className="stat-label">הוצאות השבוע</span>
        </div>
        <div className={`stat-card ${weekly ? (weekly.totals.net >= 0 ? 'positive' : 'negative') : ''}`}>
          <span className="stat-value">{weekly ? weekly.totals.net : '—'}</span>
          <span className="stat-label">רווח / הפסד נטו</span>
        </div>
        <div className={`stat-card ${missingCount === 0 ? 'positive' : missingCount > 0 ? 'negative' : ''}`}>
          <span className="stat-value">{missingCount ?? '—'}</span>
          <span className="stat-label">קטגוריות ללא תורם השבוע</span>
        </div>
      </div>

      <PeopleSection />
    </div>
  );
}
