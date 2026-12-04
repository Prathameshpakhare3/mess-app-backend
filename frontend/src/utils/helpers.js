const fallbackImage = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 420"><rect width="640" height="420" fill="#eef2e8"/><circle cx="320" cy="210" r="137" fill="#fffdf5"/><circle cx="320" cy="210" r="112" fill="#e8c68b"/><circle cx="320" cy="210" r="87" fill="#f3e8cb"/><path d="M259 218c17-41 57-55 94-30 20 13 29 36 29 57-34 25-92 24-123-2z" fill="#75966f"/><circle cx="284" cy="190" r="12" fill="#d87955"/><circle cx="345" cy="182" r="10" fill="#d9a64c"/><circle cx="327" cy="244" r="9" fill="#bd6848"/><path d="M67 326c123 37 376 37 506 0" fill="none" stroke="#d7dfd1" stroke-width="5" stroke-linecap="round"/></svg>',
)}`;

export function formatCurrency(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);
}

export function formatDate(value, options = { dateStyle: "medium", timeStyle: "short" }) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : new Intl.DateTimeFormat("en-IN", options).format(date);
}

export function initials(value = "") {
  return value.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase() || "M";
}

export function imageFallback(event) {
  event.currentTarget.onerror = null;
  event.currentTarget.src = fallbackImage;
}