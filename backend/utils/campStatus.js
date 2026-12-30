export const CAMP_TIMEZONE = "Asia/Kolkata";
const IST_OFFSET = "+05:30";

/**
 * Formats any Date-like value as YYYY-MM-DD in Asia/Kolkata timezone.
 */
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

/**
 * Parses "HH:mm", "HH:mm:ss", or "h:mm AM/PM" into zero-padded 24-hour "HH:mm".
 */
export function normalizeTimeString(timeStr, fallback = "00:00") {
  if (!timeStr || typeof timeStr !== "string") return fallback;
  const trimmed = timeStr.trim();

  // 24-hour format: HH:mm or HH:mm:ss
  const match24 = trimmed.match(/^([01]?\d|2[0-3]):([0-5]\d)(?::[0-5]\d)?$/);
  if (match24) {
    return `${match24[1].padStart(2, "0")}:${match24[2]}`;
  }

  // 12-hour format: h:mm AM/PM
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

/**
 * Builds the exact UTC Date instants corresponding to a camp's start and end in Asia/Kolkata.
 */
export function getCampWindow(camp) {
  const dateStr = getDateStringInIST(camp?.date);
  if (!dateStr) {
    return { dateStr: null, startDateTime: null, endDateTime: null };
  }

  const startHHMM = normalizeTimeString(camp?.time?.start, "00:00");
  const endHHMM = normalizeTimeString(camp?.time?.end, "23:59");

  const startDateTime = new Date(`${dateStr}T${startHHMM}:00${IST_OFFSET}`);
  let endDateTime = new Date(`${dateStr}T${endHHMM}:59.999${IST_OFFSET}`);

  // If time.end is specified as a valid time, treat the exact end minute (:00) as the closing boundary
  // so a camp ending at 15:00 becomes Completed at 15:00:00 IST.
  if (camp?.time?.end && normalizeTimeString(camp.time.end, null)) {
    endDateTime = new Date(`${dateStr}T${endHHMM}:00${IST_OFFSET}`);
  }

  return { dateStr, startDateTime, endDateTime };
}

/**
 * Computes canonical camp status using actual current time in Asia/Kolkata.
 * Cancelled camps always remain Cancelled; never relies solely on stored status otherwise.
 */
export function computeCampStatus(camp, now = new Date()) {
  if (!camp) return "Completed";

  const stored = (camp.status || "").trim();
  if (stored === "Cancelled") return "Cancelled";

  const { startDateTime, endDateTime } = getCampWindow(camp);
  if (!startDateTime || !endDateTime) {
    return stored || "Completed";
  }

  const nowMs = now instanceof Date ? now.getTime() : new Date(now).getTime();

  if (nowMs >= endDateTime.getTime()) {
    return "Completed";
  }
  if (nowMs >= startDateTime.getTime()) {
    return "Ongoing";
  }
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

/**
 * Returns user-facing message explaining why registration is disabled (empty if allowed).
 */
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

/**
 * Evaluates full camp registration eligibility (Upcoming and Ongoing allowed unless full, cancelled, ended, or already registered).
 */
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

/**
 * Decorates a camp object with live Asia/Kolkata status and registration metadata.
 */
export function decorateCamp(camp, now = new Date(), options = {}) {
  const plain = typeof camp?.toObject === "function" ? camp.toObject() : { ...camp };
  const storedStatus = plain.status || "Upcoming";
  const eligibility = getCampRegistrationEligibility(plain, now, options);
  const effectiveStatus = eligibility.status;
  const { dateStr, startDateTime, endDateTime } = getCampWindow(plain);

  return {
    ...plain,
    storedStatus,
    status: effectiveStatus,
    campDateIST: dateStr,
    timezone: CAMP_TIMEZONE,
    startDateTime: startDateTime ? startDateTime.toISOString() : null,
    endDateTime: endDateTime ? endDateTime.toISOString() : null,
    registeredCount: eligibility.registeredCount,
    capacity: eligibility.capacity,
    isFull: eligibility.isFull,
    isRegistered: eligibility.isRegistered,
    canRegister: eligibility.canRegister,
    isUpcoming: effectiveStatus === "Upcoming",
    isOngoing: effectiveStatus === "Ongoing",
    isCompleted: effectiveStatus === "Completed",
    isExpired: effectiveStatus === "Completed",
    isCancelled: effectiveStatus === "Cancelled",
    registrationMessage: eligibility.registrationMessage,
  };
}

/**
 * Computes accurate status counts from decorated (or raw) camps.
 */
export function computeCampStats(camps, now = new Date()) {
  const stats = { total: 0, upcoming: 0, ongoing: 0, completed: 0, cancelled: 0 };
  for (const camp of camps) {
    const status = computeCampStatus(camp, now);
    stats.total += 1;
    const key = status.toLowerCase();
    if (Object.prototype.hasOwnProperty.call(stats, key)) {
      stats[key] += 1;
    }
  }
  return stats;
}

/**
 * Non-destructively syncs stored DB status fields when time has moved past start/end.
 * Never touches Cancelled camps or registeredDonors / any other fields.
 */
export async function syncCampStatusesInDB(BloodCampModel, camps, now = new Date()) {
  const ops = [];
  for (const camp of camps) {
    if (!camp?._id) continue;
    const stored = camp.status;
    if (stored === "Cancelled") continue;
    const computed = computeCampStatus(camp, now);
    if (stored !== computed) {
      ops.push({
        updateOne: {
          filter: { _id: camp._id, status: { $ne: "Cancelled" } },
          update: { $set: { status: computed } },
        },
      });
    }
  }
  if (ops.length > 0) {
    await BloodCampModel.bulkWrite(ops, { ordered: false }).catch((err) => {
      console.error("Camp status sync warning:", err.message);
    });
  }
}

/**
 * Validates whether a requested camp date/time window ends in the past (Asia/Kolkata).
 */
export function isCampWindowInPast(date, startTime, endTime, now = new Date()) {
  const { endDateTime } = getCampWindow({
    date,
    time: { start: startTime, end: endTime },
  });
  if (!endDateTime) return true;
  return endDateTime.getTime() <= now.getTime();
}
