import { NavLink } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { supabase } from '../supabase';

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
  const [email, setEmail] = useState('');

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setEmail(data?.user?.email || ''));
  }, []);

  return (
    <header className="app-nav">
      <div className="app-nav-top">
        <span className="app-title">
          <span className="org-name">קהילות אמרי ברוך</span>
          <span className="org-sub">ניהול הכנסות והוצאות</span>
        </span>
        <div className="nav-user">
          <span className="nav-user-email">{email}</span>
          <button className="nav-signout" onClick={() => supabase.auth.signOut()}>
            התנתקות
          </button>
          <button className="nav-toggle" onClick={() => setOpen((o) => !o)} aria-label="תפריט">
            ☰
          </button>
        </div>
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
