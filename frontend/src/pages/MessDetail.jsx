import { ArrowLeft, ArrowRight, Clock3, Minus, Plus, ShoppingBag, UtensilsCrossed } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { Link, useNavigate, useParams } from "react-router-dom";
import { customerApi, publicApi } from "../api/user";
import { getErrorMessage } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { formatCurrency, imageFallback, initials } from "../utils/helpers";

const mealTypes = ["lunch", "dinner"];

function MenuCard({ entry, quantity, onChange }) {
  const item = entry.menu_item || entry;
  return (
    <article className="food-card">
      <div className="food-card-photo">
        <img src={item.image_url || `https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=650&q=80&sig=${item.ID || item.id || 1}`} alt={item.name} onError={imageFallback} />
        {item.category && item.category !== "both" && <span className="food-tag">{item.category}</span>}
      </div>
      <div className="food-card-body">
        <div><h3>{item.name}</h3><p>{item.description || "Freshly prepared, with the warmth of home."}</p></div>
        <div className="food-card-footer">
          <strong>{formatCurrency(item.price)}</strong>
          {quantity ? (
            <div className="quantity-control">
              <button aria-label={`Remove one ${item.name}`} onClick={() => onChange(item, -1)}><Minus size={14} /></button>
              <span>{quantity}</span>
              <button aria-label={`Add one ${item.name}`} onClick={() => onChange(item, 1)}><Plus size={14} /></button>
            </div>
          ) : <button className="add-button" onClick={() => onChange(item, 1)} aria-label={`Add ${item.name}`}><Plus size={17} /></button>}
        </div>
      </div>
    </article>
  );
}

export default function MessDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { role, isAuthenticated } = useAuth();
  const [mess, setMess] = useState(null);
  const [menus, setMenus] = useState({ lunch: [], dinner: [] });
  const [mealType, setMealType] = useState("lunch");
  const [carts, setCarts] = useState({ lunch: {}, dinner: {} });
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(true);
  const [ordering, setOrdering] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const quantities = carts[mealType];

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError("");
    Promise.all([
      publicApi.mess(id),
      Promise.all(mealTypes.map((meal) => publicApi.menu(id, meal).then(({ data }) => [meal, Array.isArray(data) ? data : []]))),
    ]).then(([messResponse, menuResponses]) => {
      if (!active) return;
      setMess(messResponse.data);
      setMenus(Object.fromEntries(menuResponses));
    }).catch((error) => {
      if (active) {
        setLoadError(getErrorMessage(error));
        toast.error(getErrorMessage(error));
      }
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [id, reloadKey]);

  const items = menus[mealType] || [];
  const totalItems = Object.values(quantities).reduce((sum, quantity) => sum + quantity, 0);
  const total = useMemo(() => Object.entries(quantities).reduce((sum, [itemId, quantity]) => {
    const entry = menus[mealType].find((menu) => String(menu.menu_item?.ID ?? menu.menu_item?.id ?? menu.ID ?? menu.id) === itemId);
    const item = entry?.menu_item || entry;
    return sum + (Number(item?.price) || 0) * quantity;
  }, 0), [mealType, menus, quantities]);

  function changeQuantity(item, delta) {
    const itemId = String(item.ID ?? item.id);
    setCarts((current) => {
      const next = Math.max(0, (current[mealType][itemId] || 0) + delta);
      const updatedCart = { ...current[mealType] };
      if (next) updatedCart[itemId] = next;
      else delete updatedCart[itemId];
      return { ...current, [mealType]: updatedCart };
    });
  }

  async function placeOrder() {
    if (!isAuthenticated || role !== "user") {
      navigate("/auth?role=user", { state: { from: { pathname: `/mess/${id}` } } });
      toast("Sign in as a customer to place this order.");
      return;
    }
    if (!mess?.is_open) {
      toast.error("This kitchen is closed for orders right now.");
      return;
    }
    setOrdering(true);
    try {
      const { data } = await customerApi.placeOrder({
        admin_id: Number(id),
        meal_type: mealType,
        notes: notes.trim(),
        items: Object.entries(quantities).map(([menu_item_id, quantity]) => ({ menu_item_id: Number(menu_item_id), quantity })),
      });
      toast.success("Order placed — the kitchen has your request!");
      navigate(`/orders/${data.ID ?? data.id}`);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setOrdering(false);
    }
  }

  if (loading) return <main className="page-wrap detail-loading"><div className="skeleton skeleton-cover" /><div className="skeleton skeleton-line" /><div className="skeleton skeleton-line short" /></main>;
  if (loadError) return <main className="page-wrap"><div className="empty-state detail-error"><div className="empty-illustration"><UtensilsCrossed size={27} /></div><h2>We couldn’t load this kitchen.</h2><p>{loadError}</p><button className="button button-outline" onClick={() => setReloadKey((key) => key + 1)}>Try again</button></div></main>;
  if (!mess) return <main className="page-wrap"><div className="empty-state"><h2>We couldn’t find this kitchen.</h2><Link to="/" className="button button-primary">Back to kitchens</Link></div></main>;

  return (
    <main className="detail-page">
      <div className="detail-cover">
        <img src={mess.logo_url || "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=1800&q=85"} alt="" onError={imageFallback} />
        <div className="detail-cover-shade" />
        <div className="detail-cover-inner">
          <Link className="back-link back-link-light" to="/"><ArrowLeft size={17} /> All kitchens</Link>
          <div className="detail-title">
            <div><span className="eyebrow eyebrow-light">YOUR NEIGHBORHOOD KITCHEN</span><h1>{mess.mess_name || "Home-style kitchen"}</h1><p>Cooked fresh, served with a little love.</p></div>
            <span className={`kitchen-pill ${mess.is_open ? "kitchen-open" : "kitchen-closed"}`}><i />{mess.is_open ? "Open for orders" : "Currently closed"}</span>
          </div>
        </div>
      </div>
      <div className="page-wrap detail-content">
        <div className="detail-facts"><span><UtensilsCrossed size={17} /> Home-style meals</span><span><Clock3 size={17} /> Lunch & dinner, made today</span><span><span className="mess-avatar small">{initials(mess.mess_name)}</span> Made by your local kitchen</span></div>
        <div className="menu-heading"><div><span className="eyebrow"><span className="eyebrow-dot" /> TODAY’S MENU</span><h2>Something good is <em>cooking.</em></h2></div><div className="meal-switch" role="tablist" aria-label="Meal time">{mealTypes.map((meal) => <button key={meal} className={mealType === meal ? "active" : ""} role="tab" aria-selected={mealType === meal} onClick={() => setMealType(meal)}>{meal}</button>)}</div></div>
        {items.length ? <div className="food-grid">{items.map((entry) => {
          const item = entry.menu_item || entry;
          const key = String(item.ID ?? item.id);
          return <MenuCard key={entry.ID ?? key} entry={entry} quantity={quantities[key] || 0} onChange={changeQuantity} />;
        })}</div> : <div className="empty-state menu-empty"><div className="empty-illustration"><UtensilsCrossed size={27} /></div><h3>No {mealType} menu is posted yet</h3><p>This kitchen hasn’t added today’s {mealType} specials. Check back a little later.</p></div>}
      </div>
      {totalItems > 0 && (
        <aside className="order-dock">
          <div className="dock-summary"><span className="dock-icon"><ShoppingBag size={18} /></span><span><b>{totalItems} {totalItems === 1 ? "item" : "items"}</b><small>{mealType} from {mess.mess_name}</small></span></div>
          <label className="dock-notes"><span className="sr-only">Order note</span><input value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Add a note (optional)" maxLength={240} /></label>
          <div className="dock-total"><small>Total</small><strong>{formatCurrency(total)}</strong></div>
          <button className="button button-primary" disabled={ordering || !mess.is_open} onClick={placeOrder}>{ordering ? "Placing order…" : mess.is_open ? "Place order" : "Kitchen closed"} <ArrowRight size={16} /></button>
        </aside>
      )}
    </main>
  );
}