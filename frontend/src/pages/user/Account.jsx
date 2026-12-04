import { ArrowRight, MapPin, Phone, UserRound } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { initials } from "../../utils/helpers";

export default function Account() {
  const { profile } = useAuth();
  return (
    <main className="page-wrap account-page">
      <div className="user-page-heading"><div><span className="eyebrow"><span className="eyebrow-dot" /> YOUR CORNER OF MESSMATE</span><h1>A little place <em>for you.</em></h1><p>Your account details and the meals you’ve shared with us.</p></div></div>
      <section className="account-card">
        <div className="account-card-cover"><span className="profile-cover-pattern" /></div>
        <div className="account-card-body"><span className="avatar account-avatar">{initials(profile?.name)}</span><div className="account-card-heading"><div><h2>{profile?.name || "MessMate customer"}</h2><span>Customer account</span></div><Link className="button button-outline button-small" to="/orders">Your orders <ArrowRight size={15} /></Link></div>
          <div className="account-details">
            <div><span className="account-detail-icon"><UserRound size={17} /></span><span><small>NAME</small><b>{profile?.name || "—"}</b></span></div>
            <div><span className="account-detail-icon"><Phone size={17} /></span><span><small>PHONE</small><b>{profile?.phone || "—"}</b></span></div>
            <div><span className="account-detail-icon"><MapPin size={17} /></span><span><small>DELIVERY ADDRESS</small><b>{profile?.address || "—"}</b></span></div>
          </div>
          <p className="form-note account-note">Profile editing isn’t available in the current customer API. Your details are shown as provided when you registered.</p>
        </div>
      </section>
      <div className="account-bottom-link"><span>Hungry for something familiar?</span><Link to="/">Find a neighborhood kitchen <ArrowRight size={15} /></Link></div>
    </main>
  );
}
