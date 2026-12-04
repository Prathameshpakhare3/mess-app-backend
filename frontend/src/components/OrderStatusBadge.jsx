const statusLabels = {
  placed: "New order",
  confirmed: "Confirmed",
  out_for_delivery: "On the way",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export default function OrderStatusBadge({ status }) {
  return <span className={`status-badge status-${status || "placed"}`}>{statusLabels[status] || status || "Unknown"}</span>;
}