import { HashRouter, Routes, Route } from 'react-router-dom';
import AuthGate from './components/AuthGate.jsx';
import Nav from './components/Nav.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import IncomePage from './pages/IncomePage.jsx';
import ExpensesPage from './pages/ExpensesPage.jsx';
import CategoriesPage from './pages/CategoriesPage.jsx';
import WeeklyReportPage from './pages/WeeklyReportPage.jsx';
import ChecklistPage from './pages/ChecklistPage.jsx';
import UsersPage from './pages/UsersPage.jsx';

export default function App() {
  return (
    <AuthGate>
      <HashRouter>
        <div className="app-shell">
          <Nav />
          <main className="app-main">
            <Routes>
              <Route path="/" element={<DashboardPage />} />
              <Route path="/income" element={<IncomePage />} />
              <Route path="/expenses" element={<ExpensesPage />} />
              <Route path="/categories" element={<CategoriesPage />} />
              <Route path="/reports/weekly" element={<WeeklyReportPage />} />
              <Route path="/reports/checklist" element={<ChecklistPage />} />
              <Route path="/users" element={<UsersPage />} />
            </Routes>
          </main>
        </div>
      </HashRouter>
    </AuthGate>
  );
}
