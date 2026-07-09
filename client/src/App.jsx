import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import AuthGate from './components/AuthGate.jsx';
import Nav from './components/Nav.jsx';
import { useAuth } from './authContext';
import { TABS } from './constants';
import DashboardPage from './pages/DashboardPage.jsx';
import IncomePage from './pages/IncomePage.jsx';
import ExpensesPage from './pages/ExpensesPage.jsx';
import CategoriesPage from './pages/CategoriesPage.jsx';
import WeeklyReportPage from './pages/WeeklyReportPage.jsx';
import ChecklistPage from './pages/ChecklistPage.jsx';
import UsersPage from './pages/UsersPage.jsx';

const pageFor = {
  dashboard: <DashboardPage />,
  income: <IncomePage />,
  expenses: <ExpensesPage />,
  categories: <CategoriesPage />,
  weekly: <WeeklyReportPage />,
  checklist: <ChecklistPage />,
};

function AppRoutes() {
  const { isAdmin, tabs } = useAuth();
  const can = (key) => isAdmin || tabs.includes(key);
  const allowed = TABS.filter((t) => can(t.key));
  const home = allowed[0]?.to || '/income';

  return (
    <Routes>
      {TABS.map((t) => (
        <Route
          key={t.key}
          path={t.to}
          element={can(t.key) ? pageFor[t.key] : <Navigate to={home} replace />}
        />
      ))}
      <Route path="/users" element={isAdmin ? <UsersPage /> : <Navigate to={home} replace />} />
      <Route path="*" element={<Navigate to={home} replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthGate>
      <HashRouter>
        <div className="app-shell">
          <Nav />
          <main className="app-main">
            <AppRoutes />
          </main>
        </div>
      </HashRouter>
    </AuthGate>
  );
}
