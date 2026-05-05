/**
 * KodiSafe — js/sms.js
 * SMS logging and tenant notification system.
 */

// ══════════════════════════════════
// SMS SYSTEM
// ══════════════════════════════════
let autoSMSTimer = null;

// ── Build 7-day reminder message ──
function buildReminderMsg(t) {
  // Calculate payment due date string
  const now = new Date();
  const dueDate = new Date(now.getFullYear(), now.getMonth(), t.day);
  if (dueDate < now) dueDate.setMonth(dueDate.getMonth() + 1);
  const dueDateStr = dueDate.toLocaleDateString('sw-TZ', { day: '2-digit', month: 'long', year: 'numeric' });
  return `Habari ${t.first} ${t.last},\n\nHuu ni ujumbe wa kiotomatiki kutoka kwa mfumo wa usimamizi wa KodiSafe.\n\nTunapenda kukutaarifu kuwa rekodi yako ya uaminifu wa malipo (Payment Trust History) imekuwa ya kuridhisha sana hadi sasa. Ili kuendelea kulinda hadhi yako kama 'Premium Tenant' na kuepuka mfumo kurekodi kuchelewa kwa malipo, tunakukumbusha kuwa mkataba wako unaisha tarehe ${dueDateStr}.`;
}

// ── Build overdue/late message ──
function buildOverdueMsg(t) {
  return `Habari ${t.first} ${t.last},\n\nUjumbe huu unatumwa kwako kufuatia mkataba wako wa pango ambao umekwisha muda wake (Expired).\n\nKama unavyojua, KodiSafe inazingatia sana rekodi ya uaminifu (Payment Integrity) ya kila mpangaji wetu ili kutoa kipaumbele cha huduma na mapendekezo ya baadaye. Hadi hivi sasa, mfumo wetu bado haujarekodi muamala wako wa mwezi huu, jambo linaloweza kuathiri 'Status' yako ndani ya jengo letu.\n\nTafadhali kamilisha malipo yako ya TZS ${Number(t.rent).toLocaleString()} ndani ya saa chache zijazo ili kusafisha rekodi yako na kurejesha hadhi yako ya 'Premium Tenant'.\n\nKama kuna changamoto yoyote, tafadhali wasiliana nasi kabla mfumo haujachukua hatua za kiutawala.\n\nManagement System Office.`;
}

function scheduleAutoSMS() {
  // Simulate auto-SMS for 7-day reminders every 30 seconds (demo mode)
  if (autoSMSTimer) clearInterval(autoSMSTimer);
  autoSMSTimer = setInterval(() => {
    // Send 7-day reminder to tenants whose payment day is ~7 days away and not yet paid
    const today = new Date();
    const upcoming = tenants.filter(t => {
      if (t.status === 'paid') return false;
      if (isCoveredByAdvance(t)) return false; // ← SKIP: already paid ahead
      const due = new Date(today.getFullYear(), today.getMonth(), t.day);
      if (due <= today) due.setMonth(due.getMonth() + 1);
      const diff = Math.ceil((due - today) / (1000 * 60 * 60 * 24));
      return diff <= 7;
    });
    if (upcoming.length > 0) {
      const t = upcoming[0];
      logSMS(t.id, buildReminderMsg(t), 'reminder');
      updateSMSDisplay();
    }
  }, 30000);
}

function triggerAllSMS() {
  // Filter: only send to tenants who are unpaid AND NOT covered by advance payment
  const unpaid = tenants.filter(t => t.status !== 'paid' && !isCoveredByAdvance(t));
  const skipped = tenants.filter(t => t.status !== 'paid' && isCoveredByAdvance(t));

  if (skipped.length > 0) {
    const names = skipped.map(t => `${t.first} ${t.last}`).join(', ');
    showToast(`ℹ️ Wamerukwa (Imelipwa Mbele): ${names}`);
    addActivity(`ℹ️ SMS hazikutumwa kwa ${skipped.length} wapangaji waliolipa mapema: ${names}`);
  }

  if (!unpaid.length) {
    if (!skipped.length) showToast('✅ Wapangaji wote wameshalipia!');
    return;
  }
  unpaid.forEach(t => {
    if (!isContractActive(t) && t.contractEnd) {
      logSMS(t.id, buildOverdueMsg(t), 'overdue');
    } else {
      logSMS(t.id, buildReminderMsg(t), 'reminder');
    }
  });
  updateSMSDisplay();
  showToast(`📲 SMS ${unpaid.length} zimetumwa — ujumbe kamili wa KodiSafe!`);
  addActivity(`📲 SMS za ukumbusho zimetumwa kwa wapangaji ${unpaid.length}`);
}

function sendSMSById(id) {
  const t = tenants.find(x => x.id === id);
  if (!t) return;
  // Guard: do not send SMS if tenant is covered by advance payment
  if (isCoveredByAdvance(t)) {
    const rem = advanceMonthsRemaining(t);
    showToast(`⚠️ ${t.first} ${t.last} amelipa mapema — Miezi ${rem} imebaki. SMS haijatumwa.`);
    return;
  }
  const msg = !isContractActive(t) && t.contractEnd ? buildOverdueMsg(t) : buildReminderMsg(t);
  const type = !isContractActive(t) && t.contractEnd ? 'overdue' : 'reminder';
  logSMS(id, msg, type);
  updateSMSDisplay();
  showToast(`📲 SMS imetumwa kwa ${t.first} ${t.last}!`);
}

function sendSMSToTenant() {
  sendSMSById(currentDetailId);
  openTenantDetail(currentDetailId);
}

function logSMS(tid, msg, type='reminder') {
  const now = new Date();
  const time = now.toLocaleTimeString('sw-TZ', { hour:'2-digit', minute:'2-digit' }) + ' · ' + now.toLocaleDateString('sw-TZ');
  smsLog.unshift({ tid, msg, type, time });
  updateNotifDot();
}

function updateSMSDisplay() {
  const logEl = document.getElementById('sms-log');
  if (!logEl) return;

  logEl.innerHTML = smsLog.length
    ? smsLog.map(s => {
        const t = tenants.find(x => x.id === s.tid);
        const name = t ? `${t.first} ${t.last} (${t.unit})` : `ID ${s.tid}`;
        const icon = s.type === 'overdue' ? '🚨' : '🔔';
        const label = s.type === 'overdue' ? 'Overdue' : 'Ukumbusho wa Siku 7';
        const borderColor = s.type === 'overdue' ? '#e57373' : 'var(--blue-light)';
        const bg = s.type === 'overdue' ? '#fff5f5' : 'var(--blue-soft)';
        // Show preview of first line only, expandable
        const preview = s.msg.split('\n')[0];
        const full = s.msg.replace(/\n/g, '<br>');
        const id = 'sms_' + Math.random().toString(36).slice(2);
        return `
          <div class="sms-item" style="padding:10px 0;border-bottom:1px solid var(--g100);">
            <div style="display:flex;align-items:center;gap:8px;margin-bottom:4px;">
              <span>${icon}</span>
              <span style="font-size:12px;font-weight:600;color:var(--blue);">${name}</span>
              <span style="font-size:10px;background:${bg};color:${s.type==='overdue'?'#c0392b':'var(--blue-mid)'};padding:2px 7px;border-radius:10px;">${label}</span>
              <span class="sms-time" style="margin-left:auto;">— ${s.time}</span>
            </div>
            <div style="font-size:12px;color:var(--g500);font-style:italic;padding-left:24px;">${preview}…</div>
            <button onclick="document.getElementById('${id}').style.display=document.getElementById('${id}').style.display==='none'?'block':'none'" style="font-size:11px;color:var(--blue-light);background:none;border:none;cursor:pointer;padding-left:24px;margin-top:3px;">Soma ujumbe wote ▾</button>
            <div id="${id}" style="display:none;margin-top:8px;padding:12px;background:${bg};border:1px solid ${borderColor};border-radius:9px;font-size:12px;line-height:1.8;color:var(--g700);white-space:pre-wrap;">${full}</div>
          </div>`;
      }).join('')
    : '<div class="empty"><div class="empty-icon">📨</div><div class="empty-text">Hakuna SMS zilizotumwa bado</div></div>';

  // Update reminder counts
  const overdueEl = document.getElementById('overdue-remind-count');
  if (overdueEl) overdueEl.textContent = tenants.filter(t => !isContractActive(t) && t.contractEnd).length;

  // Tenant SMS portals
  if (currentUser && currentUser.role === 'tenant') {
    const tSms = smsLog.filter(s => s.tid === currentUser.id);
    const tSmsEl = document.getElementById('tp-sms-log');
    if (tSmsEl) {
      tSmsEl.innerHTML = tSms.length
        ? tSms.map(s => {
            const icon = s.type === 'overdue' ? '🚨' : '🔔';
            const full = s.msg.replace(/\n/g, '<br>');
            const id = 'tsms_' + Math.random().toString(36).slice(2);
            return `
              <div class="sms-item" style="padding:10px 0;border-bottom:1px solid var(--g100);">
                <div style="display:flex;align-items:center;gap:6px;margin-bottom:6px;">
                  <span>${icon}</span>
                  <span class="sms-time">— ${s.time}</span>
                </div>
                <div style="font-size:12px;background:${s.type==='overdue'?'#fff5f5':'var(--blue-soft)'};border:1px solid ${s.type==='overdue'?'#e57373':'var(--blue-light)'};border-radius:9px;padding:12px;line-height:1.8;color:var(--g700);">${full}</div>
              </div>`;
          }).join('')
        : '<div class="empty"><div class="empty-icon">📭</div><div class="empty-text">Hakuna ujumbe bado</div></div>';
    }
  }
}

// ══════════════════════════════════
// TENANT PORTAL
// ══════════════════════════════════
