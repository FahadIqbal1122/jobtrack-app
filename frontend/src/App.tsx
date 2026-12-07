import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router';
import { useAuth } from './lib/auth';
import Layout from './components/Layout';
import Spinner from './components/Spinner';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ApplicationsPage from './pages/ApplicationsPage';
import NewApplicationPage from './pages/NewApplicationPage';
import EditApplicationPage from './pages/EditApplicationPage';
import ApplicationDetailPage from './pages/ApplicationDetailPage';

/** Only for logged-in users; others go to /login (and come back afterwards). */
function RequireAuth() {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Spinner fullScreen />;
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;
  return <Outlet />;
}

/** Login/register pages: if already logged in, skip straight to the app. */
function GuestOnly() {
  const { user, loading } = useAuth();
  if (loading) return <Spinner fullScreen />;
  if (user) return <Navigate to="/applications" replace />;
  return <Outlet />;
}

export default function App() {
  return (
    <Routes>
      <Route element={<GuestOnly />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>

      <Route element={<RequireAuth />}>
        <Route element={<Layout />}>
          <Route path="/applications" element={<ApplicationsPage />} />
          <Route path="/applications/new" element={<NewApplicationPage />} />
          <Route path="/applications/:id" element={<ApplicationDetailPage />} />
          <Route path="/applications/:id/edit" element={<EditApplicationPage />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/applications" replace />} />
    </Routes>
  );
}
