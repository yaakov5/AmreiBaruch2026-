import { NavLink } from 'react-router-dom';
import { useState } from 'react';

const links = [
  { to: '/', label: 'ראשי', end: true },
  { to: '/income', label: 'הכנסות' },
  { to: '/expenses', label: 'הוצאות' },
  { to: '/categories', label: 'קטגוריות' },
  { to: '/reports/weekly', label: 'דוח שבועי' },
  { to: '/reports/checklist', label: "צ'קליסט שבועי" },
];

export default function Nav() {
  const [open, setOpen] = useState(false);

  return (
    <header className="app-nav">
      <div className="app-nav-top">
        <span className="app-title">
          <span className="org-name">קהילות אמרי ברוך</span>
          <span className="org-sub">ניהול הכנסות והוצאות</span>
        </span>
        <button className="nav-toggle" onClick={() => setOpen((o) => !o)} aria-label="תפריט">
          ☰
        </button>
      </div>
      <nav className={`nav-links ${open ? 'open' : ''}`}>
        {links.map((l) => (
          <NavLink
            key={l.to}
            to={l.to}
            end={l.end}
            className={({ isActive }) => (isActive ? 'active' : '')}
            onClick={() => setOpen(false)}
          >
            {l.label}
          </NavLink>
        ))}
      </nav>
    </header>
  );
}
