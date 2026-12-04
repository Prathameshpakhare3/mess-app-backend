import { ArrowDown, ArrowRight, ArrowUpRight, ChefHat, CircleCheck, Search, ShieldCheck, Sparkles, UtensilsCrossed } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { getErrorMessage } from "../api/client";
import { publicApi } from "../api/user";
import { imageFallback, initials } from "../utils/helpers";

const foodImage = "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=1100&q=85";

function MessCard({ mess }) {
  return (
    <Link to={`/mess/${mess.ID}`} className="mess-card">
      <div className="mess-card-image">
        <img src={mess.logo_url || foodImage} alt={mess.mess_name} onError={imageFallback} />
        <span className={`kitchen-pill ${mess.is_open ? "kitchen-open" : "kitchen-closed"}`}><i />{mess.is_open ? "Open today" : "Closed right now"}</span>
      </div>
      <div className="mess-card-content">
        <div className="mess-avatar">{initials(mess.mess_name || mess.name)}</div>
        <div className="mess-card-title">
          <div><h3>{mess.mess_name || "Neighborhood kitchen"}</h3><p>Home-style meals, made fresh</p></div>
          <span className="card-arrow"><ArrowUpRight size={17} /></span>
        </div>
        <div className="mess-card-meta"><span><ChefHat size={14} /> Local kitchen</span><span className="meta-separator" /><span>Lunch · Dinner</span></div>
      </div>
    </Link>
  );
}

export default function Landing() {
  const [messes, setMesses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");

  async function loadMesses() {
    setLoading(true);
    setError("");
    try {
      const { data } = await publicApi.messes();
      setMesses(Array.isArray(data) ? data : []);
    } catch (error) {
      setError(getErrorMessage(error));
      toast.error(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadMesses(); }, []);

  const visibleMesses = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return messes.filter((mess) => `${mess.mess_name || ""} ${mess.name || ""}`.toLowerCase().includes(normalized));
  }, [messes, query]);

  return (
    <main>
      <section className="hero-section">
        <div className="hero-grain" />
        <div className="hero-content">
          <div className="hero-copy">
            <span className="eyebrow eyebrow-light"><Sparkles size={14} /> A little closer to home</span>
            <h1>Real food.<br /><em>Real people.</em><br />Right around you.</h1>
            <p>Meet the neighborhood kitchens making every lunch and dinner feel like someone saved you a seat.</p>
            <a className="button button-cream" href="#kitchens">Find your kitchen <ArrowDown size={16} /></a>
            <div className="hero-proof"><span className="proof-star" aria-hidden="true">✦</span><span>Made with care, served nearby</span><CircleCheck size={15} /></div>
          </div>
          <div className="hero-visual">
            <div className="hero-photo-wrap"><img src={foodImage} alt="Colorful home-style Indian meal" onError={imageFallback} /></div>
            <div className="hero-sticker"><span>MADE FRESH</span><strong>every day</strong><span>with love <span aria-hidden="true">♥</span></span></div>
            <div className="hero-note"><span className="note-icon"><UtensilsCrossed size={17} /></span><span><b>Lunch plans?</b><small>Your local kitchen has you.</small></span></div>
          </div>
          <span className="hero-sunburst" aria-hidden="true">✳</span>
        </div>
      </section>

      <section className="trust-strip" aria-label="MessMate benefits">
        <div><span className="trust-icon"><ChefHat size={17} /></span>Local kitchens, not chains</div>
        <div><span className="trust-icon"><ShieldCheck size={17} /></span>Made fresh every day</div>
        <div><span className="trust-icon"><HeartIcon /></span>A little taste of home</div>
      </section>

      <section className="discover-section section-wrap" id="kitchens">
        <div className="section-heading">
          <div><span className="eyebrow"><span className="eyebrow-dot" /> YOUR NEIGHBORHOOD</span><h2>Find your kind of <em>kitchen.</em></h2><p>Good food is closer than you think.</p></div>
          <label className="search-field"><Search size={17} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search kitchens" aria-label="Search kitchens" /></label>
        </div>
        {loading ? (
          <div className="mess-grid">{[1, 2, 3].map((item) => <div className="mess-skeleton" key={item}><div /><span /><span /></div>)}</div>
        ) : error ? (
          <div className="empty-state"><div className="empty-illustration"><ChefHat size={28} /></div><h3>We couldn’t reach the neighborhood kitchens</h3><p>{error}</p><button className="button button-outline" onClick={loadMesses}>Try again</button></div>
        ) : visibleMesses.length ? (
          <div className="mess-grid">{visibleMesses.map((mess) => <MessCard key={mess.ID} mess={mess} />)}</div>
        ) : (
          <div className="empty-state">
            <div className="empty-illustration"><ChefHat size={30} /></div>
            <h3>{messes.length ? "No kitchens match that search" : "Your neighborhood is just getting started"}</h3>
            <p>{messes.length ? "Try another name, or clear your search." : "There aren’t any kitchens listed yet. Check back soon or share MessMate with a local cook."}</p>
            {query && <button className="button button-outline" onClick={() => setQuery("")}>Clear search</button>}
          </div>
        )}
        {!loading && visibleMesses.length > 0 && <p className="listing-count">Showing {visibleMesses.length} {visibleMesses.length === 1 ? "kitchen" : "kitchens"} near you</p>}
      </section>

      <section className="join-banner">
        <div><span className="eyebrow eyebrow-light">FOR THE HEART OF EVERY HOME</span><h2>Cook for your community.</h2><p>Bring your kitchen online and let your neighbors discover your food.</p></div>
        <Link className="button button-cream" to="/auth?role=admin&mode=register">Become a kitchen partner <ArrowRight size={16} /></Link>
        <span className="join-doodle" aria-hidden="true">✳</span>
      </section>
      <footer className="site-footer"><Link className="brand" to="/"><span className="brand-mark"><ChefHat size={18} /></span><span>messmate<span className="brand-dot">.</span></span></Link><span>Good food, closer to home.</span><span>Made with care <span className="footer-heart">♥</span></span></footer>
    </main>
  );
}

function HeartIcon() {
  return <span className="heart-icon" aria-hidden="true">♥</span>;
}