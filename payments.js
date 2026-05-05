/**
 * KodiSafe — js/payments.js
 * ─────────────────────────────────────────────────────────────
 * PAYMENT → CONTRACT FLOW:
 *
 *  1. Manager adds tenant (room + monthly price). No contract yet.
 *  2. Tenant submits payment (M-Pesa or Cash) → status = "pending".
 *  3. Manager confirms payment → system calculates:
 *       months = floor(amountPaid ÷ monthlyRent)
 *       contractEnd = paymentDate + months
 *  4. If tenant has existing active contract (top-up):
 *       contractEnd = existingContractEnd + additionalMonths
 *  5. SMS is NEVER sent during active contract.
 *     SMS is only sent when contract is within 7 days of expiry.
 * ─────────────────────────────────────────────────────────────
 */

// ══════════════════════════════════
// ADD / EDIT TENANT
// ══════════════════════════════════

function saveTenant() {
  const eid   = document.getElementById('edit-tenant-id').value;
  const first = document.getElementById('f-first').value.trim();
  const last  = document.getElementById('f-last').value.trim();
  const phone = document.getElementById('f-phone').value.trim();
  const unit  = document.getElementById('f-unit').value.trim();
  const rent  = parseInt(document.getElementById('f-rent').value) || 0;
  const day   = parseInt(document.getElementById('f-day').value) || 1;
  const notes = document.getElementById('f-notes').value.trim();

  if (!first || !last || !unit || !rent) {
    showToast('⚠️ Jaza sehemu zote muhimu: Jina, Chumba, na Bei');
    return;
  }

  if (eid) {
    // ── Edit existing tenant ────────────────────────────────
    const t = tenants.find(x => x.id === parseInt(eid));
    if (!t) return;
    Object.assign(t, { first, last, phone, unit, rent, day, notes });
    showToast(`✅ Taarifa za ${first} ${last} zimehifadhiwa!`);
    addActivity(`✏️ Taarifa za ${first} ${last} (${unit}) zimebadilishwa`);

  } else {
    // ── New tenant — no contract yet, awaits first payment ──
    const username = first.toLowerCase().replace(/\s/g, '') + nextId;
    tenants.push({
      id:            nextId++,
      first, last, phone, unit, rent, day, notes,
      username,
      status:        'unpaid',
      contractStart: null,      // set when first payment confirmed
      contractEnd:   null,      // set when first payment confirmed
      monthsCovered: 0,         // total months paid so far
      payDate:       null,
      payMethod:     null,
      payRef:        null,
    });
    showToast(`✅ ${first} ${last} ameongezwa! Mkataba utaanza baada ya malipo ya kwanza.`);
    addActivity(`🆕 Mpangaji mpya ameongezwa: ${first} ${last} — Chumba ${unit} (${fmtMoney(rent)}/mwezi) · Anasubiri malipo`);
  }

  closeModal('addTenantModal');
  clearTenantForm();
  renderTenants('all');
  renderDashboard();
  populateRentSelect();
  updateNavBadges();
}

function openEditTenant(id) {
  const t = tenants.find(x => x.id === id);
  if (!t) return;
  document.getElementById('addTenantTitle').textContent = 'Hariri Taarifa za Mpangaji';
  document.getElementById('edit-tenant-id').value = id;
  document.getElementById('f-first').value  = t.first;
  document.getElementById('f-last').value   = t.last;
  if (document.getElementById('f-email')) document.getElementById('f-email').value = t.email || '';
  document.getElementById('f-phone').value  = t.phone || '';
  document.getElementById('f-unit').value   = t.unit;
  document.getElementById('f-rent').value   = t.rent;
  document.getElementById('f-day').value    = t.day;
  if (document.getElementById('f-pass')) document.getElementById('f-pass').value = '';
  document.getElementById('f-notes').value  = t.notes || '';
  openModal('addTenantModal');
}

function clearTenantForm() {
  ['edit-tenant-id','f-first','f-last','f-email','f-phone','f-rent','f-day','f-pass','f-notes']
    .forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
  const u = document.getElementById('f-unit');
  if (u) u.value = '';
  document.getElementById('addTenantTitle').textContent = 'Ongeza Mpangaji Mpya';
}

// ══════════════════════════════════
// DELETE TENANT
// ══════════════════════════════════

function promptDelete(id) {
  currentDetailId = id;
  const t = tenants.find(x => x.id === id);
  document.getElementById('delete-name').textContent = `${t.first} ${t.last}`;
  openModal('confirmDeleteModal');
}

function confirmDelete() {
  const t = tenants.find(x => x.id === currentDetailId);
  tenants = tenants.filter(x => x.id !== currentDetailId);
  closeModal('confirmDeleteModal');
  showToast(`🗑️ ${t.first} ${t.last} amefutwa mafanikio.`);
  addActivity(`🗑️ Mpangaji ${t.first} ${t.last} (${t.unit}) amefutwa`);
  renderTenants('all');
  renderDashboard();
  populateRentSelect();
  updateNavBadges();
}

// ══════════════════════════════════
// RECORD PAYMENT (Manager UI)
// ══════════════════════════════════

function populateRentSelect() {
  const sel = document.getElementById('rp-tenant');
  if (!sel) return;
  sel.innerHTML = '<option value="">Chagua mpangaji...</option>' +
    tenants.map(t => {
      const status = t.contractEnd
        ? (isContractActive(t) ? `Mkataba hadi ${t.contractEnd}` : '⚠️ Mkataba umekwisha')
        : 'Bado hajalipa';
      return `<option value="${t.id}">${t.first} ${t.last} — ${t.unit} · ${fmtMoney(t.rent)}/mwezi · ${status}</option>`;
    }).join('');
}

function fillRentAmount() {
  const id = parseInt(document.getElementById('rp-tenant').value);
  const t  = tenants.find(x => x.id === id);
  if (!t) return;
  document.getElementById('rp-amount').value = t.rent;
  document.getElementById('rp-date').value   = new Date().toISOString().split('T')[0];
  updatePaymentPreview();
}

/**
 * Live preview as manager enters amount.
 * Shows: months covered, new contract end, remainder, SMS note.
 */
function updatePaymentPreview() {
  const id     = parseInt(document.getElementById('rp-tenant').value);
  const amount = parseInt(document.getElementById('rp-amount').value) || 0;
  const date   = document.getElementById('rp-date').value;
  const t      = tenants.find(x => x.id === id);
  const prev   = document.getElementById('advance-preview');
  if (!prev) return;

  if (!t || !amount || !date) { prev.style.display = 'none'; return; }

  const months    = calcMonthsFromPayment(amount, t.rent);
  const remainder = calcPaymentRemainder(amount, t.rent);
  const isTopUp   = isContractActive(t);

  // Top-up: extend from current contractEnd; fresh: start from payment date
  const newEnd    = calcTopUpContractEnd(t, months);
  const newEndFmt = formatDateLong(newEnd);

  // Current contract info
  const existingInfo = isTopUp
    ? `<div style="background:#dbeafe;border-radius:8px;padding:8px 12px;margin-bottom:10px;font-size:12px;color:#1e40af;">
        📋 <strong>Mkataba wa sasa unaisha:</strong> ${formatDateLong(t.contractEnd)} 
        — miezi ${months} itaongezwa juu ya wakati uliobaki.
       </div>`
    : `<div style="background:#e8f5e9;border-radius:8px;padding:8px 12px;margin-bottom:10px;font-size:12px;color:#2e7d32;">
        🆕 <strong>Mkataba mpya utaanzishwa</strong> kuanzia ${formatDateLong(date)}.
       </div>`;

  const remainderWarn = remainder > 0
    ? `<div style="color:#b45309;font-size:12px;margin-top:6px;">
        ⚠️ Ziada ya <strong>${fmtMoney(remainder)}</strong> haitoshi kwa mwezi mzima wa ziada — haitahifadhiwa.
       </div>`
    : '';

  prev.style.display = 'block';
  prev.innerHTML = `
    ${existingInfo}
    <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;margin-bottom:10px;">
      <div>
        <div style="font-size:10px;color:var(--g500);text-transform:uppercase;margin-bottom:2px;">Kiasi Kilicholipwa</div>
        <div style="font-size:18px;font-weight:800;color:#2e7d32;">${fmtMoney(amount)}</div>
      </div>
      <div>
        <div style="font-size:10px;color:var(--g500);text-transform:uppercase;margin-bottom:2px;">Miezi Inayofunikwa</div>
        <div style="font-size:18px;font-weight:800;color:var(--blue);">${months} Mwezi${months !== 1 ? '' : ''}</div>
        <div style="font-size:10px;color:var(--g500);">(${fmtMoney(t.rent)} × ${months})</div>
      </div>
      <div>
        <div style="font-size:10px;color:var(--g500);text-transform:uppercase;margin-bottom:2px;">Mkataba Unaisha</div>
        <div style="font-size:13px;font-weight:700;color:#b45309;">${newEndFmt}</div>
      </div>
    </div>
    <div style="background:#f0fdf4;border:1px solid #86efac;border-radius:8px;padding:8px 12px;font-size:12px;color:#166534;">
      📵 <strong>SMS hazitumwa</strong> wakati wote wa mkataba. 
      Ujumbe wa ukumbusho utatumwa <strong>siku 7 tu</strong> kabla ya ${newEndFmt}.
    </div>
    ${remainderWarn}
  `;
}

// ── Legacy alias ───────────────────────────────────────────────
function updateAdvancePreview() { updatePaymentPreview(); }

/**
 * CORE: Manager confirms payment → generate / extend contract.
 */
function savePayment() {
  const id     = parseInt(document.getElementById('rp-tenant').value);
  const amount = parseInt(document.getElementById('rp-amount').value) || 0;
  const date   = document.getElementById('rp-date').value;
  const method = document.getElementById('rp-method').value;
  const ref    = (document.getElementById('rp-ref') || {}).value || '';

  if (!id || !amount || !date) { showToast('⚠️ Jaza sehemu zote muhimu'); return; }

  const t = tenants.find(x => x.id === id);
  if (!t) return;

  const months  = calcMonthsFromPayment(amount, t.rent);
  const isTopUp = isContractActive(t);
  const newEnd  = calcTopUpContractEnd(t, months);

  // Update tenant record
  t.status        = 'paid';
  t.payDate       = formatDate(date);
  t.payMethod     = method;
  t.payRef        = ref;
  t.monthsCovered = (t.monthsCovered || 0) + months;  // accumulate total
  t.contractStart = t.contractStart || date;           // keep original start
  t.contractEnd   = newEnd;

  // Log payment
  paymentHistory.push({
    tid:   id,
    date:  formatDate(date),
    month: new Date(date).toLocaleDateString('sw-TZ', { month:'long', year:'numeric' }),
    amount, method, ref, months,
    contractEnd: newEnd,
    isTopUp,
  });

  const newEndFmt = formatDateLong(newEnd);

  // SMS to tenant confirming contract
  const smsMsg = isTopUp
    ? `✅ Malipo ya ${fmtMoney(amount)} yamepokewa. Mkataba wako umepanuliwa hadi ${newEndFmt}. Miezi ${months} imeongezwa. — KodiSafe`
    : `✅ Malipo ya ${fmtMoney(amount)} yamepokewa. Mkataba wako unaanza leo na unaisha ${newEndFmt} (Miezi ${months}). Karibu! — KodiSafe`;

  logSMS(id, smsMsg);
  addActivity(
    `💰 ${t.first} ${t.last} amelipa ${fmtMoney(amount)} via ${method} — ` +
    `Miezi ${months} · ${isTopUp ? 'Mkataba umepanuliwa' : 'Mkataba mpya'} hadi ${newEndFmt}`
  );

  closeModal('recordPayModal');
  showToast(`✅ Malipo yamehifadhiwa! Mkataba wa miezi ${months} hadi ${newEndFmt}.`);

  // Schedule warning SMS (simulated — in production use a cron job)
  scheduleExpiryWarning(t);

  renderPayments('all');
  renderDashboard();
  updateNavBadges();
}

/**
 * Simulates scheduling a 7-day warning SMS.
 * In production: store in DB and use a cron job to send on the actual date.
 */
function scheduleExpiryWarning(t) {
  if (!t.contractEnd) return;
  const warnDate = new Date(t.contractEnd);
  warnDate.setDate(warnDate.getDate() - SMS_WARNING_DAYS);
  const today    = new Date();
  const msUntil  = warnDate - today;

  // Only schedule if warning date is in the future
  if (msUntil > 0) {
    const warnFmt = formatDateLong(warnDate.toISOString().split('T')[0]);
    addActivity(
      `📅 SMS ya ukumbusho imepangwa kwa ${t.first} ${t.last} tarehe ${warnFmt} ` +
      `(siku 7 kabla ya mkataba kuisha)`
    );
    // For demo: if warning is within next 10 seconds, fire it immediately
    if (msUntil < 10000) {
      setTimeout(() => {
        logSMS(t.id,
          `⏰ Kumbusho: Mkataba wako unaisha ${formatDateLong(t.contractEnd)}. ` +
          `Siku ${SMS_WARNING_DAYS} zimebaki. Tafadhali wasiliana na Msimamizi kuhusu upya. — KodiSafe`
        );
      }, msUntil);
    }
  }
}

function prefillPayTenant() {
  if (currentDetailId) {
    document.getElementById('rp-tenant').value = currentDetailId;
    fillRentAmount();
  }
}

// ══════════════════════════════════
// SMS ENGINE: Run checks on all tenants
// ══════════════════════════════════

/**
 * Check all tenants and send appropriate SMS.
 * Called on app load and periodically.
 * Respects the rule: SMS only when <= 7 days to contract end.
 */
function runSMSEngine() {
  let warned = 0;
  tenants.forEach(t => {
    const action = shouldSendSMS(t);
    if (action === 'expiry_warning') {
      const days = contractDaysRemaining(t);
      logSMS(t.id,
        `⏰ Kumbusho: Mkataba wako unaisha baada ya siku ${days} (${formatDateLong(t.contractEnd)}). ` +
        `Tafadhali lipa mapema ili kuepuka kukatizwa. — KodiSafe`
      );
      warned++;
    } else if (action === 'overdue') {
      logSMS(t.id,
        `❌ Mkataba wako umekwisha tarehe ${formatDateLong(t.contractEnd)}. ` +
        `Tafadhali lipa haraka. Wasiliana: +255 700 000 000. — KodiSafe`
      );
    }
    // 'none' and 'no_contract' → do nothing
  });
  if (warned > 0) {
    showToast(`📱 SMS za ukumbusho zimetumwa kwa wapangaji ${warned} wanaokaribia mwisho wa mkataba`);
  }
  renderSMSLog();
}
