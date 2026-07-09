import { NavLink } from 'react-router-dom';
import { useState } from 'react';
import { supabase } from '../supabase';
import { useAuth } from '../authContext';
import { TABS } from '../constants';

export default function Nav() {
  const [open, setOpen] = useState(false);
  const { email, isAdmin, tabs } = useAuth();

  const allowed = isAdmin ? TABS : TABS.filter((t) => tabs.includes(t.key));
  const links = isAdmin ? [...allowed, { to: '/users', label: 'משתמשים' }] : allowed;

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
