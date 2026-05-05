/**
 * KodiSafe — js/utils.js
 * ─────────────────────────────────────────────────────────────
 * CORE BUSINESS RULES:
 *
 *  1. Manager adds tenant (room + monthly price).
 *  2. Tenant pays (M-Pesa or Cash) → manager confirms payment.
 *  3. System calculates: months = floor(amountPaid ÷ monthlyRent)
 *  4. Contract is auto-generated: contractStart = payDate,
 *     contractEnd = payDate + months.
 *  5. If tenant tops up before contract ends → months are ADDED
 *     on top of remaining time (not restarted).
 *  6. SMS reminders are ONLY sent when contract is within
 *     7 days of expiry — never during the active period.
 * ─────────────────────────────────────────────────────────────
 */

const SMS_WARNING_DAYS = 7; // warn tenant 7 days before contract ends

// ── Display helpers ───────────────────────────────────────────

function initials(t) {
  return (t.first[0] + t.last[0]).toUpperCase();
}

function fmtMoney(n) {
  return 'TSh ' + Number(n).toLocaleString();
}

function avClass(s) { return s === 'paid' ? 'av-blue' : 'av-gold'; }

function statusBadge(s, sub) {
  // Only two statuses shown to users: Amelipa / Hajalipa
  if (s === 'paid') return '<span class="badge b-paid"><span class="b-dot"></span> Amelipa</span>';
  const note = sub ? ` <span style="font-size:10px;opacity:0.75;">(${sub})</span>` : '';
  return `<span class="badge b-unpaid"><span class="b-dot"></span> Hajalipa${note}</span>`;
}

/** "YYYY-MM-DD" → "Apr 5, 2026" */
function formatDate(d) {
  if (!d) return '';
  const p = d.split('-');
  const m = ['Jan','Feb','Mac','Apr','Mei','Jun','Jul','Ago','Sep','Okt','Nov','Des'];
  return `${m[parseInt(p[1])-1]} ${parseInt(p[2])}, ${p[0]}`;
}

/** "YYYY-MM-DD" → "5 Aprili 2026" (long Swahili) */
function formatDateLong(d) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('sw-TZ', { day:'numeric', month:'long', year:'numeric' });
}

// ── Core contract calculation ─────────────────────────────────

/**
 * How many months does this payment cover?
 * months = floor(amountPaid / monthlyRent)
 * Minimum: 1 month.
 */
/**
 * How many complete months does this payment cover?
 *
 * RULE: months = floor(amountPaid / monthlyRent)
 *   - No minimum forced — if amount < rent, months = 0
 *   - 300,000 ÷ 100,000 = 3 months exactly
 *   - 250,000 ÷ 100,000 = 2 months (50,000 remainder ignored)
 *   - 80,000  ÷ 100,000 = 0 months (not enough)
 */
function calcMonthsFromPayment(amountPaid, monthlyRent) {
  if (!monthlyRent || monthlyRent <= 0 || amountPaid < monthlyRent) return 0;
  return Math.floor(amountPaid / monthlyRent);
}

/**
 * Remainder that doesn't cover a full additional month.
 *   300,000 ÷ 100,000 → 3 months, remainder = 0
 *   250,000 ÷ 100,000 → 2 months, remainder = 50,000
 */
function calcPaymentRemainder(amountPaid, monthlyRent) {
  return amountPaid % monthlyRent;
}

/**
 * Contract end date: start date + exactly N months.
 *
 * LOGIC (no bonus days, no subtracted days):
 *   Start: May 5, 2026 + 3 months → End: August 4, 2026
 *   i.e. the day before the same date N months later.
 *   This means the tenant occupies exactly N full months.
 *
 *   Start: May 5 → month 1 ends Jun 4
 *                → month 2 ends Jul 4
 *                → month 3 ends Aug 4
 */
function calcContractEnd(fromDateStr, months) {
  if (!fromDateStr || months <= 0) return null;
  const start = new Date(fromDateStr);
  // Move forward exactly N months, then go back 1 day
  // This gives: start May 5 + 3 months = Aug 5 - 1 day = Aug 4
  const end = new Date(start);
  end.setMonth(end.getMonth() + months);
  end.setDate(end.getDate() - 1);
  return end.toISOString().split('T')[0];
}

/**
 * TOP-UP: Tenant pays again before or after contract ends.
 *   - Contract still active → add months on top of contractEnd + 1 day
 *     (i.e. new contract starts the day after current one ends)
 *   - Contract expired → new contract starts from today
 */
function calcTopUpContractEnd(tenant, additionalMonths) {
  if (additionalMonths <= 0) return tenant.contractEnd || null;
  const today = new Date().toISOString().split('T')[0];
  let baseDate;
  if (tenant.contractEnd && tenant.contractEnd >= today) {
    // Start new period the day after current contract ends
    const afterEnd = new Date(tenant.contractEnd);
    afterEnd.setDate(afterEnd.getDate() + 1);
    baseDate = afterEnd.toISOString().split('T')[0];
  } else {
    baseDate = today;
  }
  return calcContractEnd(baseDate, additionalMonths);
}

// ── Contract status helpers ───────────────────────────────────

/** Is this tenant still within their paid contract period? */
function isContractActive(t) {
  if (!t.contractEnd) return false;
  return t.contractEnd >= new Date().toISOString().split('T')[0];
}

/** Days remaining in contract (0 if expired) */
function contractDaysRemaining(t) {
  if (!t.contractEnd) return 0;
  const diff = new Date(t.contractEnd) - new Date();
  return Math.max(0, Math.ceil(diff / 86400000));
}

/** Months remaining in contract (0 if expired) */
function contractMonthsRemaining(t) {
  if (!t.contractEnd) return 0;
  const today = new Date();
  const end   = new Date(t.contractEnd);
  if (end < today) return 0;
  return Math.max(0, (end.getFullYear() - today.getFullYear()) * 12
    + (end.getMonth() - today.getMonth()));
}

// ── SMS decision engine ───────────────────────────────────────

/**
 * Should the system send an SMS to this tenant?
 *
 * Returns:
 *   'none'            → contract active, plenty of time left — NO SMS
 *   'expiry_warning'  → within 7 days of end — SEND warning SMS
 *   'overdue'         → contract expired — SEND overdue SMS
 *   'no_contract'     → tenant added but never paid — NO SMS yet
 */
function shouldSendSMS(t) {
  if (!t.contractEnd) return 'no_contract';      // never paid
  if (!t.contractEnd || !isContractActive(t)) return 'overdue';    // contract expired
  const days = contractDaysRemaining(t);
  if (days <= SMS_WARNING_DAYS) return 'expiry_warning';
  return 'none';                                 // active, no SMS
}

/** Human-readable reason for SMS status */
function smsStatusLabel(t) {
  const s = shouldSendSMS(t);
  if (s === 'none')           return `✅ Mkataba hai — siku ${contractDaysRemaining(t)} zimebaki`;
  if (s === 'expiry_warning') return `⚠️ Inakwisha — siku ${contractDaysRemaining(t)} zimebaki`;
  if (s === 'overdue')        return '❌ Mkataba umekwisha';
  return '⏳ Bado hajalipa';
}

// ── UI Badges ─────────────────────────────────────────────────

/** Badge showing contract status on tenant rows */
function contractBadge(t) {
  if (!t.contractEnd) {
    return '<span class="badge" style="background:#f3f4f6;color:#6b7280;margin-left:6px;">📋 Bado Hajalipa</span>';
  }
  const days   = contractDaysRemaining(t);
  const months = t.monthsCovered || 1;
  const active = isContractActive(t);

  if (!active) {
    return `<span class="badge b-late" style="margin-left:6px;" title="Uliisha ${t.contractEnd}">
      ⚠️ Mkataba Umekwisha
    </span>`;
  }
  if (days <= SMS_WARNING_DAYS) {
    return `<span class="badge" style="background:#fff3cd;color:#856404;margin-left:6px;" title="Unaisha ${t.contractEnd}">
      ⏰ Unakwisha — Siku ${days}
    </span>`;
  }
  const rem = contractMonthsRemaining(t);
  const label = rem > 0 ? `Miezi ${rem} Imebaki` : `Siku ${days} Imebaki`;
  return `<span class="badge" style="background:#E8F5EE;color:#1A6B3C;margin-left:6px;" title="Mkataba hadi ${t.contractEnd}">
    📄 Miezi ${months} · ${label}
  </span>`;
}

// ── Legacy aliases (keep existing HTML/JS working) ─────────────
function isCoveredByAdvance(t)      { return isContractActive(t); }
function advanceMonthsRemaining(t)  { return contractMonthsRemaining(t); }
function calcPaidUntil(d, m)        { return calcContractEnd(d, m); }
function advanceBadge(t)            { return contractBadge(t); }

// ── UI helpers ────────────────────────────────────────────────

function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  setTimeout(() => el.classList.remove('show'), 3800);
}

function addActivity(text) {
  const time = new Date().toLocaleTimeString('sw-TZ', { hour:'2-digit', minute:'2-digit' });
  activityLog.unshift({ text, time });
  const el = document.getElementById('activity-log');
  if (el) el.innerHTML = activityLog.slice(0, 20).map(a =>
    `<div class="sms-item">📌 ${a.text} <span class="sms-time">— ${a.time}</span></div>`
  ).join('') || '<div class="empty"><div class="empty-text">Hakuna shughuli bado</div></div>';
}
