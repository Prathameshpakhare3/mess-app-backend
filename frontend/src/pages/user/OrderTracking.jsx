import { ArrowLeft, Check, Clock3, MapPin, RefreshCw, Truck, XCircle } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Link, useParams } from "react-router-dom";
import { customerApi } from "../../api/user";
import { getErrorMessage } from "../../api/client";
import OrderStatusBadge from "../../components/OrderStatusBadge";
import { formatCurrency, formatDate, imageFallback } from "../../utils/helpers";

const steps = [
  { key: "placed", title: "Order placed", text: "Your kitchen has received your order.", icon: Check },
  { key: "confirmed", title: "Kitchen confirmed", text: "Your meal is being prepared with care.", icon: Check },
  { key: "out_for_delivery", title: "On the way", text: "Your order is on its way to you.", icon: Truck },
  { key: "delivered", title: "Delivered", text: "Enjoy your meal. Made with a little love.", icon: MapPin },
];

export default function OrderTracking() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const loadOrder = useCallback(async (quiet = false) => {
    if (!quiet) setLoading(true);
    if (!quiet) setLoadError("");
    try {
      const { data } = await customerApi.order(id);
      setOrder(data);
    } catch (error) {
      if (!quiet) {
        setLoadError(getErrorMessage(error));
        toast.error(getErrorMessage(error));
      }
    } finally {
      if (!quiet) setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadOrder();
    const timer = window.setInterval(() => loadOrder(true), 30000);
    return () => window.clearInterval(timer);
  }, [loadOrder]);

  if (loading) return <main className="page-wrap tracking-loading"><div className="skeleton skeleton-line" /><div className="skeleton tracking-card-skeleton" /></main>;
  if (!order) return <main className="page-wrap"><div className="empty-state"><h2>{loadError ? "We couldn’t load this order." : "We couldn’t find this order."}</h2><p>{loadError}</p>{loadError && <button className="button button-outline" onClick={() => loadOrder()}>Try again</button>}<Link className="button button-primary" to="/orders">Back to my orders</Link></div></main>;
  const isCancelled = order.status === "cancelled";
  const activeIndex = steps.findIndex((step) => step.key === order.status);

  return (
    <main className="page-wrap tracking-page">
      <Link to="/orders" className="back-link"><ArrowLeft size={16} /> My orders</Link>
      <div className="tracking-heading"><div><span className="eyebrow"><span className="eyebrow-dot" /> YOUR ORDER IS IN GOOD HANDS</span><h1>Something delicious is <em>on its way.</em></h1><p>Order #{order.ID} · placed {formatDate(order.CreatedAt)}</p></div><button className="button button-outline" onClick={() => loadOrder()} disabled={loading}><RefreshCw size={16} className={loading ? "spin" : ""} /> Refresh</button></div>
      <div className="tracking-layout">
        <section className={`panel tracking-progress ${isCancelled ? "tracking-cancelled" : ""}`}>
          <div className="tracking-progress-top"><div><span className="eyebrow">ORDER STATUS</span><h2>{isCancelled ? "This order was cancelled." : order.status === "delivered" ? "Enjoy every bite." : "Your kitchen is on it."}</h2></div><OrderStatusBadge status={order.status} /></div>
          {isCancelled ? <div className="cancelled-message"><XCircle size={23} /><span><b>Order cancelled</b><small>Contact the kitchen if you have questions about this order.</small></span></div> : <ol className="tracking-steps">{steps.map((step, index) => {
            const done = index <= activeIndex;
            const CurrentIcon = step.icon;
            return <li className={`${done ? "step-done" : ""} ${index === activeIndex ? "step-current" : ""}`} key={step.key}><span className="step-marker">{done ? <CurrentIcon size={16} /> : <span>{index + 1}</span>}</span><span className="step-copy"><b>{step.title}</b><small>{step.text}</small></span>{index < steps.length - 1 && <span className="step-connector" />}</li>;
          })}</ol>}
          <p className="tracking-note"><Clock3 size={15} /> Status refreshes automatically every 30 seconds.</p>
        </section>
        <aside className="panel tracking-summary">
          <div className="panel-heading"><div><span className="eyebrow">THE GOOD STUFF</span><h2>Your order</h2></div></div>
          <div className="tracking-meal capitalize">{order.meal_type} · #{order.ID}</div>
          <div className="tracking-item-list">{(order.items || []).map((item) => <div className="tracking-item" key={item.ID}><img src={item.menu_item?.image_url || "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=160&q=65"} alt="" onError={imageFallback} /><span><b>{item.menu_item?.name || "Menu item"}</b><small>{item.quantity} × {formatCurrency(item.price)}</small></span><strong>{formatCurrency(Number(item.price) * Number(item.quantity))}</strong></div>)}</div>
          {order.notes && <div className="tracking-customer-note"><small>YOUR NOTE</small><p>{order.notes}</p></div>}
          <div className="tracking-total"><span>Total paid at order</span><strong>{formatCurrency(order.total_amount)}</strong></div>
          <p className="tracking-disclaimer">Your kitchen manages preparation and delivery. Contact them directly for delivery questions.</p>
        </aside>
      </div>
    </main>
  );
}
