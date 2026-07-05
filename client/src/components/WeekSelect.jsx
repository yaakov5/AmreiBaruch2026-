import { useEffect, useState } from 'react';
import { api } from '../api';

const toISO = (d) => new Date(d).toISOString().slice(0, 10);

// Dropdown to pick a Shabbat/week by its parasha, for back-dating entries.
// `value` is the selected Saturday date as YYYY-MM-DD; `onChange(dateStr)`.
export default function WeekSelect({ value, onChange, label = 'שבת / פרשה' }) {
  const [weeks, setWeeks] = useState([]);

  useEffect(() => {
    api
      .getHebcalWeeks(16)
      .then((w) => {
        setWeeks(w);
        // If the current value isn't one of the Shabbat dates (e.g. it was
        // initialised to "today"), snap it to the current week so the
        // dropdown shows a parasha rather than a raw date.
        if (w.length && !w.some((x) => toISO(x.shabbatDate) === value)) {
          onChange(toISO(w[0].shabbatDate));
        }
      })
      .catch(() => setWeeks([]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fmt = (w) => (w.parasha || '').replace('פָּרָשַׁת ', 'פרשת ') || '—';

  return (
    <div className="field">
      <label>{label}</label>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {weeks.length === 0 && <option value={value}>טוען…</option>}
        {weeks.map((w) => (
          <option key={w.shabbatDate} value={toISO(w.shabbatDate)}>
            {fmt(w)}
          </option>
        ))}
      </select>
    </div>
  );
}
