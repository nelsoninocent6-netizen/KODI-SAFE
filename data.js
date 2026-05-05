/**
 * KodiSafe — js/data.js
 * ─────────────────────────────────────────────────────────────
 * KEY FIELDS PER TENANT:
 *   contractStart  — YYYY-MM-DD, date payment was made
 *   contractEnd    — YYYY-MM-DD, last day of paid period
 *   monthsCovered  — total months paid (accumulated over time)
 *   status:
 *     'unpaid'  = added, never paid yet
 *     'pending' = payment submitted, waiting manager confirmation
 *     'paid'    = contract active
 *     'late'    = contract expired, no renewal
 * ─────────────────────────────────────────────────────────────
 */

// ── Runtime state ─────────────────────────────────────────────
let currentUser       = null;
let currentDetailId   = null;
let nextId            = 9;
let selectedPayMethod = null;
let smsLog            = [];
let activityLog       = [];

// ── TODAY = 4 Mei 2026 (for demo calculations) ─────────────────
// contractEnd set accordingly so demo shows all scenarios

let tenants = [
  {
    // Active contract — plenty of time left
    id:1, first:'Zawadi', last:'Msuya', username:'zawadi',
    phone:'+255 712 100 001', unit:'A1', rent:350000, day:1, notes:'',
    status:'paid', payDate:'Apr 1, 2026', payMethod:'M-Pesa', payRef:'MPESA001',
    contractStart:'2026-04-01', contractEnd:'2026-06-30', monthsCovered:3,
  },
  {
    // Active contract — within 7 days warning window (ends May 8)
    id:2, first:'Hamisi', last:'Jaffar', username:'hamisi',
    phone:'+255 713 100 002', unit:'A2', rent:280000, day:1, notes:'',
    status:'paid', payDate:'Apr 1, 2026', payMethod:'Tigo Pesa', payRef:'TIGO002',
    contractStart:'2026-04-01', contractEnd:'2026-05-08', monthsCovered:1,
  },
  {
    // Contract expired — needs to pay
    id:3, first:'Neema', last:'Shirima', username:'neema',
    phone:'+255 714 100 003', unit:'B1', rent:420000, day:3, notes:'',
    status:'unpaid', payDate:'Feb 3, 2026', payMethod:'M-Pesa', payRef:'MPESA003',
    contractStart:'2026-02-03', contractEnd:'2026-04-02', monthsCovered:2,
  },
  {
    // Pending payment confirmation
    id:4, first:'Rashidi', last:'Kombo', username:'rashidi',
    phone:'+255 715 100 004', unit:'B2', rent:500000, day:1, notes:'',
    status:'unpaid', payDate:'Mei 3, 2026', payMethod:'M-Pesa', payRef:'MPESA004',
    contractStart:null, contractEnd:null, monthsCovered:0,
  },
  {
    // Paid 6 months — long contract active
    id:5, first:'Tumaini', last:'Nkwame', username:'tumaini',
    phone:'+255 716 100 005', unit:'C1', rent:320000, day:5, notes:'',
    status:'paid', payDate:'Apr 5, 2026', payMethod:'Pesa Taslimu', payRef:'RCPT-005',
    contractStart:'2026-04-05', contractEnd:'2026-10-04', monthsCovered:6,
  },
  {
    // Never paid — just added by manager
    id:6, first:'Salama', last:'Bakari', username:'salama',
    phone:'+255 717 100 006', unit:'C2', rent:250000, day:1, notes:'Mpangaji mpya',
    status:'unpaid', payDate:null, payMethod:null, payRef:null,
    contractStart:null, contractEnd:null, monthsCovered:0,
  },
  {
    // Active contract — ends May 10 (within 7 days, should get warning SMS)
    id:7, first:'Josephine', last:'Mwangangi', username:'josephine',
    phone:'+255 718 100 007', unit:'D1', rent:380000, day:2, notes:'',
    status:'paid', payDate:'Apr 2, 2026', payMethod:'Airtel Money', payRef:'AIR007',
    contractStart:'2026-04-02', contractEnd:'2026-05-08', monthsCovered:1,
  },
  {
    // Paid 4 months — active, no warning needed
    id:8, first:'Omar', last:'Mwalimu', username:'omar',
    phone:'+255 719 100 008', unit:'D2', rent:450000, day:10, notes:'',
    status:'paid', payDate:'Apr 10, 2026', payMethod:'M-Pesa', payRef:'MPESA008',
    contractStart:'2026-04-10', contractEnd:'2026-08-09', monthsCovered:4,
  },
];

// ── Payment history ────────────────────────────────────────────
let paymentHistory = [
  { tid:1, date:'Apr 1, 2026',  month:'Aprili 2026',   amount:1050000, method:'M-Pesa',       ref:'MPESA001', months:3, contractEnd:'2026-06-30' },
  { tid:2, date:'Apr 1, 2026',  month:'Aprili 2026',   amount:280000,  method:'Tigo Pesa',    ref:'TIGO002',  months:1, contractEnd:'2026-05-08' },
  { tid:3, date:'Feb 3, 2026',  month:'Februari 2026', amount:840000,  method:'M-Pesa',       ref:'MPESA003', months:2, contractEnd:'2026-04-02' },
  { tid:5, date:'Apr 5, 2026',  month:'Aprili 2026',   amount:1920000, method:'Pesa Taslimu', ref:'RCPT-005', months:6, contractEnd:'2026-10-04' },
  { tid:7, date:'Apr 2, 2026',  month:'Aprili 2026',   amount:380000,  method:'Airtel Money', ref:'AIR007',   months:1, contractEnd:'2026-05-08' },
  { tid:8, date:'Apr 10, 2026', month:'Aprili 2026',   amount:1800000, method:'M-Pesa',       ref:'MPESA008', months:4, contractEnd:'2026-08-09' },
];
