# 🏠 KodiSafe — Property Management System

Mfumo wa kisasa wa usimamizi wa kodi na malipo ya M-Pesa.

## 📁 Project Structure

```
kodisafe/
├── index.html              ← Main app (HTML only, no JS/CSS inline)
├── css/
│   └── styles.css          ← All styling
├── js/
│   ├── data.js             ← Tenant data & global state
│   ├── utils.js            ← Shared helper functions
│   ├── auth.js             ← Login, logout, password management
│   ├── sms.js              ← SMS notification system
│   ├── payments.js         ← Record payment, tenant CRUD, advance payments
│   ├── mpesa.js            ← M-Pesa & Cash payment flows (frontend)
│   └── ui.js               ← All render & UI functions
├── api/
│   ├── server.js           ← Node.js/Express backend entry point
│   └── mpesa.js            ← Real Vodacom Daraja API integration (backend)
├── .env.example            ← Environment variable template
├── .gitignore              ← Protects .env from being committed
└── package.json            ← Node.js dependencies
```

## 🚀 Quick Start (Frontend Only)

Just open `index.html` in your browser. No server needed for demo mode.

**Demo Accounts:**
| Role       | Username    | Password |
|------------|-------------|----------|
| Manager    | manager     | 1234     |
| Tenant     | amina       | 1234     |
| SuperAdmin | superadmin  | admin123 |

## 📱 M-Pesa Integration

### Current State: Simulation Mode
The M-Pesa STK Push is simulated — no real money moves. Great for demos and testing the UI flow.

### To Enable Real M-Pesa (Vodacom Tanzania):

**Step 1: Get API credentials**
- Register at https://developer.vodacom.co.tz/
- Create an app to get your Consumer Key & Consumer Secret
- Get your Shortcode (Paybill/Till number) and Passkey

**Step 2: Set up environment**
```bash
cp .env.example .env
# Edit .env with your real credentials
```

**Step 3: Install and start backend**
```bash
npm install
npm start
# Server runs on http://localhost:3000
```

**Step 4: Expose for Vodacom callbacks (development)**
```bash
npm install -g ngrok
ngrok http 3000
# Copy the https URL to MPESA_CALLBACK_URL in .env
```

**Step 5: Update frontend to call your backend**
In `js/mpesa.js`, find `initiateMpesaSTK()` and replace the simulation with:
```javascript
const res = await fetch('/api/mpesa/stkpush', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ phone, amount: t.rent, tenantId: t.id })
});
const { checkoutRequestId } = await res.json();
// poll /api/mpesa/status/:checkoutRequestId every 3 seconds
```

## 💳 Payment Flow

```
Tenant pays (M-Pesa or Cash)
         ↓
Status → "Pending" (Inasubiri Uthibitisho)
         ↓
Manager sees alert in Payments page
         ↓
Manager opens Confirm modal, verifies Transaction ID
         ↓
Status → "Paid" ✅  (Tenant notified via SMS log)
```

## 🛡️ Security Notes

- Never put M-Pesa API keys in `index.html` or any frontend file
- Always keep `.env` out of git (`.gitignore` handles this)
- Use HTTPS in production for all API calls
- Vodacom requires HTTPS for callback URLs
