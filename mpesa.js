/**
 * KodiSafe — js/mpesa.js
 * ─────────────────────────────────────────────────────────────
 * PAYMENT FLOW:
 *   1. Tenant enters amount they are paying (e.g. TSh 300,000)
 *   2. System shows: months = floor(amount ÷ monthlyRent)
 *      e.g. 300,000 ÷ 100,000 = 3 months
 *   3. Tenant submits (M-Pesa or Cash) → status stays 'unpaid'
 *      but payRef + payAmount are stored
 *   4. Manager sees the submission with exact amount + ref
 *   5. Manager confirms → status = 'paid', contract generated:
 *      contractStart = today, contractEnd = today + months
 *   6. If tenant already has active contract → top-up:
 *      contractEnd = existing end + extra months
 * ─────────────────────────────────────────────────────────────
 */

// ── M-PESA MODAL ─────────────────────────────────────────────
let mpesaCountdownTimer = null;

function openMpesaModal() {
  const t = tenants.find(x => x.id === currentUser.id);
  if (!t) return;

  // Default amount = one month rent
  document.getElementById('mp-amount-input').value             = t.rent;
  document.getElementById('mp-rent-hint').textContent          = `Kodi ya mwezi: ${fmtMoney(t.rent)}`;
  document.getElementById('mp-phone').value                    = t.phone || '';
  document.getElementById('mp-manual-ref').value               = '';

  updateMpesaPreview();

  // Reset state
  document.getElementById('mp-stk-waiting').style.display     = 'none';
  document.getElementById('mp-ref-success').style.display     = 'none';
  document.getElementById('mp-steps-section').style.display   = 'block';
  document.getElementById('mp-steps-section').style.opacity   = '1';
  document.getElementById('mp-steps-section').style.pointerEvents = 'auto';
  document.getElementById('mp-confirm-section').style.display = 'none';
  document.getElementById('mp-stk-btn').disabled              = false;
  document.getElementById('mp-stk-btn').textContent           = '📲 Tuma Ombi la STK Push';

  document.getElementById('mpesaModal').classList.add('open');
  selectedPayMethod = 'mpesa';
}

function updateMpesaPreview() {
  const t = tenants.find(x => x.id === currentUser.id);
  if (!t) return;
  const amount  = parseInt(document.getElementById('mp-amount-input').value) || 0;
  const months  = calcMonthsFromPayment(amount, t.rent);
  const remainder = calcPaymentRemainder(amount, t.rent);
  const newEnd  = calcTopUpContractEnd(t, months);
  const isTopUp = isContractActive(t);

  const previewEl = document.getElementById('mp-months-preview');
  if (!previewEl) return;

  // months=0 means amount is less than one month's rent — block submission
  if (months === 0) {
    previewEl.innerHTML = `
      <div style="background:var(--rose-lt);border:1.5px solid #fca5a5;border-radius:10px;padding:12px 14px;">
        <div style="font-size:13px;font-weight:700;color:var(--rose);">❌ Kiasi hakitoshi kulipa hata mwezi mmoja</div>
        <div style="font-size:12px;color:var(--rose);margin-top:4px;">
          Kodi ya mwezi: <strong>${fmtMoney(t.rent)}</strong> ·
          Umelipa: <strong>${fmtMoney(amount)}</strong> ·
          Pungufu: <strong>${fmtMoney(t.rent - amount)}</strong>
        </div>
      </div>`;
    return;
  }

  const label = months === 1 ? '1 Mwezi' : months + ' Miezi';
  previewEl.innerHTML = `
    <div style="background:#f0fdf4;border:1.5px solid #86efac;border-radius:10px;padding:12px 14px;">
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px;">
        <div>
          <div style="font-size:10px;color:#16a34a;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:2px;">Umelipa Miezi</div>
          <div style="font-size:26px;font-weight:800;color:#15803d;font-family:'Syne',sans-serif;">${label}</div>
          <div style="font-size:11px;color:#16a34a;">${fmtMoney(amount)} ÷ ${fmtMoney(t.rent)} = ${months}</div>
        </div>
        <div>
          <div style="font-size:10px;color:#16a34a;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:2px;">Mkataba Unaisha</div>
          <div style="font-size:14px;font-weight:700;color:#15803d;">${formatDateLong(newEnd)}</div>
          <div style="font-size:11px;color:#16a34a;margin-top:3px;">${isTopUp ? '📄 Inaongezwa juu ya mkataba wa sasa' : '🆕 Mkataba mpya utaanza leo'}</div>
        </div>
      </div>
      ${remainder > 0
        ? `<div style="border-top:1px solid #bbf7d0;padding-top:8px;margin-top:4px;font-size:11px;color:#b45309;">
            ⚠️ Ziada ya <strong>${fmtMoney(remainder)}</strong> haihesabiwi — haitoshi kwa mwezi zaidi
           </div>`
        : `<div style="font-size:11px;color:#16a34a;margin-top:4px;">✅ Kiasi kamili — hakuna ziada</div>`
      }
    </div>`;
}

function closeMpesaModal() {
  if (mpesaCountdownTimer) clearInterval(mpesaCountdownTimer);
  document.getElementById('mpesaModal').classList.remove('open');
}

function formatMpesaPhone(input) {
  input.value = input.value.replace(/\D/g, '');
}

function initiateMpesaSTK() {
  const phone  = document.getElementById('mp-phone').value.replace(/\D/g, '');
  const amount = parseInt(document.getElementById('mp-amount-input').value) || 0;
  const t      = tenants.find(x => x.id === currentUser.id);

  const months_check = calcMonthsFromPayment(amount, t.rent);
  if (phone.length < 9)   { showToast('⚠️ Ingiza namba sahihi ya M-Pesa (angalau tarakimu 9)'); return; }
  if (months_check === 0) { showToast(`⚠️ Kiasi kidogo kuliko kodi moja. Kodi ni ${fmtMoney(t.rent)}`); return; }

  document.getElementById('mp-steps-section').style.display = 'none';
  document.getElementById('mp-stk-waiting').style.display   = 'block';
  document.getElementById('mp-stk-btn').disabled            = true;

  let seconds = 30;
  document.getElementById('mp-countdown-text').textContent = `Inasubiri... ${seconds}s`;
  mpesaCountdownTimer = setInterval(() => {
    seconds--;
    const el = document.getElementById('mp-countdown-text');
    if (el) el.textContent = `Inasubiri... ${seconds}s`;
    if (seconds <= 0) clearInterval(mpesaCountdownTimer);
  }, 1000);

  // Simulate success after 5 seconds
  setTimeout(mpesaPaymentSuccess, 5000);
}

function mpesaPaymentSuccess() {
  if (mpesaCountdownTimer) clearInterval(mpesaCountdownTimer);
  const txId = 'TAB' + Math.random().toString(36).toUpperCase().slice(2, 10);
  document.getElementById('mp-transaction-id').textContent        = txId;
  document.getElementById('mp-stk-waiting').style.display         = 'none';
  document.getElementById('mp-ref-success').style.display         = 'block';
  document.getElementById('mp-steps-section').style.display       = 'block';
  document.getElementById('mp-steps-section').style.opacity       = '0.4';
  document.getElementById('mp-steps-section').style.pointerEvents = 'none';
  document.getElementById('mp-confirm-section').style.display     = 'block';
}

function confirmMpesaManual() {
  const ref = document.getElementById('mp-manual-ref').value.trim();
  if (!ref) { showToast('⚠️ Ingiza Transaction ID ya M-Pesa'); return; }
  document.getElementById('mp-transaction-id').textContent    = ref;
  document.getElementById('mp-ref-success').style.display     = 'block';
  document.getElementById('mp-confirm-section').style.display = 'block';
}

/** Tenant submits M-Pesa — stores amount + ref, awaits manager */
function finalizeMpesaPayment() {
  const t      = tenants.find(x => x.id === currentUser.id);
  const txId   = document.getElementById('mp-transaction-id').textContent;
  const amount = parseInt(document.getElementById('mp-amount-input').value) || t.rent;

  t.status     = 'unpaid';
  t.payDate    = new Date().toLocaleDateString('sw-TZ', { day:'2-digit', month:'short', year:'numeric' });
  t.payMethod  = 'M-Pesa';
  t.payRef     = txId;
  t.payAmount  = amount;   // ← store the ACTUAL amount paid

  const months = calcMonthsFromPayment(amount, t.rent);

  logSMS(t.id,
    `📱 Ombi la malipo ya M-Pesa (${fmtMoney(amount)}) limewasilishwa. ` +
    `Ref: ${txId}. Miezi ${months}. Inasubiri uthibitisho. — KodiSafe`
  );
  addActivity(
    `📱 ${t.first} ${t.last} ametuma M-Pesa ${fmtMoney(amount)} — ` +
    `Miezi ${months} · Ref: ${txId} — Inasubiri uthibitisho`
  );

  closeMpesaModal();
  renderTenantPortal();
  renderDashboard();
  updateNavBadges();
  showToast(`📱 Ombi la M-Pesa limetumwa! Miezi ${months}. Ref: ${txId}`);
}


// ── CASH PAYMENT MODAL ────────────────────────────────────────

function openCashModal() {
  const t = tenants.find(x => x.id === currentUser.id);
  if (!t) return;

  document.getElementById('cash-amount-input').value               = t.rent;
  document.getElementById('cash-rent-hint').textContent            = `Kodi ya mwezi: ${fmtMoney(t.rent)}`;
  document.getElementById('cash-tenant-name-display').textContent  = `${t.first} ${t.last} — Chumba ${t.unit}`;
  document.getElementById('cash-receipt-no').value                 = '';
  document.getElementById('cash-notes').value                      = '';
  document.getElementById('cash-pay-date').value                   = new Date().toISOString().split('T')[0];
  document.getElementById('cash-confirm-btn').disabled             = true;
  document.getElementById('cash-receipt-hint').style.color         = 'var(--ink-lt)';
  document.getElementById('cash-receipt-hint').textContent         = 'Namba ya risiti inahitajika';

  updateCashPreview();
  document.getElementById('cashModal').classList.add('open');
  selectedPayMethod = 'cash';
}

function updateCashPreview() {
  const t = tenants.find(x => x.id === currentUser.id);
  if (!t) return;
  const amount  = parseInt(document.getElementById('cash-amount-input').value) || 0;
  const months  = calcMonthsFromPayment(amount, t.rent);
  const remainder = calcPaymentRemainder(amount, t.rent);
  const newEnd  = calcTopUpContractEnd(t, months);
  const isTopUp = isContractActive(t);

  const previewEl = document.getElementById('cash-months-preview');
  if (!previewEl) return;

  if (months === 0) {
    previewEl.innerHTML = `
      <div style="background:var(--rose-lt);border:1.5px solid #fca5a5;border-radius:10px;padding:12px 14px;">
        <div style="font-size:13px;font-weight:700;color:var(--rose);">❌ Kiasi hakitoshi kulipa hata mwezi mmoja</div>
        <div style="font-size:12px;color:var(--rose);margin-top:4px;">
          Kodi ya mwezi: <strong>${fmtMoney(t.rent)}</strong> ·
          Umelipa: <strong>${fmtMoney(amount)}</strong> ·
          Pungufu: <strong>${fmtMoney(t.rent - amount)}</strong>
        </div>
      </div>`;
    return;
  }

  const label = months === 1 ? '1 Mwezi' : months + ' Miezi';
  previewEl.innerHTML = `
    <div style="background:var(--navy-soft);border:1.5px solid #bfdbfe;border-radius:10px;padding:12px 14px;">
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px;">
        <div>
          <div style="font-size:10px;color:var(--navy-lt);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:2px;">Umelipa Miezi</div>
          <div style="font-size:26px;font-weight:800;color:var(--navy);font-family:'Syne',sans-serif;">${label}</div>
          <div style="font-size:11px;color:var(--ink-lt);">${fmtMoney(amount)} ÷ ${fmtMoney(t.rent)} = ${months}</div>
        </div>
        <div>
          <div style="font-size:10px;color:var(--navy-lt);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:2px;">Mkataba Unaisha</div>
          <div style="font-size:14px;font-weight:700;color:var(--navy);">${formatDateLong(newEnd)}</div>
          <div style="font-size:11px;color:var(--ink-lt);margin-top:3px;">${isTopUp ? '📄 Inaongezwa juu ya mkataba wa sasa' : '🆕 Mkataba mpya utaanza leo'}</div>
        </div>
      </div>
      ${remainder > 0
        ? `<div style="border-top:1px solid #bfdbfe;padding-top:8px;margin-top:4px;font-size:11px;color:#b45309;">
            ⚠️ Ziada ya <strong>${fmtMoney(remainder)}</strong> haihesabiwi — haitoshi kwa mwezi zaidi
           </div>`
        : `<div style="font-size:11px;color:#16a34a;margin-top:4px;">✅ Kiasi kamili — hakuna ziada</div>`
      }
    </div>`;
}

function closeCashModal() {
  document.getElementById('cashModal').classList.remove('open');
}

function validateCashReceipt() {
  const val  = document.getElementById('cash-receipt-no').value.trim();
  const btn  = document.getElementById('cash-confirm-btn');
  const hint = document.getElementById('cash-receipt-hint');
  if (val.length >= 3) {
    btn.disabled     = false;
    hint.textContent = '✅ Namba ya risiti imepokelewa';
    hint.style.color = '#16a34a';
  } else {
    btn.disabled     = true;
    hint.textContent = 'Namba ya risiti inahitajika';
    hint.style.color = 'var(--ink-lt)';
  }
}

/** Tenant submits Cash — stores amount + receipt, awaits manager */
function confirmCashPayment() {
  const t       = tenants.find(x => x.id === currentUser.id);
  const receipt = document.getElementById('cash-receipt-no').value.trim();
  const dateVal = document.getElementById('cash-pay-date').value;
  const amount  = parseInt(document.getElementById('cash-amount-input').value) || t.rent;
  const months  = calcMonthsFromPayment(amount, t.rent);

  t.status    = 'unpaid';
  t.payDate   = formatDate(dateVal) || new Date().toLocaleDateString('sw-TZ',{day:'2-digit',month:'short',year:'numeric'});
  t.payMethod = 'Pesa Taslimu';
  t.payRef    = receipt;
  t.payAmount = amount;   // ← store the ACTUAL amount paid

  logSMS(t.id,
    `📝 Ombi la malipo ya taslimu (${fmtMoney(amount)}) limewasilishwa. ` +
    `Risiti: ${receipt}. Miezi ${months}. Inasubiri uthibitisho. — KodiSafe`
  );
  addActivity(
    `📝 ${t.first} ${t.last} ametuma taslimu ${fmtMoney(amount)} — ` +
    `Miezi ${months} · Risiti: ${receipt} — Inasubiri uthibitisho`
  );

  closeCashModal();
  renderTenantPortal();
  renderDashboard();
  updateNavBadges();
  showToast(`📝 Ombi limetumwa! Miezi ${months}. Msimamizi atathibitisha hivi karibuni.`);
}


// ── MANAGER: CONFIRM PAYMENT MODAL ───────────────────────────

function openConfirmPaymentModal(id) {
  const t = tenants.find(x => x.id === id);
  if (!t) return;

  // Use stored payAmount if available, else default to one month rent
  const amount  = t.payAmount || t.rent;
  const months  = calcMonthsFromPayment(amount, t.rent);
  const isTopUp = isContractActive(t);
  const newEnd  = calcTopUpContractEnd(t, months);

  document.getElementById('cpm-tenant-id').value    = id;
  document.getElementById('cpm-avatar').textContent = initials(t);
  document.getElementById('cpm-name').textContent   = `${t.first} ${t.last}`;
  document.getElementById('cpm-unit-rent').textContent = `Chumba ${t.unit} · ${fmtMoney(t.rent)}/mwezi`;
  document.getElementById('cpm-method').textContent = t.payMethod || '—';
  document.getElementById('cpm-amount').textContent = fmtMoney(amount);
  document.getElementById('cpm-date').textContent   = t.payDate || '—';
  document.getElementById('cpm-ref').textContent    = t.payRef  || '(Hakuna)';
  document.getElementById('cpm-verify-ref').value   = t.payRef  || '';
  document.getElementById('cpm-confirm-date').value = new Date().toISOString().split('T')[0];
  document.getElementById('cpm-notes').value        = '';

  // Show contract calculation to manager
  const contractPreviewEl = document.getElementById('cpm-contract-preview');
  if (contractPreviewEl) {
    contractPreviewEl.innerHTML = `
      <div style="background:#f0fdf4;border:1.5px solid #86efac;border-radius:10px;padding:12px 14px;margin:12px 0;">
        <div style="font-size:11px;font-weight:700;color:#15803d;margin-bottom:8px;">
          📄 Mkataba Utakaozalishwa Baada ya Uthibitisho
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;">
          <div>
            <div style="font-size:10px;color:#16a34a;text-transform:uppercase;margin-bottom:2px;">Kiasi</div>
            <div style="font-size:15px;font-weight:700;color:#15803d;">${fmtMoney(amount)}</div>
          </div>
          <div>
            <div style="font-size:10px;color:#16a34a;text-transform:uppercase;margin-bottom:2px;">Miezi</div>
            <div style="font-size:15px;font-weight:700;color:#15803d;">${months} Mwezi${months > 1 ? '' : ''}</div>
            <div style="font-size:10px;color:#16a34a;">${fmtMoney(t.rent)} × ${months}</div>
          </div>
          <div>
            <div style="font-size:10px;color:#16a34a;text-transform:uppercase;margin-bottom:2px;">Hadi Tarehe</div>
            <div style="font-size:13px;font-weight:700;color:#15803d;">${formatDateLong(newEnd)}</div>
            <div style="font-size:10px;color:#16a34a;">${isTopUp ? '📄 Inaongezwa juu ya mkataba wa sasa' : '🆕 Mkataba mpya'}</div>
          </div>
        </div>
      </div>`;
  }

  // Label based on payment method
  const isMobile = ['M-Pesa','Tigo Pesa','Airtel Money'].includes(t.payMethod);
  document.getElementById('cpm-ref-label').textContent = isMobile
    ? `🔍 Thibitisha Transaction ID ya ${t.payMethod}`
    : '🔍 Thibitisha Namba ya Risiti';

  validateConfirmRef();
  openModal('confirmPayModal');
}

function validateConfirmRef() {
  const val       = document.getElementById('cpm-verify-ref').value.trim().toUpperCase();
  document.getElementById('cpm-verify-ref').value = val;
  const btn       = document.getElementById('cpm-confirm-btn');
  const statusEl  = document.getElementById('cpm-ref-status');
  const tenantRef = document.getElementById('cpm-ref').textContent.toUpperCase();

  if (val.length >= 3) {
    btn.disabled = false;
    statusEl.innerHTML = val === tenantRef
      ? '<span style="color:#16a34a;font-size:12px;">✅ Namba inafanana na iliyotolewa na mpangaji</span>'
      : '<span style="color:#b45309;font-size:12px;">⚠️ Namba tofauti — hakikisha kabla ya kuthibitisha</span>';
  } else {
    btn.disabled = true;
    statusEl.innerHTML = '<span style="color:var(--ink-lt);font-size:12px;">Ingiza namba ya uthibitisho</span>';
  }
}

/**
 * CORE: Manager confirms payment.
 * → status = 'paid'
 * → months = floor(amountPaid ÷ monthlyRent)
 * → contractEnd calculated and stored
 * → SMS sent to tenant with contract details
 */
function confirmPaymentByManager() {
  const id          = parseInt(document.getElementById('cpm-tenant-id').value);
  const t           = tenants.find(x => x.id === id);
  const verifiedRef = document.getElementById('cpm-verify-ref').value.trim();
  const confirmDate = document.getElementById('cpm-confirm-date').value;
  const notes       = document.getElementById('cpm-notes').value.trim();
  if (!t) return;

  // Use stored payAmount (what tenant actually paid), fallback to one month
  const amount  = t.payAmount || t.rent;
  const months  = calcMonthsFromPayment(amount, t.rent);
  const isTopUp = isContractActive(t);
  const newEnd  = calcTopUpContractEnd(t, months);
  const payDate = formatDate(confirmDate) || t.payDate;

  // ── Update tenant record ──────────────────────────────────
  t.status        = 'paid';                          // ← immediately AMELIPA
  t.payRef        = verifiedRef;
  t.payDate       = payDate;
  t.monthsCovered = (t.monthsCovered || 0) + months; // accumulate total
  t.contractStart = t.contractStart || confirmDate;  // keep original start
  t.contractEnd   = newEnd;                          // ← contract expiry set
  t.payAmount     = null;                            // clear pending amount

  // ── Payment history ───────────────────────────────────────
  const histMonth = new Date(confirmDate || new Date()).toLocaleDateString('sw-TZ',{month:'long',year:'numeric'});
  paymentHistory.push({
    tid: id, month: histMonth, date: payDate,
    amount, method: t.payMethod, ref: verifiedRef,
    months, contractEnd: newEnd, isTopUp,
  });

  // ── SMS to tenant ─────────────────────────────────────────
  const newEndFmt = formatDateLong(newEnd);
  const smsMsg = isTopUp
    ? `✅ Malipo yako ya ${fmtMoney(amount)} yamethibitishwa. Mkataba wako umepanuliwa hadi ${newEndFmt} (miezi ${months} imeongezwa). — KodiSafe`
    : `✅ Malipo yako ya ${fmtMoney(amount)} yamethibitishwa. Mkataba wako unaanza leo na unaisha ${newEndFmt} (miezi ${months}). Karibu! — KodiSafe`;
  logSMS(id, smsMsg);

  addActivity(
    `✅ ${t.first} ${t.last} — ${fmtMoney(amount)} via ${t.payMethod} imethibitishwa · ` +
    `Miezi ${months} · Mkataba hadi ${newEndFmt}${notes ? ' · ' + notes : ''}`
  );

  closeModal('confirmPayModal');
  renderPayments('all');
  renderDashboard();
  updateNavBadges();

  // Show clear success message
  showToast(`✅ ${t.first} ${t.last} — Amelipa! Mkataba wa miezi ${months} hadi ${newEndFmt}`);
}

/** Manager rejects — tenant must pay again */
function rejectPayment(id) {
  const t = tenants.find(x => x.id === id);
  if (!t) return;
  const prevMethod = t.payMethod;
  t.status    = 'unpaid';
  t.payRef    = '';
  t.payAmount = null;
  t.payDate   = '';
  t.payMethod = '';
  logSMS(t.id, `❌ Ombi lako la malipo (${prevMethod}) lilikataliwa. Tafadhali wasiliana nasi. — KodiSafe`);
  addActivity(`❌ Msimamizi alikataa ombi la ${t.first} ${t.last} — ${t.unit}`);
  renderPayments('all');
  renderDashboard();
  updateNavBadges();
  showToast(`❌ Malipo ya ${t.first} ${t.last} yamekataliwa.`);
}

function rejectPaymentFromModal() {
  const id = parseInt(document.getElementById('cpm-tenant-id').value);
  closeModal('confirmPayModal');
  rejectPayment(id);
}

// ── Manager: Record Payment method hint ───────────────────────
function onManagerMethodChange() {
  const method    = document.getElementById('rp-method').value;
  const mpesaHint = document.getElementById('rp-mpesa-hint');
  const cashHint  = document.getElementById('rp-cash-hint');
  const refLabel  = document.getElementById('rp-ref-label');
  const refInput  = document.getElementById('rp-ref');
  const isMobile  = ['M-Pesa','Tigo Pesa','Airtel Money'].includes(method);
  mpesaHint.style.display = isMobile ? 'block' : 'none';
  cashHint.style.display  = method === 'Pesa Taslimu' ? 'block' : 'none';
  if (isMobile) {
    refLabel.textContent = `Transaction ID ya ${method}`;
    refInput.placeholder = 'Mfano: TAB1X2Y3Z4';
  } else if (method === 'Pesa Taslimu') {
    refLabel.textContent = 'Namba ya Risiti (Receipt Number)';
    refInput.placeholder = 'Mfano: RCPT-2026-001';
  } else {
    refLabel.textContent = 'Namba ya Kumbukumbu';
    refInput.placeholder = 'Mfano: REF-12345';
  }
}
