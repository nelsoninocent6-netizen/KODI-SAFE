/**
 * KodiSafe — js/auth.js
 * ─────────────────────────────────────────────────────────────
 * Login, logout, role selection, first-time password reset.
 *
 * FLOW:
 *  1. User logs in with default password "1234"
 *  2. System detects first login (no stored password in localStorage)
 *  3. Forces user to set a new personal password before entering
 *  4. On subsequent logins, their own password is used
 * ─────────────────────────────────────────────────────────────
 */

let selectedRole    = 'manager';
let _pwdChangeKey   = null;   // e.g. 'manager' or 'tenant_3'
let _isForced       = false;  // true = must change before entering app

// ── Role tab selector ─────────────────────────────────────────
function selectRole(r) {
  selectedRole = r;
  document.querySelectorAll('.role-tab').forEach(t => t.classList.remove('selected'));
  document.getElementById('tab-' + r).classList.add('selected');
  const hints = {
    superadmin: 'SuperAdmin: username <strong>superadmin</strong> · Nywila: <strong>admin123</strong>',
    manager:    'Manager: username <strong>manager</strong> · Nywila ya kwanza: <strong>1234</strong>',
    tenant:     'Mpangaji: username <strong>amina</strong> · Nywila ya kwanza: <strong>1234</strong>',
  };
  document.getElementById('demo-hint-text').innerHTML = hints[r] || '';
}

// ── Toggle password visibility ────────────────────────────────
function toggleLoginPwd() {
  const i = document.getElementById('login-pass');
  i.type = i.type === 'password' ? 'text' : 'password';
}
function togglePwd(id) {
  const i = document.getElementById(id);
  if (i) i.type = i.type === 'password' ? 'text' : 'password';
}

// ── Helpers ───────────────────────────────────────────────────
function getStoredPwd(key) {
  return localStorage.getItem('pwd_' + key);  // null = never set = first login
}
function saveNewPwd(key, pwd) {
  localStorage.setItem('pwd_' + key, pwd);
}
function isFirstLogin(key) {
  return !localStorage.getItem('pwd_' + key); // no stored pwd = first time
}

// ── Main login handler ────────────────────────────────────────
function doLogin() {
  const uname = document.getElementById('login-username').value.trim().toLowerCase();
  const pass  = document.getElementById('login-pass').value;

  if (!uname || !pass) {
    showToast('⚠️ Ingiza jina la mtumiaji na nywila.');
    return;
  }

  // ── SuperAdmin (fixed credentials, no password change) ──────
  if (selectedRole === 'superadmin') {
    if (uname === 'superadmin' && pass === 'admin123') {
      currentUser = { role: 'superadmin', id: null };
      launchApp();
    } else {
      showToast('⚠️ Jina au nywila si sahihi.');
    }
    return;
  }

  // ── Manager ──────────────────────────────────────────────────
  if (selectedRole === 'manager') {
    if (uname !== 'manager') {
      showToast('⚠️ Jina la mtumiaji si sahihi.');
      return;
    }
    // On first login: accept default "1234"; after that: use stored password
    const storedPwd  = getStoredPwd('manager');
    const correctPwd = storedPwd || '1234';
    if (pass !== correctPwd) {
      showToast('⚠️ Nywila si sahihi.');
      return;
    }
    currentUser = { role: 'manager', id: null };
    if (isFirstLogin('manager')) {
      openForcedPwdChange('manager');   // must change before entering
    } else {
      launchApp();
    }
    return;
  }

  // ── Tenant ───────────────────────────────────────────────────
  if (selectedRole === 'tenant') {
    const t = tenants.find(x => x.username === uname);
    if (!t) {
      showToast('⚠️ Mpangaji huyo hapatikani.');
      return;
    }
    const key        = 'tenant_' + t.id;
    const storedPwd  = getStoredPwd(key);
    const correctPwd = storedPwd || '1234';
    if (pass !== correctPwd) {
      showToast('⚠️ Nywila si sahihi.');
      return;
    }
    currentUser = { role: 'tenant', id: t.id };
    if (isFirstLogin(key)) {
      openForcedPwdChange(key);         // must change before entering
    } else {
      launchApp();
    }
    return;
  }
}

// ── Forced password change (first login) ─────────────────────
function openForcedPwdChange(key) {
  _pwdChangeKey = key;
  _isForced     = true;

  // Configure modal for forced mode
  document.getElementById('cpwd-title').textContent    = '🔐 Weka Nywila Yako Mpya';
  document.getElementById('cpwd-subtitle').innerHTML   =
    'Nywila yako ya kwanza ni <strong>1234</strong>. Lazima uibadilishe kabla ya kuendelea.';
  document.getElementById('cpwd-cancel-btn').style.display = 'none'; // no skipping
  document.getElementById('cpwd-current').value        = '';
  document.getElementById('cpwd-new').value            = '';
  document.getElementById('cpwd-confirm').value        = '';
  document.getElementById('cpwd-error').style.display  = 'none';

  openModal('changePwdModal');
}

// ── Voluntary password change (from sidebar) ──────────────────
function openVoluntaryPwdChange() {
  if (!currentUser) return;
  _pwdChangeKey = currentUser.role === 'manager'
    ? 'manager'
    : 'tenant_' + currentUser.id;
  _isForced = false;

  document.getElementById('cpwd-title').textContent    = '🔑 Badilisha Nywila';
  document.getElementById('cpwd-subtitle').textContent = 'Ingiza nywila yako ya sasa kisha weka mpya.';
  document.getElementById('cpwd-cancel-btn').style.display = 'inline-flex'; // can cancel
  document.getElementById('cpwd-current').value        = '';
  document.getElementById('cpwd-new').value            = '';
  document.getElementById('cpwd-confirm').value        = '';
  document.getElementById('cpwd-error').style.display  = 'none';

  openModal('changePwdModal');
}

// ── Save new password ─────────────────────────────────────────
function doChangePassword() {
  const current = document.getElementById('cpwd-current').value;
  const newPwd  = document.getElementById('cpwd-new').value;
  const confirm = document.getElementById('cpwd-confirm').value;
  const errEl   = document.getElementById('cpwd-error');

  // Verify current password
  const storedPwd  = getStoredPwd(_pwdChangeKey);
  const correctPwd = storedPwd || '1234';
  if (current !== correctPwd) {
    errEl.textContent    = '❌ Nywila ya sasa si sahihi.';
    errEl.style.display  = 'block';
    return;
  }

  // Validate new password
  if (newPwd.length < 4) {
    errEl.textContent    = '❌ Nywila mpya lazima iwe na herufi 4 au zaidi.';
    errEl.style.display  = 'block';
    return;
  }
  if (newPwd !== confirm) {
    errEl.textContent    = '❌ Nywila mpya hazifanani — jaribu tena.';
    errEl.style.display  = 'block';
    return;
  }

  // Save and proceed
  saveNewPwd(_pwdChangeKey, newPwd);
  errEl.style.display = 'none';
  closeModal('changePwdModal');
  showToast('✅ Nywila imebadilishwa! Karibu KodiSafe.');

  if (_isForced) {
    launchApp();   // now enter the app
  }
}

// ── Logout ────────────────────────────────────────────────────
function logout() {
  currentUser       = null;
  selectedPayMethod = null;
  document.getElementById('app').style.display          = 'none';
  document.getElementById('login-screen').style.display = 'flex';
  document.getElementById('login-username').value       = '';
  document.getElementById('login-pass').value           = '';
}
