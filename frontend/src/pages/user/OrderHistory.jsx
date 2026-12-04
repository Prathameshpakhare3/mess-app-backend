import { ArrowRight, Clock3, PackageOpen, RefreshCw, ShoppingBag } from "lucide-react";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Link } from "react-router-dom";
import { customerApi } from "../../api/user";
import { getErrorMessage } from "../../api/client";
import OrderStatusBadge from "../../components/OrderStatusBadge";
import { formatCurrency, formatDate, imageFallback } from "../../utils/helpers";

export default function OrderHistory() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  async function loadOrders() {
    setLoading(true);
    setLoadError("");
    try {
      const { data } = await customerApi.orders();
      setOrders(Array.isArray(data) ? data : []);
    } catch (error) {
      setLoadError(getErrorMessage(error));
      toast.error(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadOrders(); }, []);

  return (
    <main className="page-wrap user-orders-page">
      <div className="user-page-heading"><div><span className="eyebrow"><span className="eyebrow-dot" /> YOUR MESSMATE TABLE</span><h1>Meals worth <em>remembering.</em></h1><p>Your orders from the kitchens around you.</p></div><button className="button button-outline" onClick={loadOrders} disabled={loading}><RefreshCw size={16} className={loading ? "spin" : ""} /> Refresh</button></div>
      {loading ? <div className="history-skeletons">{[1, 2, 3].map((n) => <div className="history-skeleton" key={n} />)}</div> : loadError ? <div className="empty-state orders-empty"><span className="empty-illustration"><PackageOpen size={29} /></span><h2>Your orders couldn’t be loaded.</h2><p>{loadError}</p><button className="button button-outline" onClick={loadOrders}>Try again</button></div> : orders.length ? <div className="history-list">{orders.map((order) => <article className="history-card" key={order.ID}>
        <div className="history-card-top"><div className="history-date"><span className="history-icon"><ShoppingBag size={18} /></span><span><b>Order #{order.ID}</b><small>{formatDate(order.CreatedAt)}</small></span></div><OrderStatusBadge status={order.status} /></div>
        <div className="history-items">{(order.items || []).slice(0, 3).map((item) => <img key={item.ID} src={item.menu_item?.image_url || "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=160&q=65"} alt={item.menu_item?.name || "Order item"} title={`${item.quantity} × ${item.menu_item?.name || "Menu item"}`} onError={imageFallback} />)}<span className="history-item-count">{order.items?.length || 0} {(order.items?.length || 0) === 1 ? "dish" : "dishes"}</span><span className="capitalize history-meal">{order.meal_type}</span></div>
        <div className="history-card-bottom"><div><small>ORDER TOTAL</small><strong>{formatCurrency(order.total_amount)}</strong></div><Link className="button button-outline button-small" to={`/orders/${order.ID}`}>Track order <ArrowRight size={15} /></Link></div>
      </article>)}</div> : <div className="empty-state orders-empty"><span className="empty-illustration"><PackageOpen size={29} /></span><h2>Your next favorite meal is out there.</h2><p>You haven’t placed an order yet. Browse local kitchens and see what’s cooking today.</p><Link className="button button-primary" to="/">Explore kitchens <ArrowRight size={16} /></Link></div>}
      {!loading && orders.length > 0 && <p className="history-refresh-note"><Clock3 size={14} /> Order status updates appear here after your kitchen updates it.</p>}
    </main>
  );
}