export const CAMP_TIMEZONE = "Asia/Kolkata";
const IST_OFFSET = "+05:30";

export function getDateStringInIST(value) {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return null;

  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: CAMP_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const y = parts.find((p) => p.type === "year")?.value;
  const m = parts.find((p) => p.type === "month")?.value;
  const d = parts.find((p) => p.type === "day")?.value;
  if (!y || !m || !d) return null;
  return `${y}-${m}-${d}`;
}

export function normalizeTimeString(timeStr, fallback = "00:00") {
  if (!timeStr || typeof timeStr !== "string") return fallback;
  const trimmed = timeStr.trim();
  const match24 = trimmed.match(/^([01]?\d|2[0-3]):([0-5]\d)(?::[0-5]\d)?$/);
  if (match24) return `${match24[1].padStart(2, "0")}:${match24[2]}`;

  const match12 = trimmed.match(/^(1[0-2]|0?\d):([0-5]\d)\s*(AM|PM)$/i);
  if (match12) {
    let hour = parseInt(match12[1], 10);
    const minute = match12[2];
    const period = match12[3].toUpperCase();
    if (period === "AM" && hour === 12) hour = 0;
    if (period === "PM" && hour !== 12) hour += 12;
    return `${String(hour).padStart(2, "0")}:${minute}`;
  }
  return fallback;
}

export function getCampWindow(camp) {
  const dateStr = getDateStringInIST(camp?.date) || camp?.campDateIST;
  if (!dateStr) return { dateStr: null, startDateTime: null, endDateTime: null };

  const startHHMM = normalizeTimeString(camp?.time?.start, "00:00");
  const endHHMM = normalizeTimeString(camp?.time?.end, "23:59");
  const startDateTime = new Date(`${dateStr}T${startHHMM}:00${IST_OFFSET}`);
  let endDateTime = new Date(`${dateStr}T${endHHMM}:59.999${IST_OFFSET}`);

  if (camp?.time?.end && normalizeTimeString(camp.time.end, null)) {
    endDateTime = new Date(`${dateStr}T${endHHMM}:00${IST_OFFSET}`);
  }

  return { dateStr, startDateTime, endDateTime };
}

export function computeCampStatus(camp, now = new Date()) {
  if (!camp) return "Completed";
  if ((camp.status || "").trim() === "Cancelled") return "Cancelled";

  const { startDateTime, endDateTime } = getCampWindow(camp);
  if (!startDateTime || !endDateTime) return camp.status || "Completed";

  const nowMs = now instanceof Date ? now.getTime() : new Date(now).getTime();
  if (nowMs >= endDateTime.getTime()) return "Completed";
  if (nowMs >= startDateTime.getTime()) return "Ongoing";
  return "Upcoming";
}

export function getCampCapacity(camp) {
  const raw = camp?.maxCapacity ?? camp?.capacity ?? camp?.expectedDonors ?? 0;
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

export function getCampRegisteredCount(camp) {
  if (typeof camp?.registeredCount === "number" && Number.isFinite(camp.registeredCount)) {
    return Math.max(0, camp.registeredCount);
  }
  return (camp?.registeredDonors || []).filter((r) => r.status !== "cancelled").length;
}

export function isCampFull(camp) {
  const capacity = getCampCapacity(camp);
  if (capacity <= 0) return false;
  return getCampRegisteredCount(camp) >= capacity;
}

export function getRegistrationBlockedReason(status, { isFull = false, isRegistered = false } = {}) {
  if (isRegistered) {
    return "You are already registered for this camp.";
  }
  if (status === "Cancelled") {
    return "This camp has been cancelled. Registration is closed.";
  }
  if (status === "Completed") {
    return "This camp has already ended. Registration is closed.";
  }
  if (isFull) {
    return "This camp has reached maximum capacity. Registration is closed.";
  }
  return "";
}

export function getCampRegistrationEligibility(camp, now = new Date(), options = {}) {
  const status = computeCampStatus(camp, now);
  const registeredCount = getCampRegisteredCount(camp);
  const capacity = getCampCapacity(camp);
  const isFull = capacity > 0 && registeredCount >= capacity;
  const isRegistered = Boolean(options.isRegistered ?? camp?.isRegistered);
  const isActiveWindow = status === "Upcoming" || status === "Ongoing";
  const canRegister = isActiveWindow && !isFull && !isRegistered;
  const registrationMessage = getRegistrationBlockedReason(status, { isFull, isRegistered });

  return {
    status,
    registeredCount,
    capacity,
    isFull,
    isRegistered,
    canRegister,
    registrationMessage,
  };
}

export function isCampRegistrationOpen(camp, now = new Date()) {
  return getCampRegistrationEligibility(camp, now).canRegister;
}

export function computeCampStats(camps, now = new Date()) {
  const stats = { total: 0, upcoming: 0, ongoing: 0, completed: 0, cancelled: 0 };
  for (const camp of camps || []) {
    const status = computeCampStatus(camp, now);
    stats.total += 1;
    const key = status.toLowerCase();
    if (Object.prototype.hasOwnProperty.call(stats, key)) {
      stats[key] += 1;
    }
  }
  return stats;
}

export function formatCampDateIST(dateValue, options = { dateStyle: "medium" }) {
  if (!dateValue) return "Date TBD";
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return "Date TBD";
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: CAMP_TIMEZONE,
    ...options,
  }).format(date);
}

export function formatCampTimeIST(camp) {
  const start = camp?.time?.start || "";
  const end = camp?.time?.end || "";
  if (!start && !end) return "Time TBD";
  if (start && end) return `${start} – ${end} IST`;
  return `${start || end} IST`;
}

export function getCampStatusTone(status) {
  if (status === "Upcoming") return "primary";
  if (status === "Ongoing") return "success";
  if (status === "Cancelled") return "danger";
  return "default";
}
