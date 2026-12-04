import { ArrowRight, BadgeIndianRupee, ClipboardList, Clock3, PackageCheck, RefreshCw, TrendingUp } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { Link } from "react-router-dom";
import { adminApi, publicApi } from "../../api/user";
import { getErrorMessage } from "../../api/client";
import OrderStatusBadge from "../../components/OrderStatusBadge";
import { useAuth } from "../../context/AuthContext";
import { formatCurrency, formatDate } from "../../utils/helpers";

export default function Dashboard() {
  const { profile } = useAuth();
  const [orders, setOrders] = useState([]);
  const [items, setItems] = useState([]);
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [ordersError, setOrdersError] = useState("");
  const [itemsError, setItemsError] = useState("");

  async function loadDashboard() {
    setLoading(true);
    setError("");
    const [orderResult, itemResult, healthResult] = await Promise.allSettled([
      adminApi.orders(),
      adminApi.menuItems(),
      publicApi.health(),
    ]);
    if (orderResult.status === "fulfilled") {
      setOrders(Array.isArray(orderResult.value.data) ? orderResult.value.data : []);
      setOrdersError("");
    } else {
      setOrdersError(getErrorMessage(orderResult.reason));
    }
    if (itemResult.status === "fulfilled") {
      setItems(Array.isArray(itemResult.value.data) ? itemResult.value.data : []);
      setItemsError("");
    } else {
      setItemsError(getErrorMessage(itemResult.reason));
    }
    if (healthResult.status === "fulfilled") setHealth(healthResult.value.data);
    else setHealth({ status: "degraded", checks: { database: "unavailable", redis: "unavailable" } });
    const failures = [orderResult, itemResult].filter((result) => result.status === "rejected");
    if (failures.length) {
      const message = getErrorMessage(failures[0].reason);
      setError(message);
      toast.error(message);
    }
    setLoading(false);
  }

  useEffect(() => { loadDashboard(); }, []);

  const awaiting = useMemo(() => orders.filter((order) => order.status === "placed").length, [orders]);
  const deliveredSales = useMemo(() => orders.filter((order) => order.status === "delivered").reduce((sum, order) => sum + Number(order.total_amount || 0), 0), [orders]);

  return (
    <div className="admin-page">
      <div className="admin-page-heading">
        <div><span className="eyebrow"><span className="eyebrow-dot" /> YOUR KITCHEN AT A GLANCE</span><h1>Good morning, {profile?.name?.split(" ")[0] || "chef"}.</h1><p>Here’s what’s happening at {profile?.mess_name || "your kitchen"} today.</p></div>
        <button className="button button-outline" onClick={loadDashboard} disabled={loading}><RefreshCw size={16} className={loading ? "spin" : ""} /> Refresh</button>
      </div>
      <div className={`service-banner ${health?.status === "ok" ? "service-good" : health ? "service-warning" : ""}`}>
        <span className="service-pulse" /><div><b>{health?.status === "ok" ? "All systems are ready" : health ? "Some services need attention" : "Checking service status…"}</b><small>{health ? `Database ${health.checks?.database || "unknown"} · Redis ${health.checks?.redis || "unknown"}` : "Connection status is being checked."}</small></div>
        <span className="service-label">{health?.status === "ok" ? "LIVE" : health ? "CHECK" : "…"}</span>
      </div>
      {error && <div className="inline-error"><span>{error}</span><button onClick={loadDashboard}>Try again</button></div>}
      <div className="stat-grid">
        <StatCard label="Total orders" value={loading || ordersError ? "—" : orders.length} note={ordersError ? "Could not load orders" : "All-time orders"} icon={ClipboardList} tone="peach" />
        <StatCard label="Awaiting action" value={loading || ordersError ? "—" : awaiting} note={ordersError ? "Could not load orders" : "New orders to review"} icon={Clock3} tone="yellow" />
        <StatCard label="Delivered sales" value={loading || ordersError ? "—" : formatCurrency(deliveredSales)} note={ordersError ? "Could not load orders" : "From completed orders"} icon={BadgeIndianRupee} tone="green" />
        <StatCard label="Menu favorites" value={loading || itemsError ? "—" : items.length} note={itemsError ? "Could not load catalogue" : "Items in your catalogue"} icon={PackageCheck} tone="lavender" />
      </div>

      <div className="dashboard-columns">
        <section className="panel recent-orders-panel">
          <div className="panel-heading"><div><span className="eyebrow">THE LATEST</span><h2>Recent orders</h2></div><Link className="text-link" to="/admin/orders">All orders <ArrowRight size={15} /></Link></div>
          {loading ? <div className="row-skeletons">{[1, 2, 3].map((n) => <div className="row-skeleton" key={n} />)}</div> : ordersError ? <div className="panel-empty"><span className="empty-illustration"><ClipboardList size={23} /></span><b>Orders couldn’t be loaded</b><span>{ordersError}</span><button className="button button-outline button-small" onClick={loadDashboard}>Try again</button></div> : orders.length ? (
            <div className="recent-order-list">{orders.slice(0, 5).map((order) => <Link className="recent-order" key={order.ID} to="/admin/orders">
              <span className="order-avatar">{(order.user?.name || "G")[0]}</span><span className="recent-order-main"><b>{order.user?.name || "Customer"} <small>#{order.ID}</small></b><small>{formatDate(order.CreatedAt)} · {order.items?.length || 0} items</small></span><span className="recent-order-right"><strong>{formatCurrency(order.total_amount)}</strong><OrderStatusBadge status={order.status} /></span>
            </Link>)}</div>
          ) : <div className="panel-empty"><span className="empty-illustration"><ClipboardList size={23} /></span><b>No orders yet</b><span>When customers order, they’ll show up here.</span></div>}
        </section>
        <section className="panel quick-panel">
          <div className="panel-heading"><div><span className="eyebrow">YOUR NEXT STEP</span><h2>Make today special</h2></div><span className="panel-icon"><TrendingUp size={18} /></span></div>
          <p>Keep your menu fresh and let neighbors know what’s cooking.</p>
          <div className="quick-actions">
            <Link to="/admin/menu"><span className="quick-action-icon peach"><PackageCheck size={18} /></span><span><b>Manage food & menu</b><small>Update dishes, prices and today’s menu</small></span><ArrowRight size={16} /></Link>
            <Link to="/admin/profile"><span className="quick-action-icon green"><TrendingUp size={18} /></span><span><b>Kitchen profile</b><small>Update your details and availability</small></span><ArrowRight size={16} /></Link>
          </div>
          <div className="tip-card"><span>✦</span><p><b>A little note:</b> Today’s menu is what customers see when they visit your kitchen.</p></div>
        </section>
      </div>
    </div>
  );
}

function StatCard({ label, value, note, icon: Icon, tone }) {
  return <article className="stat-card"><span className={`stat-icon ${tone}`}><Icon size={19} /></span><span className="stat-label">{label}</span><strong>{value}</strong><small>{note}</small></article>;
}