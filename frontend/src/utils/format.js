export function formatDateTime(iso) {
  return new Date(iso).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export function formatEventDate(iso) {
  const parts = new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    weekday: "short",
    day: "2-digit",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).formatToParts(new Date(iso));
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${values.weekday}, ${values.day} ${values.month} · ${values.hour}:${values.minute} ${values.dayPeriod.toUpperCase()}`;
}

export function formatPrice(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value));
}

const categoryLabels = {
  concert: "Music",
  comedy: "Comedy",
  theatre: "Theatre",
  sports: "Sports",
  workshop: "Workshops",
  festival: "Festivals",
  conference: "Conference",
  other: "Other",
};

export function formatCategory(category) {
  return categoryLabels[category] ?? category;
}

export function getApiErrorMessage(error, fallback) {
  const detail = error?.response?.data?.detail;
  if (typeof detail === "string" && detail.trim()) return detail;
  if (Array.isArray(detail) && typeof detail[0]?.msg === "string") {
    return detail[0].msg;
  }

  const firstError = error?.response?.data?.errors?.[0];
  if (typeof firstError?.message === "string" && firstError.message.trim()) {
    return firstError.message;
  }
  return fallback;
}
