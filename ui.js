function launchApp() {
  document.getElementById('login-screen').style.display = 'none';
  document.getElementById('app').style.display = 'block';
  buildSidebar();
  updateNotifDot();
  if (currentUser.role === 'superadmin') {
    document.getElementById('topbar-cta').style.display = 'none';
    document.getElementById('search-wrap').style.display = 'none';
    renderSuperAdmin();
    showPage('superadmin');
  } else if (currentUser.role === 'manager') {
    renderDashboard();
    showPage('dashboard');
    document.getElementById('topbar-cta').style.display = 'flex';
    populateRentSelect();
    scheduleAutoSMS();
  } else {
    document.getElementById('topbar-cta').style.display = 'none';
    document.getElementById('search-wrap').style.display = 'none';
    renderTenantPortal();
    showPage('tenant-portal');
  }
}

// ══════════════════════════════════
// SIDEBAR
// ══════════════════════════════════
function buildSidebar() {
  const nav = document.getElementById('sidebar-nav');
  const user = currentUser;

  if (user.role === 'superadmin') {
    nav.innerHTML = `
      <div class="nav-section">
        <div class="nav-label">SuperAdmin</div>
        <button class="nav-item active" onclick="showPage('superadmin',this)">
          <svg class="nav-icon" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M10 1a4.5 4.5 0 00-4.5 4.5V9H5a2 2 0 00-2 2v6a2 2 0 002 2h10a2 2 0 002-2v-6a2 2 0 00-2-2h-.5V5.5A4.5 4.5 0 0010 1zm3 8V5.5a3 3 0 10-6 0V9h6z" clip-rule="evenodd"/></svg>
          Usimamizi wa Mfumo
        </button>
      </div>
    `;
  } else if (user.role === 'manager') {
    nav.innerHTML = `
      <div class="nav-section">
        <div class="nav-label">Dashibodi</div>
        <button class="nav-item active" onclick="showPage('dashboard',this)">
          <svg class="nav-icon" viewBox="0 0 20 20" fill="currentColor"><path d="M2 11l8-9 8 9v7a1 1 0 01-1 1h-5v-4H8v4H3a1 1 0 01-1-1v-7z"/></svg>
          Dashibodi
        </button>
        <button class="nav-item" onclick="showPage('tenants',this)">
          <svg class="nav-icon" viewBox="0 0 20 20" fill="currentColor"><path d="M10 10a4 4 0 100-8 4 4 0 000 8zm-7 8a7 7 0 1114 0H3z"/></svg>
          Wapangaji <span class="nav-badge" id="nav-tenant-count">${tenants.length}</span>
        </button>
        <button class="nav-item" onclick="showPage('payments',this)">
          <svg class="nav-icon" viewBox="0 0 20 20" fill="currentColor"><path d="M4 4a2 2 0 00-2 2v1h16V6a2 2 0 00-2-2H4zM2 9v7a2 2 0 002 2h12a2 2 0 002-2V9H2z"/></svg>
          Malipo ya Kodi <span class="nav-badge red" id="nav-overdue-count">${tenants.filter(t=>t.status==='unpaid').length}</span>
        </button>
        <button class="nav-item" onclick="showPage('reminders',this)">
          <svg class="nav-icon" viewBox="0 0 20 20" fill="currentColor"><path d="M10 2a6 6 0 00-6 6v3.586l-.707.707A1 1 0 004 14h12a1 1 0 00.707-1.707L16 11.586V8a6 6 0 00-6-6zm0 16a2 2 0 01-2-2h4a2 2 0 01-2 2z"/></svg>
          Vikumbusho vya SMS
        </button>
      </div>
      <div class="nav-section">
        <div class="nav-label">Ripoti & Mali</div>
        <button class="nav-item" onclick="showPage('reports',this)">
          <svg class="nav-icon" viewBox="0 0 20 20" fill="currentColor"><path d="M2 11a1 1 0 011-1h2a1 1 0 011 1v5H3a1 1 0 01-1-1v-4zm6-4a1 1 0 011-1h2a1 1 0 011 1v9H8V7zm6-3a1 1 0 011-1h2a1 1 0 011 1v12h-4V4z"/></svg>
          Ripoti za Fedha
        </button>
        <button class="nav-item" onclick="showPage('units',this)">
          <svg class="nav-icon" viewBox="0 0 20 20" fill="currentColor"><path d="M3 4a1 1 0 011-1h12a1 1 0 011 1v2H3V4zm0 4h14v8a1 1 0 01-1 1H4a1 1 0 01-1-1V8z"/></svg>
          Nyumba / Vyumba
        </button>
      </div>
    `;
  } else {
    const t = tenants.find(x => x.id === user.id);
    nav.innerHTML = `
      <div class="nav-section">
        <div class="nav-label">Akaunti Yangu</div>
        <button class="nav-item active" onclick="showPage('tenant-portal',this)">
          <svg class="nav-icon" viewBox="0 0 20 20" fill="currentColor"><path d="M10 10a4 4 0 100-8 4 4 0 000 8zm-7 8a7 7 0 1114 0H3z"/></svg>
          Portal Yangu
        </button>
      </div>
    `;
  }

  // User card
  const userCard = document.getElementById('sidebar-user');
  if (user.role === 'superadmin') {
    userCard.innerHTML = `<div class="user-avatar" style="background:#7c3aed;color:#fff;">SA</div><div><div class="user-name">Super Admin</div><div class="user-role">System Administrator</div></div>`;
  } else if (user.role === 'manager') {
    userCard.innerHTML = `<div class="user-avatar">KM</div><div><div class="user-name">Msimamizi</div><div class="user-role">Manager Account</div></div>`;
  } else {
    const t = tenants.find(x => x.id === user.id);
    userCard.innerHTML = `<div class="user-avatar">${initials(t)}</div><div><div class="user-name">${t.first} ${t.last}</div><div class="user-role">Mpangaji · ${t.unit}</div></div>`;
  }
}

// ══════════════════════════════════
// NAVIGATION
// ══════════════════════════════════
const pageMeta = {
  dashboard:['Dashibodi','Muhtasari wa Aprili 2026'],
  tenants:['Wapangaji','Orodha kamili ya wapangaji wote'],
  payments:['Malipo ya Kodi','Rekodi za malipo yote'],
  reminders:['Vikumbusho vya SMS','Mfumo wa ujumbe otomatiki'],
  reports:['Ripoti za Fedha','Uchambuzi wa mapato'],
  units:['Nyumba / Vyumba','Muhtasari wa mali'],
  'tenant-portal':['Portal Yangu','Taarifa za Kodi & Malipo'],
  superadmin:['🛡️ SuperAdmin Panel','Usimamizi wa Akaunti & Audit Log'],
};

function showPage(page, navBtn) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  const el = document.getElementById('page-' + page);
  if (el) el.classList.add('active');
  if (navBtn) navBtn.classList.add('active');
  else {
    const btn = document.querySelector(`.nav-item[onclick*="${page}"]`);
    if (btn) btn.classList.add('active');
  }
  const [title, sub] = pageMeta[page] || ['KodiSmart', ''];
  document.getElementById('page-title').textContent = title;
  document.getElementById('page-sub').textContent = sub;

  // Render on demand
  if (page === 'tenants') renderTenants('all');
  if (page === 'payments') renderPayments('all');
  if (page === 'reports') renderReports();
  if (page === 'units') renderUnits();
  if (page === 'superadmin') renderSuperAdmin();
}

// ══════════════════════════════════
// HELPERS
// ══════════════════════════════════
// initials → defined in utils.js
// fmtMoney → defined in utils.js
// statusBadge → defined in utils.js
// avClass → defined in utils.js

// ══════════════════════════════════
// DASHBOARD
// ══════════════════════════════════
/**
 * KodiSafe — js/ui.js
 * App launch, sidebar, page routing, dashboard, all render functions.
 */

function renderDashboard() {
  // ── Real calculations ─────────────────────────────────────
  const ALL_UNITS    = ['A1','A2','A3','A4','B1','B2','B3','B4','C1','C2','C3','D1','D2'];
  const totalRooms   = ALL_UNITS.length;
  const occupiedUnits = ALL_UNITS.filter(u => tenants.find(t => t.unit === u));
  const vacantCount  = totalRooms - occupiedUnits.length;

  const paid    = tenants.filter(t => t.status === 'paid');
  const late    = tenants.filter(t => t.status === 'unpaid');
  const pending = tenants.filter(t => t.status === 'unpaid');
  const unpaid  = tenants.filter(t => t.status === 'unpaid');
  const overdueAll = tenants.filter(t => t.status === 'unpaid' || t.status === 'unpaid');

  const totalPaid = paid.reduce((s,t) => s + t.rent, 0);
  const totalDebt = overdueAll.reduce((s,t) => s + t.rent, 0);
  const pct = tenants.length ? Math.round(paid.length / tenants.length * 100) : 0;

  const monthLabel = new Date().toLocaleDateString('sw-TZ', { month:'long', year:'numeric' });

  const expiringSoon = tenants.filter(t => isContractActive(t) && contractDaysRemaining(t) <= SMS_WARNING_DAYS);

  // ── Hero summary ──────────────────────────────────────────
  const heroEl = document.getElementById('hero-summary');
  if (heroEl) heroEl.textContent =
    `Wapangaji ${paid.length} kati ya ${tenants.length} wamelipa. ` +
    `Vyumba ${vacantCount} vipo tupu kati ya ${totalRooms}. ` +
    `Madeni ya ${fmtMoney(totalDebt)} hayajalipwa.`;

  const donutEl = document.getElementById('donut-pct');
  if (donutEl) donutEl.textContent = pct + '%';
  const paidCEl = document.getElementById('paid-count');
  if (paidCEl) paidCEl.textContent = paid.length;
  const unpaidCEl = document.getElementById('unpaid-count');
  if (unpaidCEl) unpaidCEl.textContent = late.length + pending.length + unpaid.length;

  // ── Stats cards ───────────────────────────────────────────
  document.getElementById('dash-stats').innerHTML = `
    <div class="stat-card">
      <div class="stat-icon">🏠</div>
      <div class="stat-label">Jumla Vyumba</div>
      <div class="stat-value">${totalRooms}</div>
      <div class="stat-change ${vacantCount > 0 ? 'dn' : 'up'}">
        ${vacantCount > 0 ? `${vacantCount} tupu · ${occupiedUnits.length} vikaliwa` : '✅ Vyumba vyote vikaliwa'}
      </div>
    </div>
    <div class="stat-card s-blue">
      <div class="stat-icon">👥</div>
      <div class="stat-label">Wapangaji</div>
      <div class="stat-value">${tenants.length}</div>
      <div class="stat-change">${paid.length} waliolipa · ${overdueAll.length} hawajalipia${pending.length ? ` · ${pending.length} wanangoja` : ''}</div>
    </div>
    <div class="stat-card s-green">
      <div class="stat-icon">💰</div>
      <div class="stat-label">Iliyokusanywa — ${monthLabel}</div>
      <div class="stat-value" style="font-size:19px;">${fmtMoney(totalPaid)}</div>
      <div class="stat-change up">▲ ${paid.length} wapangaji · ${pct}%</div>
    </div>
    <div class="stat-card s-red">
      <div class="stat-icon">⚠️</div>
      <div class="stat-label">Madeni</div>
      <div class="stat-value" style="font-size:19px;color:var(--rose);">${fmtMoney(totalDebt)}</div>
      <div class="stat-change dn">▼ ${overdueAll.length} hawajalipia${expiringSoon.length ? ` · ${expiringSoon.length} mkataba unakwisha` : ''}</div>
    </div>`;

  // ── Activity log ──────────────────────────────────────────
  const actEl = document.getElementById('activity-list');
  if (actEl) {
    if (activityLog.length) {
      actEl.innerHTML = activityLog.slice(0, 8).map(a => {
        const col = a.text.includes('amelipa') || a.text.includes('✅') ? 'green'
          : a.text.includes('❌') || a.text.includes('kata') ? 'red'
          : a.text.includes('⏳') || a.text.includes('📱') ? 'gold' : 'blue';
        return `<div class="activity-item"><div class="ac-dot ${col}"></div><div><div class="ac-text">${a.text}</div><div class="ac-time">${a.time}</div></div></div>`;
      }).join('');
    } else {
      actEl.innerHTML = paymentHistory.slice(-6).reverse().map(p => {
        const t = tenants.find(x => x.id === p.tid);
        if (!t) return '';
        return `<div class="activity-item"><div class="ac-dot green"></div><div>
          <div class="ac-text"><strong>${t.first} ${t.last}</strong> amelipa ${fmtMoney(p.amount)} via ${p.method} — Chumba ${t.unit} · Miezi ${p.months||1}</div>
          <div class="ac-time">${p.date}</div></div></div>`;
      }).join('') || '<div class="empty"><div class="empty-icon">📋</div><div class="empty-text">Hakuna shughuli bado</div></div>';
    }
  }

  // ── Vacant rooms ──────────────────────────────────────────
  const vacantEl = document.getElementById('vacant-rooms-list');
  if (vacantEl) {
    const vacantUnits = ALL_UNITS.filter(u => !tenants.find(t => t.unit === u));
    vacantEl.innerHTML = vacantUnits.length
      ? vacantUnits.map(u => `
          <div style="display:flex;align-items:center;justify-content:space-between;padding:9px 0;border-bottom:1px solid var(--border);">
            <div style="display:flex;align-items:center;gap:10px;">
              <div style="width:32px;height:32px;background:var(--surface);border:1.5px dashed var(--border-dk);border-radius:8px;display:flex;align-items:center;justify-content:center;font-size:14px;">🏠</div>
              <div>
                <div style="font-size:13px;font-weight:600;color:var(--navy);">Chumba ${u}</div>
                <div style="font-size:11px;color:var(--ink-lt);">Tupu — Inapatikana</div>
              </div>
            </div>
            <button class="btn btn-gold" style="font-size:11px;padding:5px 12px;"
              onclick="openModal('addTenantModal');document.getElementById('f-unit').value='${u}'">+ Mpangaji</button>
          </div>`).join('')
      : '<div class="empty"><div class="empty-icon">🎉</div><div class="empty-text">Vyumba vyote vikaliwa!</div></div>';
  }

  // ── Overdue list ──────────────────────────────────────────
  const overdueH = overdueAll.map(t => {
    const daysOverdue = t.contractEnd && !isContractActive(t)
      ? Math.floor((new Date() - new Date(t.contractEnd)) / 86400000) : 0;
    const dueDay = `Tarehe ${t.day} kila mwezi`;
    return `
      <div style="display:flex;align-items:center;gap:10px;padding:10px 0;border-bottom:1px solid var(--border);">
        <div class="av av-gold">${initials(t)}</div>
        <div style="flex:1;">
          <div style="font-size:13px;font-weight:600;color:var(--navy);">${t.first} ${t.last}</div>
          <div style="font-size:11px;color:var(--ink-lt);">Chumba ${t.unit} · ${dueDay}</div>
          ${daysOverdue > 0
            ? `<div style="font-size:11px;color:var(--rose);margin-top:2px;">⏰ Amechelewa siku ${daysOverdue}</div>`
            : `<div style="font-size:11px;color:var(--amber);margin-top:2px;">📋 Bado hajalipa</div>`}
        </div>
        <div style="text-align:right;">
          <div style="font-size:13px;font-weight:700;color:var(--rose);">${fmtMoney(t.rent)}</div>
          ${statusBadge(t.status)}
        </div>
      </div>`;
  }).join('');

  document.getElementById('overdue-list').innerHTML =
    (overdueAll.length ? overdueH : '<div class="empty"><div class="empty-icon">✅</div><div class="empty-text">Hakuna wadeni!</div></div>') + `
    <div style="padding-top:12px;border-top:1.5px dashed var(--border);margin-top:4px;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
        <span style="font-size:12px;color:var(--ink-lt);">Jumla madeni:</span>
        <strong style="color:var(--rose);font-family:'Syne',sans-serif;">${fmtMoney(totalDebt)}</strong>
      </div>
      <button class="btn btn-primary" style="width:100%;justify-content:center;font-size:13px;" onclick="triggerAllSMS()">📲 Tuma SMS kwa Wadeni (${overdueAll.length})</button>
    </div>`;

  // ── Expiring contracts ────────────────────────────────────
  const expiryEl = document.getElementById('expiry-warnings-list');
  if (expiryEl) {
    expiryEl.innerHTML = expiringSoon.length
      ? expiringSoon.map(t => {
          const days = contractDaysRemaining(t);
          return `
            <div style="display:flex;align-items:center;gap:10px;padding:9px 0;border-bottom:1px solid var(--border);">
              <div class="av" style="background:var(--amber-lt);color:var(--amber);">${initials(t)}</div>
              <div style="flex:1;">
                <div style="font-size:13px;font-weight:600;color:var(--navy);">${t.first} ${t.last} — ${t.unit}</div>
                <div style="font-size:11px;color:var(--amber);">⏰ Mkataba unaisha siku ${days} — ${formatDateLong(t.contractEnd)}</div>
              </div>
              <button class="btn btn-ghost" style="font-size:11px;padding:4px 10px;" onclick="sendSMSById(${t.id})">📲 SMS</button>
            </div>`;
        }).join('')
      : '<div class="empty"><div class="empty-icon">✅</div><div class="empty-text">Hakuna mikataba inayokwisha hivi karibuni</div></div>';
  }

  updateNavBadges();
}

// ══════════════════════════════════
// TENANTS
// ══════════════════════════════════
function renderTenants(filter) {
  let list = tenants;
  if (filter === 'paid')   list = tenants.filter(t => t.status === 'paid');
  else if (filter === 'unpaid') list = tenants.filter(t => t.status !== 'paid');
  else list = tenants; // 'all'
  const tbody = document.getElementById('tenants-tbody');
  if (!list.length) { tbody.innerHTML = '<tr><td colspan="7"><div class="empty"><div class="empty-icon">👥</div><div class="empty-text">Hakuna wapangaji katika kundi hili</div></div></td></tr>'; return; }
  tbody.innerHTML = list.map(t => `
    <tr onclick="openTenantDetail(${t.id})">
      <td><div style="display:flex;align-items:center;gap:10px;">
        <div class="av ${avClass(t.status)}">${initials(t)}</div>
        <div><div style="font-weight:600;color:var(--blue);font-size:13px;">${t.first} ${t.last}</div><div style="font-size:11px;color:var(--g500);">${t.email}</div></div>
      </div></td>
      <td><strong style="color:var(--blue);">${t.unit}</strong></td>
      <td>${fmtMoney(t.rent)}</td>
      <td>Tarehe ${t.day} kila mwezi</td>
      <td>${statusBadge(t.status)}${advanceBadge(t)}</td>
      <td style="font-size:11px;color:var(--g500);">${t.start} – ${t.end}</td>
      <td>
        <div style="display:flex;gap:5px;" onclick="event.stopPropagation()">
          <button class="btn btn-ghost" style="font-size:11px;padding:4px 10px;" onclick="openEditTenant(${t.id})">✏️</button>
          <button class="btn btn-ghost" style="font-size:11px;padding:4px 10px;" onclick="sendSMSById(${t.id})">📲</button>
          <button class="btn btn-danger" style="font-size:11px;padding:4px 10px;" onclick="promptDelete(${t.id})">🗑️</button>
        </div>
      </td>
    </tr>
  `).join('');
}

function filterTenants(btn) {
  document.querySelectorAll('#page-tenants .f-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  renderTenants(btn.dataset.filter);
}

// ══════════════════════════════════
// PAYMENTS
// ══════════════════════════════════
// ══════════════════════════════════
// PAYMENTS PAGE
// ══════════════════════════════════

// Current selected month/year for filtering (default = current month)
let paymentsFilterMonth = new Date().getMonth();   // 0-11
let paymentsFilterYear  = new Date().getFullYear(); // e.g. 2026
let paymentsFilterStatus = 'all';

function renderPayments(filter) {
  if (filter) paymentsFilterStatus = filter;

  // ── Month selector ──────────────────────────────────────────
  const monthNames = ['Januari','Februari','Machi','Aprili','Mei','Juni',
                      'Julai','Agosti','Septemba','Oktoba','Novemba','Desemba'];
  const selEl = document.getElementById('payments-month-select');
  if (selEl) {
    // Build last 12 months + next 3 months options
    let opts = '';
    for (let i = -11; i <= 3; i++) {
      const d = new Date(new Date().getFullYear(), new Date().getMonth() + i, 1);
      const m = d.getMonth(); const y = d.getFullYear();
      const sel = (m === paymentsFilterMonth && y === paymentsFilterYear) ? 'selected' : '';
      opts += `<option value="${m}_${y}" ${sel}>${monthNames[m]} ${y}</option>`;
    }
    selEl.innerHTML = opts;
  }

  const selMonth = paymentsFilterMonth;
  const selYear  = paymentsFilterYear;
  const monthLabel = `${monthNames[selMonth]} ${selYear}`;

  // ── Determine each tenant's status FOR the selected month ───
  // A tenant "paid" for a month if their contract covered that month
  function contractCoveredMonth(t, month, year) {
    if (!t.contractStart || !t.contractEnd) return false;
    const mStart = new Date(t.contractStart);
    const mEnd   = new Date(t.contractEnd);
    const mFirst = new Date(year, month, 1);
    const mLast  = new Date(year, month + 1, 0);
    return mStart <= mLast && mEnd >= mFirst;
  }

  // Was payment date within the selected month?
  function paidInMonth(t, month, year) {
    if (!t.payDate) return false;
    const d = new Date(t.payDate);
    return !isNaN(d) && d.getMonth() === month && d.getFullYear() === year;
  }

  // Get monthly payment records from history for selected month
  function histForMonth(month, year) {
    return paymentHistory.filter(p => {
      const d = new Date(p.date);
      return !isNaN(d) && d.getMonth() === month && d.getFullYear() === year;
    });
  }

  const monthHistory = histForMonth(selMonth, selYear);
  const today = new Date();
  const isCurrentMonth = (selMonth === today.getMonth() && selYear === today.getFullYear());
  const isFuture = new Date(selYear, selMonth, 1) > today;

  // Build per-tenant monthly status
  const tenantMonthRows = tenants.map(t => {
    const coveredByContract = contractCoveredMonth(t, selMonth, selYear);
    const histEntry = monthHistory.find(p => p.tid === t.id);
    const directPaid = paidInMonth(t, selMonth, selYear);

    let monthStatus, daysOverdue = 0, expectedPayDate = null;

    if (histEntry || (coveredByContract && (directPaid || t.status === 'paid'))) {
      monthStatus = 'paid';
    } else if (t.status === 'unpaid' && isCurrentMonth) {
      monthStatus = 'pending';
    } else if (isFuture) {
      monthStatus = 'future';
    } else {
      // Calculate expected payment date and days overdue
      const dueDate = new Date(selYear, selMonth, t.day || 1);
      expectedPayDate = dueDate;
      if (today > dueDate) {
        daysOverdue = Math.floor((today - dueDate) / 86400000);
        monthStatus = 'overdue';
      } else {
        monthStatus = 'unpaid';
      }
    }

    return { t, monthStatus, daysOverdue, expectedPayDate, histEntry };
  });

  // ── Filter by status tab ─────────────────────────────────────
  let filtered = tenantMonthRows;
  if (paymentsFilterStatus === 'paid')    filtered = tenantMonthRows.filter(r => r.monthStatus === 'paid');
  if (paymentsFilterStatus === 'unpaid')    filtered = tenantMonthRows.filter(r => r.monthStatus === 'overdue');
  if (paymentsFilterStatus === 'unpaid')  filtered = tenantMonthRows.filter(r => r.monthStatus === 'unpaid');
  if (paymentsFilterStatus === 'unpaid') filtered = tenantMonthRows.filter(r => r.monthStatus === 'unpaid');

  // ── Stats ────────────────────────────────────────────────────
  const paidRows    = tenantMonthRows.filter(r => r.monthStatus === 'paid');
  const overdueRows = tenantMonthRows.filter(r => r.monthStatus === 'overdue');
  const pendingRows = tenantMonthRows.filter(r => r.monthStatus === 'unpaid');
  const totalPaid   = paidRows.reduce((s, r) => s + (r.histEntry?.amount || r.t.rent), 0);
  const totalDebt   = overdueRows.reduce((s, r) => s + r.t.rent, 0);
  const collRate    = tenants.length ? Math.round(paidRows.length / tenants.length * 100) : 0;

  document.getElementById('pay-stats').innerHTML = `
    <div class="stat-card s-green">
      <div class="stat-label">Waliolipa — ${monthLabel}</div>
      <div class="stat-value" style="color:var(--success);">${paidRows.length}</div>
      <div class="stat-change up">${fmtMoney(totalPaid)}</div>
    </div>
    <div class="stat-card s-red">
      <div class="stat-label">Wamechelewa — ${monthLabel}</div>
      <div class="stat-value" style="color:var(--danger);">${overdueRows.length}</div>
      <div class="stat-change dn">${fmtMoney(totalDebt)} madeni</div>
    </div>
    <div class="stat-card" style="border-left:4px solid #f59e0b;">
      <div class="stat-label">Inasubiri Uthibitisho</div>
      <div class="stat-value" style="color:#b45309;">${pendingRows.length}</div>
      <div class="stat-change" style="color:#b45309;">⏳ Angalia chini</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">Ukusanyaji</div>
      <div class="stat-value">${collRate}%</div>
      <div class="progress-bar"><div class="progress-fill" style="width:${collRate}%"></div></div>
    </div>`;

  // ── Pending confirmation banner ───────────────────────────────
  const pendingTenants = tenants.filter(t => t.status === 'unpaid');
  const pendingAlert = pendingTenants.length ? `
    <tr><td colspan="8" style="padding:0 0 10px 0;border:none;">
      <div style="background:#fffbeb;border:2px solid #f59e0b;border-radius:10px;padding:12px 16px;">
        <div style="font-size:12px;font-weight:700;color:#b45309;margin-bottom:8px;">
          ⏳ MALIPO YANAYOSUBIRI UTHIBITISHO WAKO (${pendingTenants.length})
        </div>
        ${pendingTenants.map(t => `
          <div style="display:flex;align-items:center;gap:10px;background:#fff;border:1px solid #fcd34d;border-radius:8px;padding:10px 12px;margin-bottom:6px;">
            <div class="av" style="background:#fef3c7;color:#b45309;">${initials(t)}</div>
            <div style="flex:1;">
              <div style="font-size:13px;font-weight:600;color:var(--blue);">${t.first} ${t.last} — ${t.unit}</div>
              <div style="font-size:11px;color:var(--g500);">
                ${t.payMethod === 'M-Pesa' ? '📱 M-Pesa' : '💵 Pesa Taslimu'} ·
                Ref: <strong style="color:#b45309;">${t.payRef || '—'}</strong> ·
                ${fmtMoney(t.rent)} · ${t.payDate || '—'}
              </div>
            </div>
            <button class="btn btn-gold" style="font-size:12px;padding:6px 14px;white-space:nowrap;"
              onclick="openConfirmPaymentModal(${t.id})">✅ Thibitisha</button>
            <button class="btn btn-ghost" style="font-size:12px;padding:6px 10px;color:var(--danger);"
              onclick="rejectPayment(${t.id})" title="Kataa">✕</button>
          </div>`).join('')}
      </div>
    </td></tr>` : '';

  // ── Main table rows ───────────────────────────────────────────
  const tbody = document.getElementById('payments-tbody');
  tbody.innerHTML = pendingAlert + filtered.map(({ t, monthStatus, daysOverdue, expectedPayDate, histEntry }) => {

    // Status cell
    let statusCell = '';
    if (monthStatus === 'paid') {
      statusCell = '<span class="badge b-paid"><span class="b-dot"></span> Imelipwa</span>';
    } else if (monthStatus === 'unpaid') {
      statusCell = '<span class="badge b-unpaid"><span class="b-dot"></span> Hajalipa</span>';
    } else if (monthStatus === 'overdue') {
      statusCell = `<span class="badge b-unpaid"><span class="b-dot"></span> Hajalipa</span>`;
    } else if (monthStatus === 'future') {
      statusCell = '<span class="badge" style="background:#f3f4f6;color:#6b7280;">Mwezi Ujao</span>';
    } else {
      statusCell = '<span class="badge b-unpaid"><span class="b-dot"></span> Hajalipa</span>';
    }

    // Due / overdue info — this is the KEY new feature
    let dueInfo = '';
    if (monthStatus === 'overdue') {
      const dueDateStr = expectedPayDate
        ? expectedPayDate.toLocaleDateString('sw-TZ', { day:'numeric', month:'long', year:'numeric' })
        : '—';
      dueInfo = `
        <div style="margin-top:4px;">
          <div style="font-size:11px;color:var(--danger);font-weight:600;">
            📅 Alipaswa kulipa: ${dueDateStr}
          </div>
          <div style="font-size:11px;color:var(--danger);">
            ⏰ Amechelewa siku <strong>${daysOverdue}</strong>
          </div>
        </div>`;
    } else if (monthStatus === 'unpaid' && expectedPayDate) {
      const dueDateStr = expectedPayDate.toLocaleDateString('sw-TZ', { day:'numeric', month:'long', year:'numeric' });
      dueInfo = `
        <div style="font-size:11px;color:#b45309;margin-top:4px;">
          📅 Analipaswa kulipa: ${dueDateStr}
        </div>`;
    }

    // Contract info
    const contractInfo = t.contractEnd
      ? `<div style="font-size:10px;color:${isContractActive(t)?'#2e7d32':'var(--danger)'};margin-top:2px;">
          📄 Mkataba ${isContractActive(t)?'hadi':'uliisha'}: ${formatDateLong(t.contractEnd)}
         </div>`
      : '<div style="font-size:10px;color:var(--g400);margin-top:2px;">📋 Bado hana mkataba</div>';

    // Amount shown
    const amount = histEntry ? fmtMoney(histEntry.amount) : (monthStatus === 'paid' ? fmtMoney(t.rent) : '—');
    const method = histEntry ? histEntry.method : (monthStatus === 'paid' ? (t.payMethod || '—') : '—');
    const ref    = histEntry ? histEntry.ref    : (monthStatus === 'paid' ? (t.payRef || '—') : '—');

    return `
      <tr style="${monthStatus==='overdue'?'background:#fff5f5;':''}${monthStatus==='pending'?'background:#fffbeb;':''}">
        <td>
          <div style="display:flex;align-items:center;gap:9px;">
            <div class="av ${avClass(t.status)}">${initials(t)}</div>
            <div>
              <div style="font-weight:600;font-size:13px;color:var(--blue);">${t.first} ${t.last}</div>
              <div style="font-size:11px;color:var(--g500);">📞 ${t.phone}</div>
            </div>
          </div>
        </td>
        <td><strong style="color:var(--blue);">${t.unit}</strong></td>
        <td>
          <div style="font-weight:600;">${fmtMoney(t.rent)}<span style="font-size:10px;color:var(--g400);">/mwezi</span></div>
          <div style="font-size:10px;color:var(--g400);">Siku ya ${t.day} kila mwezi</div>
        </td>
        <td>${statusCell}${dueInfo}</td>
        <td style="font-size:12px;">${amount}</td>
        <td style="font-size:12px;">
          ${method !== '—' ? `<span class="badge b-blue" style="font-size:10px;">${method}</span>` : '—'}
          ${ref !== '—' ? `<div style="font-size:10px;color:var(--g500);margin-top:2px;">Ref: ${ref}</div>` : ''}
        </td>
        <td>${contractInfo}</td>
        <td>
          ${monthStatus === 'paid'
            ? '<span style="font-size:11px;color:var(--g400);">✓ Imethibitishwa</span>'
            : `<button class="btn btn-ghost" style="font-size:11px;padding:4px 10px;"
                 onclick="openConfirmPaymentModal(${t.id})">💰 Rekodi</button>`
          }
        </td>
      </tr>`;
  }).join('');
}

function onPaymentsMonthChange(sel) {
  const parts = sel.value.split('_');
  paymentsFilterMonth = parseInt(parts[0]);
  paymentsFilterYear  = parseInt(parts[1]);
  renderPayments();
}

function filterPayments(btn) {
  document.querySelectorAll('#page-payments .f-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  renderPayments(btn.dataset.filter);
}

function quickMarkPaid(id) {
  const t = tenants.find(x => x.id === id);
  t.status  = 'paid';
  t.payDate = new Date().toLocaleDateString('sw-TZ',{day:'2-digit',month:'short',year:'numeric'});
  t.payMethod = 'Pesa Taslimu';
  t.payRef    = '';
  renderPayments();
  renderDashboard();
  updateNavBadges();
  showToast(`✅ ${t.first} ${t.last} amesajiliwa kulipa kodi!`);
  addActivity(`✅ ${t.first} ${t.last} amelipa kodi — ${fmtMoney(t.rent)} — ${t.unit}`);
}

// ══════════════════════════════════
// REPORTS PAGE
// ══════════════════════════════════

let reportMonth = new Date().getMonth();
let reportYear  = new Date().getFullYear();

function renderReports() {
  const monthNames = ['Januari','Februari','Machi','Aprili','Mei','Juni',
                      'Julai','Agosti','Septemba','Oktoba','Novemba','Desemba'];

  // ── Month picker ─────────────────────────────────────────────
  const selEl = document.getElementById('report-month-select');
  if (selEl) {
    let opts = '';
    for (let i = -11; i <= 3; i++) {
      const d = new Date(new Date().getFullYear(), new Date().getMonth() + i, 1);
      const m = d.getMonth(); const y = d.getFullYear();
      const sel = (m === reportMonth && y === reportYear) ? 'selected' : '';
      opts += `<option value="${m}_${y}" ${sel}>${monthNames[m]} ${y}</option>`;
    }
    selEl.innerHTML = opts;
  }

  const monthLabel = `${monthNames[reportMonth]} ${reportYear}`;

  // ── Get payments for this month from history ─────────────────
  const monthHist = paymentHistory.filter(p => {
    const d = new Date(p.date);
    return !isNaN(d) && d.getMonth() === reportMonth && d.getFullYear() === reportYear;
  });

  // Also include tenants whose contract was paid in this month directly
  const paidThisMonth = tenants.filter(t => {
    const d = new Date(t.payDate);
    return !isNaN(d) && d.getMonth() === reportMonth && d.getFullYear() === reportYear;
  });

  const totalCollected = monthHist.reduce((s, p) => s + p.amount, 0)
    || paidThisMonth.reduce((s, t) => s + t.rent, 0);

  // Overdue this month = contract expired + no recent payment
  const overdueThisMonth = tenants.filter(t => {
    const dueDate = new Date(reportYear, reportMonth, t.day || 1);
    const today   = new Date();
    if (new Date(reportYear, reportMonth + 1, 0) > today) return false; // future month
    const paid = monthHist.find(p => p.tid === t.id) || paidThisMonth.find(p => p.id === t.id);
    return !paid && dueDate < today;
  });

  const totalDebt  = overdueThisMonth.reduce((s, t) => s + t.rent, 0);
  const collRate   = tenants.length ? Math.round((monthHist.length || paidThisMonth.length) / tenants.length * 100) : 0;
  const projected  = tenants.reduce((s, t) => s + t.rent, 0);

  // ── Stats cards ───────────────────────────────────────────────
  document.getElementById('report-stats').innerHTML = `
    <div class="stat-card s-green">
      <div class="stat-label">Iliyokusanywa</div>
      <div class="stat-value" style="font-size:19px;">${fmtMoney(totalCollected)}</div>
      <div class="stat-change up">▲ ${monthLabel}</div>
    </div>
    <div class="stat-card s-red">
      <div class="stat-label">Madeni</div>
      <div class="stat-value" style="font-size:19px;color:var(--danger);">${fmtMoney(totalDebt)}</div>
      <div class="stat-change dn">${overdueThisMonth.length} wapangaji</div>
    </div>
    <div class="stat-card s-blue">
      <div class="stat-label">Inayotarajiwa</div>
      <div class="stat-value" style="font-size:19px;">${fmtMoney(projected)}</div>
      <div class="stat-change">Kodi zote ${monthLabel}</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">Ukusanyaji</div>
      <div class="stat-value">${collRate}%</div>
      <div class="progress-bar"><div class="progress-fill" style="width:${collRate}%"></div></div>
    </div>`;

  // ── Per-tenant table ──────────────────────────────────────────
  const rows = tenants.map(t => {
    const hist = monthHist.find(p => p.tid === t.id);
    const directPaid = paidThisMonth.find(p => p.id === t.id);
    const paid = !!(hist || directPaid);

    const dueDate = new Date(reportYear, reportMonth, t.day || 1);
    const today   = new Date();
    const isPast  = dueDate < today;
    const daysOverdue = paid ? 0 : (isPast ? Math.floor((today - dueDate) / 86400000) : 0);

    const dueDateStr = dueDate.toLocaleDateString('sw-TZ', { day:'numeric', month:'short', year:'numeric' });

    return `
      <div style="display:flex;align-items:center;gap:10px;padding:11px 0;border-bottom:1px solid var(--g100);
           background:${!paid && isPast ? '#fff5f5' : 'transparent'};border-radius:6px;padding:10px 8px;">
        <div class="av ${paid ? 'av-blue' : 'av-gold'}">${initials(t)}</div>
        <div style="flex:1;">
          <div style="font-size:13px;font-weight:600;color:var(--blue);">${t.first} ${t.last}</div>
          <div style="font-size:11px;color:var(--g500);">
            Chumba ${t.unit} ·
            ${paid
              ? `Imelipwa ${hist ? formatDateLong(hist.date) : (t.payDate || '')}`
              : isPast
                ? `<span style="color:var(--danger);">📅 Alipaswa kulipa ${dueDateStr} — Amechelewa siku ${daysOverdue}</span>`
                : `📅 Analipaswa kulipa ${dueDateStr}`
            }
          </div>
          ${t.contractEnd ? `<div style="font-size:10px;color:${isContractActive(t)?'#2e7d32':'var(--danger)'};margin-top:2px;">
            📄 Mkataba ${isContractActive(t)?'hadi':'uliisha'} ${formatDateLong(t.contractEnd)}</div>` : ''}
        </div>
        <div style="text-align:right;">
          <div style="font-size:13px;font-weight:700;color:${paid?'var(--success)':'var(--danger)'};">
            ${paid ? fmtMoney(hist?.amount || t.rent) : fmtMoney(t.rent)}
          </div>
          <div style="margin-top:4px;">
            ${paid
              ? '<span class="badge b-paid" style="font-size:10px;">✓ Imelipwa</span>'
              : isPast
                ? '<span class="badge b-unpaid" style="font-size:10px;">⚠ Hajalipa</span>'
                : '<span class="badge b-unpaid" style="font-size:10px;">Bado</span>'
            }
          </div>
        </div>
      </div>`;
  }).join('');

  const totalRow = `
    <div style="border-top:2px solid var(--g200);padding-top:12px;margin-top:8px;
         display:flex;justify-content:space-between;align-items:center;">
      <strong style="font-size:13px;color:var(--g700);">Jumla Iliyokusanywa — ${monthLabel}</strong>
      <strong style="font-size:18px;color:var(--success);font-family:'Playfair Display',serif;">
        ${fmtMoney(totalCollected)}
      </strong>
    </div>`;

  document.getElementById('report-table').innerHTML = rows + totalRow;

  // ── Block progress ────────────────────────────────────────────
  const blocks = { A:{paid:0,total:0}, B:{paid:0,total:0}, C:{paid:0,total:0}, D:{paid:0,total:0} };
  tenants.forEach(t => {
    const b = t.unit[0];
    if (!blocks[b]) return;
    blocks[b].total++;
    const hist = monthHist.find(p => p.tid === t.id);
    const direct = paidThisMonth.find(p => p.id === t.id);
    if (hist || direct) blocks[b].paid++;
  });
  document.getElementById('block-progress').innerHTML = Object.entries(blocks).map(([b, v]) => {
    const p = v.total ? Math.round(v.paid / v.total * 100) : 0;
    return `
      <div style="margin-bottom:14px;">
        <div style="display:flex;justify-content:space-between;margin-bottom:4px;">
          <span style="font-size:13px;font-weight:600;color:var(--blue);">Block ${b} (${v.paid}/${v.total})</span>
          <span style="font-size:12px;color:var(--g500);">${p}%</span>
        </div>
        <div class="progress-bar">
          <div class="progress-fill ${p===100?'green-fill':''}" style="width:${p}%"></div>
        </div>
      </div>`;
  }).join('');
}

function onReportMonthChange(sel) {
  const parts = sel.value.split('_');
  reportMonth = parseInt(parts[0]);
  reportYear  = parseInt(parts[1]);
  renderReports();
}

function renderUnits() {
  const allUnits = ['A1','A2','A3','A4','B1','B2','B3','B4','C1','C2','C3','D1','D2'];
  const html = allUnits.map(u => {
    const t = tenants.find(x => x.unit === u);
    if (!t) return `
      <div class="card" style="border:2px dashed var(--g300);background:var(--g50);box-shadow:none;">
        <div class="card-body"><div class="empty">
          <div class="empty-icon">🏠</div>
          <div class="empty-text" style="font-weight:700;color:var(--blue);">Chumba ${u}</div>
          <div style="font-size:12px;color:var(--g500);margin-top:3px;">Tupu — Inapatikana</div>
          <button class="btn btn-gold" style="margin-top:10px;font-size:12px;" onclick="openModal('addTenantModal');document.getElementById('f-unit').value='${u}'">+ Mpangaji</button>
        </div></div>
      </div>`;
    const color = t.status === 'paid' ? 'var(--success)' : t.status === 'unpaid' ? 'var(--danger)' : 'var(--warning)';
    return `
      <div class="card" style="border-top:3px solid ${color};cursor:pointer;" onclick="openTenantDetail(${t.id})">
        <div class="card-body">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:10px;">
            <div><div style="font-size:18px;font-weight:700;color:var(--blue);font-family:'Playfair Display',serif;">Chumba ${u}</div><div style="font-size:11px;color:var(--g500);">${t.first} ${t.last}</div></div>
            ${statusBadge(t.status)}
          </div>
          <div style="display:flex;justify-content:space-between;font-size:12px;color:var(--g500);">
            <span>Kodi</span><strong style="color:var(--blue);">${fmtMoney(t.rent)}</strong>
          </div>
          <div style="display:flex;justify-content:space-between;font-size:12px;color:var(--g500);margin-top:4px;">
            <span>Tarehe ya Kulipa</span><span>${t.day} kila mwezi</span>
          </div>
          <div class="progress-bar"><div class="progress-fill ${t.status==='paid'?'green-fill':''}" style="width:${t.status==='paid'?100:0}%"></div></div>
        </div>
      </div>`;
  }).join('');
  document.getElementById('units-grid').innerHTML = html;
}

// ══════════════════════════════════
// TENANT DETAIL (Manager View)
// ══════════════════════════════════
function openTenantDetail(id) {
  currentDetailId = id;
  const t = tenants.find(x => x.id === id);
  document.getElementById('d-av').textContent = initials(t);
  document.getElementById('d-name').textContent = `${t.first} ${t.last}`;
  document.getElementById('d-sub').textContent = `Chumba ${t.unit} · ${t.email}`;
  document.getElementById('d-status-dot').style.background = t.status === 'paid' ? 'var(--success)' : t.status === 'unpaid' ? 'var(--danger)' : 'var(--warning)';
  document.getElementById('d-phone').textContent = t.phone;
  document.getElementById('d-email').textContent = t.email;
  document.getElementById('d-unit').textContent = t.unit;
  document.getElementById('d-rent').textContent = fmtMoney(t.rent);
  document.getElementById('d-day').textContent = `Tarehe ${t.day} kila mwezi`;
  document.getElementById('d-status-badge').innerHTML = statusBadge(t.status) + advanceBadge(t);
  document.getElementById('d-start').textContent = t.start;
  document.getElementById('d-end').textContent = t.end;
  if (t.notes) { document.getElementById('d-notes-row').style.display='block'; document.getElementById('d-notes').textContent = t.notes; }
  else { document.getElementById('d-notes-row').style.display='none'; }

  // Payment history tab
  const hist = paymentHistory.filter(p => p.tid === id);
  let histHTML = '';
  if (t.payDate) histHTML += `<div class="pay-row"><div class="pay-month">Aprili 2026</div><div class="pay-date">${t.payDate}</div><div class="pay-amount">${fmtMoney(t.rent)}</div><div class="pay-method">${t.payMethod||''}</div><span class="badge b-paid">✓</span></div>`;
  histHTML += hist.map(p => `<div class="pay-row"><div class="pay-month">${p.month}</div><div class="pay-date">${p.date}</div><div class="pay-amount">${fmtMoney(p.amount)}</div><div class="pay-method">${p.method}</div><span class="badge b-paid">✓</span></div>`).join('');
  if (!histHTML) histHTML = '<div class="empty"><div class="empty-icon">📋</div><div class="empty-text">Hakuna rekodi za malipo</div></div>';
  document.getElementById('dt-pay').innerHTML = histHTML;

  // SMS log for this tenant
  const tSms = smsLog.filter(s => s.tid === id);
  document.getElementById('d-sms-log').innerHTML = tSms.length
    ? tSms.map(s => `<div class="sms-item">📲 ${s.msg} <span class="sms-time">— ${s.time}</span></div>`).join('')
    : '<div class="empty"><div class="empty-icon">📭</div><div class="empty-text">Hakuna SMS zilizotumwa</div></div>';

  switchDTab(document.querySelector('#tenantDetailModal .tab'), 'dt-info');
  openModal('tenantDetailModal');
}

function editCurrentTenant() { closeModal('tenantDetailModal'); openEditTenant(currentDetailId); }
function deleteCurrentTenant() { closeModal('tenantDetailModal'); promptDelete(currentDetailId); }

function switchDTab(btn, tabId) {
  document.querySelectorAll('#tenantDetailModal .tab').forEach(t => t.classList.remove('active'));
  btn.classList.add('active');
  ['dt-info','dt-pay','dt-sms'].forEach(id => { const el=document.getElementById(id); if(el) el.style.display='none'; });
  document.getElementById(tabId).style.display = 'block';
}

// ══════════════════════════════════
// TENANT PORTAL
// ══════════════════════════════════
function renderTenantPortal() {
  const t = tenants.find(x => x.id === currentUser.id);
  if (!t) return;

  // ── Header info ───────────────────────────────────────────
  document.getElementById('tp-avatar').textContent     = initials(t);
  document.getElementById('tp-name').textContent       = `${t.first} ${t.last}`;
  document.getElementById('tp-unit-phone').textContent = `Chumba ${t.unit} · ${t.phone}`;
  document.getElementById('tp-unit').textContent       = t.unit;
  document.getElementById('tp-rent').textContent       = fmtMoney(t.rent);
  document.getElementById('tp-rent-amount').textContent= fmtMoney(t.rent);
  document.getElementById('tp-day').textContent        = `Tarehe ${t.day} kila mwezi`;
  document.getElementById('tp-status').innerHTML       = statusBadge(t.status) + contractBadge(t);
  document.getElementById('tp-status-badge').innerHTML = statusBadge(t.status) + contractBadge(t);

  // ── Contract dates ────────────────────────────────────────
  const startEl = document.getElementById('tp-start');
  const endEl   = document.getElementById('tp-end');
  if (startEl) startEl.textContent = t.contractStart ? formatDateLong(t.contractStart) : 'Bado hajalipa';
  if (endEl)   endEl.textContent   = t.contractEnd   ? formatDateLong(t.contractEnd)   : '—';

  const dueDayEl = document.getElementById('tp-due-day');
  if (dueDayEl) dueDayEl.textContent = `Tarehe ${t.day}`;

  // ── Contract info card (always visible) ──────────────────
  const contractCard = document.getElementById('tp-contract-card');
  if (contractCard) {
    if (t.contractEnd) {
      const days    = contractDaysRemaining(t);
      const active  = isContractActive(t);
      const months  = t.monthsCovered || 0;
      const warning = active && days <= SMS_WARNING_DAYS;
      const expired = !active && t.contractEnd;

      contractCard.style.display = 'block';
      contractCard.innerHTML = `
        <div style="background:${expired?'linear-gradient(135deg,#dc2626,#ef4444)':warning?'linear-gradient(135deg,#b45309,#f59e0b)':'linear-gradient(135deg,#1565c0,#1976d2)'};
             border-radius:14px 14px 0 0;padding:16px 20px;color:#fff;">
          <div style="font-size:11px;opacity:0.8;text-transform:uppercase;letter-spacing:1px;margin-bottom:4px;">
            ${expired?'⚠️ Mkataba Umekwisha':warning?'⏰ Mkataba Unakwisha Hivi Karibuni':'📄 Mkataba Wako wa Sasa'}
          </div>
          <div style="display:flex;align-items:center;justify-content:space-between;">
            <div>
              <div style="font-size:22px;font-weight:800;font-family:'Playfair Display',serif;">
                ${expired?'Umekwisha':warning?`Siku ${days} Zimebaki`:`Miezi ${contractMonthsRemaining(t)} Zimebaki`}
              </div>
              <div style="font-size:12px;opacity:0.85;margin-top:3px;">
                ${t.contractStart?`Ilianza: ${formatDateLong(t.contractStart)}`:''} 
                ${t.contractEnd?`· Inaisha: ${formatDateLong(t.contractEnd)}`:''}
              </div>
            </div>
            <div style="text-align:right;">
              <div style="font-size:11px;opacity:0.8;">Jumla Miezi Iliyolipwa</div>
              <div style="font-size:28px;font-weight:800;">${months}</div>
            </div>
          </div>
        </div>
        <div style="background:${expired?'#fef2f2':warning?'#fffbeb':'#f0f7ff'};
             border:2px solid ${expired?'#fca5a5':warning?'#fcd34d':'#bfdbfe'};
             border-top:none;border-radius:0 0 14px 14px;padding:14px 18px;">
          ${expired ? `
            <div style="font-size:13px;color:#dc2626;font-weight:600;margin-bottom:10px;">
              Mkataba wako uliisha. Lipa haraka ili kuendelea kuishi hapa.
            </div>
            <div style="font-size:11px;color:#b45309;">
              📱 SMS ya onyo imetumwa. Wasiliana na Msimamizi: <strong>+255 700 000 000</strong>
            </div>
          ` : warning ? `
            <div style="font-size:13px;color:#b45309;font-weight:600;margin-bottom:8px;">
              ⚠️ Mkataba wako unakwisha ${formatDateLong(t.contractEnd)}. Lipa mapema ili kupanua!
            </div>
            <div style="font-size:11px;color:#92400e;">
              📱 SMS ya ukumbusho imetumwa kwa namba yako ya simu.
            </div>
          ` : `
            <div style="font-size:12px;color:#1e40af;margin-bottom:6px;">
              ✅ Mkataba wako uko hai hadi <strong>${formatDateLong(t.contractEnd)}</strong>.
            </div>
            <div style="font-size:11px;color:#3b82f6;">
              📵 Hutapata SMS za ukumbusho hadi siku 7 kabla ya mkataba kuisha.
            </div>
          `}
        </div>`;
    } else {
      contractCard.style.display = 'block';
      contractCard.innerHTML = `
        <div style="background:linear-gradient(135deg,#6b7280,#9ca3af);border-radius:14px;padding:16px 20px;color:#fff;">
          <div style="font-size:13px;font-weight:600;">📋 Bado Huna Mkataba</div>
          <div style="font-size:12px;opacity:0.85;margin-top:4px;">
            Mkataba utaanza mara tu utakapolipa kodi ya kwanza.
          </div>
        </div>`;
    }
  }

  // ── Show / hide payment sections ──────────────────────────
  const active  = isContractActive(t);
  const showExtend = active && contractDaysRemaining(t) <= 30; // allow extend when <= 30 days left

  if (t.status === 'paid') {
    // ── PAID & active contract ──────────────────────────────
    document.getElementById('pay-now-section').style.display    = 'none';
    document.getElementById('already-paid-box').style.display   = 'block';
    document.getElementById('pending-confirm-box').style.display= 'none';

    document.getElementById('paid-on-date').textContent =
      `Imelipwa: ${t.payDate} via ${t.payMethod}${t.payRef?' — Ref: '+t.payRef:''}`;

    const banner = document.getElementById('paid-method-banner');
    const icon   = document.getElementById('paid-method-icon');
    if (t.payMethod === 'M-Pesa' || t.payMethod === 'Tigo Pesa' || t.payMethod === 'Airtel Money') {
      banner.style.background = 'linear-gradient(135deg,#2e7d32,#4caf50)';
      icon.textContent = '📱';
    } else if (t.payMethod === 'Pesa Taslimu') {
      banner.style.background = 'linear-gradient(135deg,var(--blue),var(--blue-mid))';
      icon.textContent = '💵';
    } else {
      banner.style.background = 'linear-gradient(135deg,#1a6b3c,#2e7d32)';
      icon.textContent = '✅';
    }

    // Show "Extend Contract" button if within 30 days of expiry
    const extendBox = document.getElementById('extend-contract-box');
    if (extendBox) {
      if (showExtend || !active) {
        const days = contractDaysRemaining(t);
        extendBox.style.display = 'block';
        extendBox.innerHTML = `
          <div style="background:${!active?'#fff3cd':'#e8f5e9'};border:2px solid ${!active?'#ffc107':'#4caf50'};
               border-radius:12px;padding:14px 18px;margin-top:12px;">
            <div style="font-size:13px;font-weight:700;color:${!active?'#856404':'#2e7d32'};margin-bottom:8px;">
              ${!active?'⚠️ Mkataba Umekwisha — Lipa Haraka!':'⏰ Mkataba Unakwisha — Panuia Sasa'}
            </div>
            <div style="font-size:12px;color:var(--g600);margin-bottom:12px;">
              ${!active
                ? `Mkataba wako uliisha tarehe ${formatDateLong(t.contractEnd)}. Lipa ili kuendelea.`
                : `Siku ${days} zimebaki. Lipa sasa ili kuongeza miezi zaidi bila mapumziko.`
              }
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
              <button onclick="openMpesaModal()" 
                style="background:linear-gradient(135deg,#4caf50,#2e7d32);color:#fff;border:none;
                       border-radius:10px;padding:12px;cursor:pointer;font-weight:700;font-family:'DM Sans',sans-serif;font-size:13px;">
                📱 Panuia na M-Pesa
              </button>
              <button onclick="openCashModal()"
                style="background:linear-gradient(135deg,var(--blue),var(--blue-mid));color:#fff;border:none;
                       border-radius:10px;padding:12px;cursor:pointer;font-weight:700;font-family:'DM Sans',sans-serif;font-size:13px;">
                💵 Panuia kwa Taslimu
              </button>
            </div>
          </div>`;
      } else {
        extendBox.style.display = 'none';
      }
    }

    const advBox = document.getElementById('advance-info-box');
    if (advBox) advBox.style.display = 'none';

  } else if (t.status === 'unpaid' && t.payRef) {
    // ── Has submitted payment — awaiting manager confirmation ─
    document.getElementById('pay-now-section').style.display    = 'none';
    document.getElementById('already-paid-box').style.display   = 'none';
    document.getElementById('pending-confirm-box').style.display= 'block';
    document.getElementById('pcb-method').textContent  = t.payMethod || '—';
    document.getElementById('pcb-ref').textContent     = t.payRef    || '—';
    document.getElementById('pcb-amount').textContent  = fmtMoney(t.rent);

  } else {
    // ── UNPAID or LATE — show payment section ─────────────
    document.getElementById('pay-now-section').style.display    = 'block';
    document.getElementById('already-paid-box').style.display   = 'none';
    document.getElementById('pending-confirm-box').style.display= 'none';
  }

  // ── Payment history ────────────────────────────────────────
  const hist = paymentHistory.filter(p => p.tid === t.id);
  const histHTML = hist.length
    ? hist.map(p => `
        <div class="pay-row">
          <div class="pay-month">${p.month || '—'}</div>
          <div class="pay-date">${p.date}</div>
          <div class="pay-amount">${fmtMoney(p.amount)}</div>
          <div class="pay-method">${p.method}</div>
          <div style="font-size:11px;color:#2e7d32;">Miezi ${p.months||1}</div>
          <span class="badge b-paid">✓</span>
        </div>`).join('')
    : '<div class="empty"><div class="empty-icon">📋</div><div class="empty-text">Hakuna rekodi za malipo bado</div></div>';
  document.getElementById('tp-history').innerHTML = histHTML;

  // ── SMS log ────────────────────────────────────────────────
  const tSms = smsLog.filter(s => s.tid === t.id);
  document.getElementById('tp-sms-log').innerHTML = tSms.length
    ? tSms.map(s => `<div class="sms-item">📲 ${s.msg} <span class="sms-time">— ${s.time}</span></div>`).join('')
    : '<div class="empty"><div class="empty-icon">📭</div><div class="empty-text">Hakuna ujumbe bado</div></div>';
}

function selectPayMethod(el, method) {
  selectedPayMethod = method;
  document.querySelectorAll('.pay-method-btn').forEach(b => b.classList.remove('selected'));
  el.classList.add('selected');
  const instructions = {
    bank: `<strong>🏦 Benki (CRDB):</strong><br>1. Nenda benki au tumia app<br>2. Akaunti: <strong>CRDB 0150-XXX-XXX</strong><br>3. Jina: <strong>KodiSmart Properties</strong><br>4. Kiasi: <strong>${fmtMoney(tenants.find(x=>x.id===currentUser.id)?.rent||0)}</strong><br>5. Andika jina lako kama kumbukumbu`,
  };
  const instrEl = document.getElementById('pay-instructions');
  instrEl.style.display = 'block';
  instrEl.innerHTML = instructions[method] || '';
  document.getElementById('confirm-pay-btn').style.display = 'flex';
}

// ══════════════════════════════════
// GLOBAL SEARCH
// ══════════════════════════════════
function globalSearch(q) {
  if (!q || q.length < 2) { renderTenants('all'); return; }
  q = q.toLowerCase();
  const result = tenants.filter(t =>
    `${t.first} ${t.last} ${t.unit} ${t.email} ${t.phone}`.toLowerCase().includes(q)
  );
  const tbody = document.getElementById('tenants-tbody');
  if (!tbody) return;
  if (!result.length) { tbody.innerHTML = '<tr><td colspan="7"><div class="empty"><div class="empty-icon">🔍</div><div class="empty-text">Hakuna matokeo</div></div></td></tr>'; return; }
  tbody.innerHTML = result.map(t => `
    <tr onclick="openTenantDetail(${t.id})">
      <td><div style="display:flex;align-items:center;gap:10px;"><div class="av ${avClass(t.status)}">${initials(t)}</div><div><div style="font-weight:600;color:var(--blue);font-size:13px;">${t.first} ${t.last}</div><div style="font-size:11px;color:var(--g500);">${t.email}</div></div></div></td>
      <td><strong style="color:var(--blue);">${t.unit}</strong></td>
      <td>${fmtMoney(t.rent)}</td>
      <td>Tarehe ${t.day}</td>
      <td>${statusBadge(t.status)}</td>
      <td style="font-size:11px;color:var(--g500);">${t.start} – ${t.end}</td>
      <td><button class="btn btn-ghost" style="font-size:11px;padding:4px 10px;" onclick="event.stopPropagation();openEditTenant(${t.id})">✏️</button></td>
    </tr>
  `).join('');
}

// ══════════════════════════════════
// UI HELPERS
// ══════════════════════════════════
function openModal(id) {
  if (id === 'addTenantModal' && !document.getElementById('edit-tenant-id').value) clearTenantForm();
  document.getElementById(id).classList.add('open');
}
function closeModal(id) { document.getElementById(id).classList.remove('open'); }
document.querySelectorAll('.modal-overlay').forEach(o => o.addEventListener('click', e => { if (e.target === o) o.classList.remove('open'); }));

// showToast → defined in utils.js

function updateNavBadges() {
  const tc = document.getElementById('nav-tenant-count');
  const oc = document.getElementById('nav-overdue-count');
  if (tc) tc.textContent = tenants.length;
  if (oc) oc.textContent = tenants.filter(t => t.status === 'unpaid').length;
}

function updateNotifDot() {
  const dot = document.getElementById('notif-dot');
  if (dot) dot.style.display = (tenants.filter(t=>t.status!=='paid').length > 0 || smsLog.length > 0) ? 'block' : 'none';
}

function showNotifPanel() {
  const late = tenants.filter(t => t.status !== 'paid');
  showToast(`🔔 Wapangaji ${late.length} bado hawajalipa kodi ya Aprili!`);
}

// activityLog declared in data.js
// addActivity → defined in utils.js

function exportReport() {
  showToast('⬇️ Ripoti inaandaliwa... (Demo: hakuna faili halisi)');
}

// ══════════════════════════════════
// ACCOUNT STATUS (localStorage)
// ══════════════════════════════════
function getAcctStatus(key) {
  return localStorage.getItem('kodisafe_status_' + key) || 'active';
}
function setAcctStatus(key, val) {
  localStorage.setItem('kodisafe_status_' + key, val);
}
function isAcctDeleted(key) {
  return localStorage.getItem('kodisafe_deleted_' + key) === '1';
}
function markDeleted(key) {
  localStorage.setItem('kodisafe_deleted_' + key, '1');
}

// ══════════════════════════════════
// AUDIT LOG
// ══════════════════════════════════
let auditLog = JSON.parse(localStorage.getItem('kodisafe_auditlog') || '[]');

function addAuditLog(msg, type='info') {
  const now = new Date();
  const time = now.toLocaleString('sw-TZ', {day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'});
  auditLog.unshift({ msg, type, time });
  if (auditLog.length > 200) auditLog = auditLog.slice(0, 200);
  localStorage.setItem('kodisafe_auditlog', JSON.stringify(auditLog));
  // Live refresh if superadmin panel is open
  const el = document.getElementById('sa-audit-log');
  if (el && el.closest('.page.active')) renderAuditLog();
}

function renderAuditLog() {
  const el = document.getElementById('sa-audit-log');
  if (!el) return;
  if (!auditLog.length) {
    el.innerHTML = '<div class="empty" style="padding:30px;"><div class="empty-icon">📋</div><div class="empty-text">Hakuna matukio bado</div></div>';
    return;
  }
  const colors = { success:'#1A6B3C', danger:'#C0392B', info:'#1A4BA8', warn:'#B8860B' };
  const bgs    = { success:'#E8F5EE', danger:'#FDECEA', info:'#EFF4FF', warn:'#FFF8E1' };
  el.innerHTML = auditLog.map((e,i) => `
    <div style="display:flex;align-items:flex-start;gap:12px;padding:10px 18px;border-bottom:1px solid var(--g100);background:${i===0?'#fafaf7':'#fff'};">
      <div style="width:8px;height:8px;border-radius:50%;background:${colors[e.type]||colors.info};margin-top:5px;flex-shrink:0;"></div>
      <div style="flex:1;font-size:13px;color:var(--g700);">${e.msg}</div>
      <div style="font-size:11px;color:var(--g500);white-space:nowrap;">${e.time}</div>
    </div>
  `).join('');
}

function clearAuditLog() {
  if (!confirm('Una uhakika wa kufuta kumbukumbu zote za mfumo?')) return;
  auditLog = [];
  localStorage.setItem('kodisafe_auditlog', '[]');
  renderAuditLog();
  showToast('🗑️ Kumbukumbu zimefutwa');
}

// ══════════════════════════════════
// SUPERADMIN RENDER
// ══════════════════════════════════
function renderSuperAdmin() {
  renderSaStats();
  renderSaAccounts();
  renderAuditLog();
}

function renderSaStats() {
  const el = document.getElementById('sa-stats');
  if (!el) return;
  const totalAccts = 2 + tenants.length; // superadmin + manager + tenants
  const active = [
    getAcctStatus('superadmin') === 'active' ? 1 : 0,
    getAcctStatus('manager') === 'active' ? 1 : 0,
    ...tenants.map(t => getAcctStatus('tenant_'+t.id) === 'active' ? 1 : 0)
  ].reduce((a,b)=>a+b,0);
  const inactive = totalAccts - active;
  const defaultPwd = [
    isFirstLogin('manager') ? 1 : 0,
    ...tenants.map(t => isFirstLogin('tenant_'+t.id) ? 1 : 0)
  ].reduce((a,b)=>a+b,0);
  el.innerHTML = `
    <div class="stat-card"><div class="stat-icon">👥</div><div class="stat-label">Akaunti Zote</div><div class="stat-value">${totalAccts}</div></div>
    <div class="stat-card s-green"><div class="stat-icon">✅</div><div class="stat-label">Zimewashwa</div><div class="stat-value" style="color:var(--success);">${active}</div></div>
    <div class="stat-card s-red"><div class="stat-icon">🚫</div><div class="stat-label">Zimezimwa</div><div class="stat-value" style="color:var(--danger);">${inactive}</div></div>
    <div class="stat-card"><div class="stat-icon" style="background:var(--gold-muted);">🔑</div><div class="stat-label">Nywila ya Kwanza</div><div class="stat-value" style="color:var(--warning);">${defaultPwd}</div><div class="stat-change" style="color:var(--warning);">Bado hawajabadilisha</div></div>
  `;
}

function renderSaAccounts() {
  const tbody = document.getElementById('sa-accounts-tbody');
  if (!tbody) return;
  const q = (document.getElementById('sa-search')?.value||'').toLowerCase();

  // Build account list
  const accounts = [
    { key:'superadmin', name:'Super Admin', username:'superadmin', role:'superadmin', roleLabel:'🛡️ SuperAdmin', deletable:false },
    { key:'manager', name:'Msimamizi (Manager)', username:'manager', role:'manager', roleLabel:'🏢 Manager', deletable:false },
    ...tenants.map(t => ({
      key:'tenant_'+t.id, name:t.first+' '+t.last, username:t.username,
      role:'tenant', roleLabel:'🏠 Mpangaji ('+t.unit+')', tid:t.id, deletable:true
    }))
  ].filter(a => !isAcctDeleted(a.key))
   .filter(a => !q || a.name.toLowerCase().includes(q) || a.username.includes(q));

  if (!accounts.length) {
    tbody.innerHTML = '<tr><td colspan="6"><div class="empty"><div class="empty-icon">🔍</div><div class="empty-text">Hakuna matokeo</div></div></td></tr>';
    return;
  }

  tbody.innerHTML = accounts.map(a => {
    const status = getAcctStatus(a.key);
    const active = status === 'active';
    const firstPwd = a.role !== 'superadmin' && isFirstLogin(a.key);
    const isSelf = currentUser.role === 'superadmin' && a.role === 'superadmin';

    const statusBadgeHtml = active
      ? '<span class="badge b-paid"><span class="b-dot"></span> Imewashwa</span>'
      : '<span class="badge b-unpaid"><span class="b-dot"></span> Imezimwa</span>';

    const pwdBadge = firstPwd
      ? '<span class="badge" style="background:#FFF8E1;color:#B8860B;margin-left:6px;" title="Bado hajabadilisha nywila">🔑 Default</span>'
      : '';

    return `<tr>
      <td>
        <div style="display:flex;align-items:center;gap:10px;">
          <div class="av" style="background:${a.role==='superadmin'?'#ede9fe':a.role==='manager'?'var(--blue-soft)':'var(--gold-muted)'};color:${a.role==='superadmin'?'#7c3aed':a.role==='manager'?'var(--blue-mid)':'var(--gold-dark)'};">${a.name.split(' ').map(x=>x[0]).join('').toUpperCase().slice(0,2)}</div>
          <div>
            <div style="font-weight:600;color:var(--blue);font-size:13px;">${a.name}</div>
          </div>
        </div>
      </td>
      <td><code style="background:var(--g50);padding:3px 8px;border-radius:5px;font-size:12px;">${a.username}</code></td>
      <td>${a.roleLabel}</td>
      <td>${statusBadgeHtml}${pwdBadge}</td>
      <td>
        ${a.role === 'superadmin' ? '<span style="font-size:11px;color:var(--g500);">N/A</span>'
          : firstPwd
            ? '<span class="badge" style="background:#FFF8E1;color:#B8860B;">🔑 Bado haijabadilishwa</span>'
            : '<span class="badge b-paid">✓ Imebadilishwa</span>'}
      </td>
      <td>
        <div style="display:flex;gap:5px;flex-wrap:wrap;">
          ${isSelf ? '<span style="font-size:11px;color:var(--g500);">Wewe mwenyewe</span>' : `
            ${active
              ? `<button class="btn btn-ghost" style="font-size:11px;padding:4px 10px;" onclick="saToggleAccount('${a.key}','${a.name}',false)" title="Zima akaunti">🚫 Zima</button>`
              : `<button class="btn" style="font-size:11px;padding:4px 10px;background:#E8F5EE;color:#1A6B3C;" onclick="saToggleAccount('${a.key}','${a.name}',true)" title="Washa akaunti">✅ Washa</button>`
            }
            <button class="btn btn-danger" style="font-size:11px;padding:4px 10px;" onclick="saResetPassword('${a.key}','${a.name}')" title="Weka upya nywila">🔑 Reset</button>
            ${a.deletable ? `<button class="btn btn-danger" style="font-size:11px;padding:4px 10px;" onclick="saDeleteAccount('${a.key}','${a.name}',${a.tid})" title="Futa akaunti">🗑️</button>` : ''}
          `}
        </div>
      </td>
    </tr>`;
  }).join('');
}

function saToggleAccount(key, name, activate) {
  const action = activate ? 'kuwasha' : 'kuzima';
  if (!confirm(`Una uhakika wa ${action} akaunti ya "${name}"?`)) return;
  setAcctStatus(key, activate ? 'active' : 'inactive');
  addAuditLog(`${activate?'✅':'🚫'} SuperAdmin ${activate?'amewasha':'amezima'} akaunti: ${name}`, activate?'success':'danger');
  showToast(`${activate?'✅':'🚫'} Akaunti ya ${name} ime${activate?'washwa':'zimwa'}`);
  renderSuperAdmin();
}

function saResetPassword(key, name) {
  if (!confirm(`Weka upya nywila ya "${name}" kuwa 1234 (default)?\n\nMtumiaji atalazimika kuibadilisha wakati wa kuingia mara nyingine.`)) return;
  // Remove the stored password so isFirstLogin returns true again
  localStorage.removeItem('pwd_' + key);
  addAuditLog(`🔑 SuperAdmin ameweka upya nywila ya: ${name} → 1234`, 'warn');
  showToast(`🔑 Nywila ya ${name} imewekwa upya kuwa 1234`);
  renderSuperAdmin();
}

function saDeleteAccount(key, name, tid) {
  if (!confirm(`⚠️ TAHADHARI: Futa kabisa akaunti ya "${name}"?\n\nHii haiwezi kurudishwa!`)) return;
  markDeleted(key);
  // Also remove from tenants array in memory
  const idx = tenants.findIndex(t => t.id === tid);
  if (idx !== -1) tenants.splice(idx, 1);
  addAuditLog(`🗑️ SuperAdmin amefuta akaunti: ${name}`, 'danger');
  showToast(`🗑️ Akaunti ya ${name} imefutwa`);
  renderSuperAdmin();
}

// ══════════════════════════════════
// INIT (set today's date in form)
// ══════════════════════════════════
(function init() {
  const today = new Date().toISOString().split('T')[0];
  const fstart = document.getElementById('f-start');
  if (fstart) fstart.value = today;
})();

// ── INIT ──────────────────────────────────────────────────────
(function init() {
  const today = new Date().toISOString().split('T')[0];
  const fstart = document.getElementById('f-start');
  if (fstart) fstart.value = today;
})();
