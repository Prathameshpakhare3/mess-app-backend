import { ArrowDownUp, ChevronDown, Eye, RefreshCw, Search, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { adminApi } from "../../api/user";
import { getErrorMessage } from "../../api/client";
import OrderStatusBadge from "../../components/OrderStatusBadge";
import { formatCurrency, formatDate, imageFallback } from "../../utils/helpers";

const nextStatuses = {
  placed: ["confirmed", "cancelled"],
  confirmed: ["out_for_delivery", "cancelled"],
  out_for_delivery: ["delivered"],
  delivered: [],
  cancelled: [],
};
const statusNames = { confirmed: "Accept order", cancelled: "Cancel order", out_for_delivery: "Mark on the way", delivered: "Mark delivered" };

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [updating, setUpdating] = useState(null);

  async function loadOrders() {
    setLoading(true);
    setLoadError("");
    try {
      const { data } = await adminApi.orders();
      setOrders(Array.isArray(data) ? data : []);
    } catch (error) {
      setLoadError(getErrorMessage(error));
      toast.error(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadOrders(); }, []);

  const visible = useMemo(() => orders.filter((order) => {
    const matchesStatus = filter === "all" || order.status === filter;
    const matchesQuery = `${order.ID} ${order.user?.name || ""} ${order.meal_type || ""}`.toLowerCase().includes(query.trim().toLowerCase());
    return matchesStatus && matchesQuery;
  }), [orders, filter, query]);

  async function openDetails(id) {
    setDetailLoading(true);
    try {
      const { data } = await adminApi.order(id);
      setSelected(data);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setDetailLoading(false);
    }
  }

  async function updateStatus(order, status) {
    setUpdating(order.ID);
    try {
      const { data } = await adminApi.updateOrderStatus(order.ID, status);
      const updated = data.order || { ...order, status };
      setOrders((current) => current.map((item) => item.ID === order.ID ? updated : item));
      if (selected?.ID === order.ID) setSelected(updated);
      toast.success(`Order #${order.ID}: ${statusNames[status]?.toLowerCase() || "status updated"}.`);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setUpdating(null);
    }
  }

  return (
    <div className="admin-page">
      <div className="admin-page-heading"><div><span className="eyebrow"><span className="eyebrow-dot" /> THE PASS</span><h1>Orders from your neighbors.</h1><p>Review incoming orders and keep everyone in the loop.</p></div><button className="button button-outline" onClick={loadOrders} disabled={loading}><RefreshCw size={16} className={loading ? "spin" : ""} /> Refresh</button></div>
      <div className="orders-toolbar">
        <div className="order-filters">
          {["all", "placed", "confirmed", "out_for_delivery", "delivered", "cancelled"].map((status) => <button key={status} className={filter === status ? "active" : ""} onClick={() => setFilter(status)}>{status === "all" ? "All orders" : status === "placed" ? "New" : status === "out_for_delivery" ? "On the way" : status[0].toUpperCase() + status.slice(1)}</button>)}
        </div>
        <label className="search-field orders-search"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Order or customer" aria-label="Search orders" /></label>
      </div>
      <section className="panel orders-panel">
        <div className="orders-table-wrap"><table className="orders-table"><thead><tr><th>ORDER</th><th>CUSTOMER</th><th>MEAL</th><th>PLACED</th><th>TOTAL</th><th>STATUS</th><th aria-label="Actions" /></tr></thead><tbody>
          {loading ? <tr><td colSpan="7"><div className="table-loading"><span className="spinner" /> Loading orders…</div></td></tr> : visible.map((order) => <tr key={order.ID}>
            <td><b className="order-id">#{order.ID}</b><small>{order.items?.length || 0} items</small></td>
            <td><span className="customer-cell"><span className="order-avatar">{(order.user?.name || "G")[0]}</span><span><b>{order.user?.name || "Customer"}</b><small>{order.user?.phone || "—"}</small></span></span></td>
            <td className="capitalize">{order.meal_type || "—"}</td><td>{formatDate(order.CreatedAt)}</td><td><b>{formatCurrency(order.total_amount)}</b></td><td><OrderStatusBadge status={order.status} /></td>
            <td><div className="table-actions"><button className="icon-button" aria-label={`View order ${order.ID}`} onClick={() => openDetails(order.ID)}><Eye size={17} /></button>{nextStatuses[order.status]?.length > 0 && <label className="status-action"><span className="sr-only">Update status for order {order.ID}</span><select disabled={updating === order.ID} value="" onChange={(event) => event.target.value && updateStatus(order, event.target.value)}><option value="">Update</option>{nextStatuses[order.status].map((status) => <option key={status} value={status}>{statusNames[status]}</option>)}</select><ChevronDown size={13} /></label>}</div></td>
          </tr>)}
          {!loading && visible.length === 0 && <tr><td colSpan="7"><div className="table-empty"><span className="empty-illustration"><ArrowDownUp size={23} /></span><b>{loadError ? "Orders couldn’t be loaded" : orders.length ? "No orders in this view" : "No orders yet"}</b><span>{loadError || (orders.length ? "Try a different filter or search." : "Your first customer order will appear here.")}</span>{loadError && <button className="button button-outline button-small" onClick={loadOrders}>Try again</button>}</div></td></tr>}
        </tbody></table></div>
      </section>
      {selected && <OrderDetails order={selected} onClose={() => setSelected(null)} onUpdate={updateStatus} updating={updating === selected.ID} />}
      {detailLoading && <div className="modal-loading"><span className="spinner" /> Loading order details…</div>}
    </div>
  );
}

function OrderDetails({ order, onClose, onUpdate, updating }) {
  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="order-modal" role="dialog" aria-modal="true" aria-labelledby="order-modal-title">
        <div className="modal-heading"><div><span className="eyebrow">ORDER #{order.ID}</span><h2 id="order-modal-title">A little something for {order.user?.name || "your customer"}.</h2></div><button className="icon-button" aria-label="Close order details" onClick={onClose}><X size={20} /></button></div>
        <div className="order-modal-meta"><OrderStatusBadge status={order.status} /><span>{formatDate(order.CreatedAt)}</span><span className="capitalize">{order.meal_type}</span></div>
        <div className="modal-customer"><b>{order.user?.name || "Customer"}</b><span>{order.user?.phone || "—"}</span><span>{order.user?.address || "Delivery address not included in this order response"}</span></div>
        <div className="modal-items">{(order.items || []).map((item) => <div className="modal-item" key={item.ID}><img src={item.menu_item?.image_url || "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=160&q=70"} alt="" onError={imageFallback} /><span><b>{item.menu_item?.name || "Menu item"}</b><small>{item.quantity} × {formatCurrency(item.price)}</small></span><strong>{formatCurrency(Number(item.price) * Number(item.quantity))}</strong></div>)}</div>
        {order.notes && <div className="order-note"><b>Customer note</b><p>{order.notes}</p></div>}
        <div className="modal-total"><span>Total</span><strong>{formatCurrency(order.total_amount)}</strong></div>
        {nextStatuses[order.status]?.length > 0 && <div className="modal-actions">{nextStatuses[order.status].map((status) => <button key={status} className={`button ${status === "cancelled" ? "button-danger" : "button-primary"}`} disabled={updating} onClick={() => onUpdate(order, status)}>{updating ? "Saving…" : statusNames[status]}</button>)}</div>}
      </section>
    </div>
  );
}