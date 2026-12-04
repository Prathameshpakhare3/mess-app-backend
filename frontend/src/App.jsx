import { Navigate, Outlet, Route, Routes, useLocation } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import AdminLayout from "./components/AdminLayout";
import Navbar from "./components/Navbar";
import { useAuth } from "./context/AuthContext";
import Landing from "./pages/Landing";
import MessDetail from "./pages/MessDetail";
import AuthCard from "./pages/auth/AuthCard";
import Dashboard from "./pages/admin/Dashboard";
import Orders from "./pages/admin/Orders";
import MenuManagement from "./pages/admin/MenuManagement";
import KitchenProfile from "./pages/admin/KitchenProfile";
import OrderHistory from "./pages/user/OrderHistory";
import OrderTracking from "./pages/user/OrderTracking";
import Account from "./pages/user/Account";

function PublicFrame() {
  return <><Navbar /><Outlet /></>;
}

function RequireRole({ role, children }) {
  const { isAuthenticated, role: currentRole } = useAuth();
  const location = useLocation();
  if (!isAuthenticated) return <Navigate to={`/auth?role=${role}`} replace state={{ from: location }} />;
  if (currentRole !== role) return <Navigate to={currentRole === "admin" ? "/admin" : "/"} replace />;
  return children;
}

function NotFound() {
  return (
    <main className="not-found-page">
      <span className="eyebrow">404 · LOST IN THE KITCHEN</span>
      <h1>This page isn’t on today’s menu.</h1>
      <p>Let’s get you back to the good stuff.</p>
      <a className="button button-primary" href="/">Back to discovery</a>
    </main>
  );
}

export default function App() {
  return (
    <>
      <Toaster position="top-center" toastOptions={{ duration: 3500 }} />
      <Routes>
        <Route element={<PublicFrame />}>
          <Route path="/" element={<Landing />} />
          <Route path="/mess/:id" element={<MessDetail />} />
          <Route path="/auth" element={<AuthCard />} />
          <Route path="/orders" element={<RequireRole role="user"><OrderHistory /></RequireRole>} />
          <Route path="/orders/:id" element={<RequireRole role="user"><OrderTracking /></RequireRole>} />
          <Route path="/account" element={<RequireRole role="user"><Account /></RequireRole>} />
        </Route>
        <Route path="/admin" element={<RequireRole role="admin"><AdminLayout /></RequireRole>}>
          <Route index element={<Dashboard />} />
          <Route path="menu" element={<MenuManagement />} />
          <Route path="orders" element={<Orders />} />
          <Route path="profile" element={<KitchenProfile />} />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Routes>
    </>
  );
}
