import { ArrowRight, ChefHat, LogOut, Menu, X } from "lucide-react";
import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { initials } from "../utils/helpers";

export default function Navbar() {
  const { isAuthenticated, role, profile, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  function logout() {
    signOut();
    setOpen(false);
    navigate("/");
  }

  return (
    <header className="site-header">
      <div className="nav-shell">
        <Link className="brand" to="/" onClick={() => setOpen(false)}>
          <span className="brand-mark"><ChefHat size={20} strokeWidth={2.2} /></span>
          <span>messmate<span className="brand-dot">.</span></span>
        </Link>
        <button className="icon-button mobile-menu-toggle" aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen(!open)}>
          {open ? <X size={21} /> : <Menu size={21} />}
        </button>
        <nav className={`nav-links ${open ? "nav-links-open" : ""}`}>
          <NavLink to="/" end onClick={() => setOpen(false)}>Discover</NavLink>
          {isAuthenticated && role === "user" && <NavLink to="/orders" onClick={() => setOpen(false)}>My orders</NavLink>}
          {isAuthenticated && role === "admin" && <NavLink to="/admin" onClick={() => setOpen(false)}>My kitchen</NavLink>}
          {isAuthenticated ? (
            <div className="nav-account">
              <Link className="account-chip" to={role === "admin" ? "/admin/profile" : "/account"} onClick={() => setOpen(false)}>
                <span className="avatar avatar-small">{initials(profile?.name || profile?.mess_name)}</span>
                <span className="account-name">{profile?.name || profile?.mess_name || "Account"}</span>
              </Link>
              <button className="button button-quiet button-small" onClick={logout}><LogOut size={15} /> Sign out</button>
            </div>
          ) : (
            <Link className="button button-primary button-small" to="/auth" onClick={() => setOpen(false)}>
              Sign in <ArrowRight size={15} />
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}