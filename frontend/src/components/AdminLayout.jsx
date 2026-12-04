import { ClipboardList, LayoutDashboard, LogOut, Menu as MenuIcon, Settings, UtensilsCrossed, X } from "lucide-react";
import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { initials } from "../utils/helpers";

const links = [
  { to: "/admin", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/admin/menu", label: "Menu & specials", icon: UtensilsCrossed },
  { to: "/admin/orders", label: "Orders", icon: ClipboardList },
  { to: "/admin/profile", label: "Kitchen profile", icon: Settings },
];

export default function AdminLayout() {
  const { profile, signOut } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  function logout() {
    signOut();
    navigate("/");
  }

  return (
    <div className="admin-shell">
      <aside className={`admin-sidebar ${mobileOpen ? "sidebar-open" : ""}`}>
        <div className="admin-sidebar-top">
          <NavLink className="brand" to="/admin">
            <span className="brand-mark"><UtensilsCrossed size={19} /></span>
            <span>messmate<span className="brand-dot">.</span></span>
          </NavLink>
          <button className="icon-button sidebar-close" aria-label="Close navigation" onClick={() => setMobileOpen(false)}><X size={19} /></button>
        </div>
        <div className="kitchen-mini">
          <span className="avatar">{initials(profile?.mess_name || profile?.name)}</span>
          <span><strong>{profile?.mess_name || "Your kitchen"}</strong><small>Owner workspace</small></span>
        </div>
        <span className="sidebar-label">WORKSPACE</span>
        <nav className="admin-nav">
          {links.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} onClick={() => setMobileOpen(false)}>
              <Icon size={18} /><span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-help"><span className="help-dot" /><span><b>Your kitchen is live</b><small>Manage today’s experience</small></span></div>
          <button className="sidebar-logout" onClick={logout}><LogOut size={17} /> Sign out</button>
        </div>
      </aside>
      {mobileOpen && <button className="sidebar-backdrop" aria-label="Close navigation" onClick={() => setMobileOpen(false)} />}
      <main className="admin-main">
        <header className="admin-topbar">
          <button className="icon-button admin-menu-toggle" aria-label="Open navigation" onClick={() => setMobileOpen(true)}><MenuIcon size={20} /></button>
          <span className="topbar-eyebrow">MESSMATE / OWNER STUDIO</span>
          <div className="topbar-right">
            <span className={`open-indicator ${profile?.is_open ? "is-open" : "is-closed"}`}><i />{profile?.is_open ? "Accepting orders" : "Kitchen closed"}</span>
            <span className="avatar avatar-small">{initials(profile?.name || profile?.mess_name)}</span>
          </div>
        </header>
        <div className="admin-content"><Outlet /></div>
      </main>
    </div>
  );
}