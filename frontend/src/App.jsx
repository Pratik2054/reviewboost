import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ToastProvider }   from './components/Toast/Toast';
import ReviewPage          from './pages/ReviewPage/ReviewPage';
import ReviewWallPage      from './pages/ReviewWallPage/ReviewWallPage';
import LoginPage           from './pages/LoginPage/LoginPage';
import AdminDashboard      from './pages/AdminDashboard/AdminDashboard';
import ShopOwnerDashboard  from './pages/ShopOwnerDashboard/ShopOwnerDashboard';
import LandingPage         from './pages/LandingPage/LandingPage';

// Simple auth guard
const PrivateRoute = ({ children, role }) => {
  const token = localStorage.getItem('token');
  const user  = JSON.parse(localStorage.getItem('user') || '{}');
  if (!token) return <Navigate to="/login" replace />;
  if (role && user.role !== role) return <Navigate to="/login" replace />;
  return children;
};

export default function App() {
  return (
    <ToastProvider>
    <BrowserRouter>
      <Routes>
        {/* Public: review page accessed by scanning QR */}
        <Route path="/review/:token" element={<ReviewPage />} />

        {/* Public: review wall */}
        <Route path="/wall/:token" element={<ReviewWallPage />} />

        {/* Auth */}
        <Route path="/login" element={<LoginPage />} />

        {/* Admin dashboard */}
        <Route
          path="/admin"
          element={
            <PrivateRoute role="admin">
              <AdminDashboard />
            </PrivateRoute>
          }
        />

        {/* Shop owner dashboard */}
        <Route
          path="/dashboard"
          element={
            <PrivateRoute role="owner">
              <ShopOwnerDashboard />
            </PrivateRoute>
          }
        />

        {/* Landing page */}
        <Route path="/" element={<LandingPage />} />

        {/* Default */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
    </ToastProvider>
  );
}
