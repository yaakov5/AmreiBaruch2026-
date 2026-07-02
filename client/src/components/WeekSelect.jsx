import { useEffect, useState } from 'react';
import { api } from '../api';

// Dropdown to pick a Shabbat/week by its parasha, for back-dating entries.
// `value` is the selected Saturday date as YYYY-MM-DD; `onChange(dateStr)`.
export default function WeekSelect({ value, onChange, label = 'שבת / פרשה' }) {
  const [weeks, setWeeks] = useState([]);

  useEffect(() => {
    api.getHebcalWeeks(16).then(setWeeks).catch(() => setWeeks([]));
  }, []);

  const toISO = (d) => new Date(d).toISOString().slice(0, 10);

  const fmt = (w) => {
    const d = new Date(w.shabbatDate);
    const day = d.getDate();
    const month = d.getMonth() + 1;
    const parasha = (w.parasha || '').replace('פָּרָשַׁת ', 'פרשת ') || '—';
    return `${parasha} · ${day}.${month}`;
  };

  return (
    <div className="field">
      <label>{label}</label>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {/* If the current value isn't one of the recent weeks, keep it selectable. */}
        {value && !weeks.some((w) => toISO(w.shabbatDate) === value) && (
          <option value={value}>{value}</option>
        )}
        {weeks.map((w, i) => (
          <option key={w.shabbatDate} value={toISO(w.shabbatDate)}>
            {fmt(w)}{i === 0 ? ' (השבוע)' : ''}
          </option>
        ))}
      </select>
    </div>
  );
}
