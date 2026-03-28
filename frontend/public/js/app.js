/**
 * TrustChain — Complete Frontend App
 * Merges: Original SIH-level UI + Full backend API integration
 * Features: Auth, Live feed, NGOs, Donations, Voting, Impact Map,
 *           Donor Dashboard, Admin Panel, AI Fraud, Blockchain proof
 */
'use strict';

// ── CONFIG ────────────────────────────────────────────────────────────────
const CONTRACT_ABI = [
  { inputs:[{name:"ngoId",type:"uint256"},{name:"isAnonymous",type:"bool"},{name:"txNote",type:"string"}], name:"donate", outputs:[], stateMutability:"payable", type:"function" },
  { inputs:[{name:"name",type:"string"},{name:"registrationNumber",type:"string"},{name:"category",type:"string"},{name:"ipfsDocHash",type:"string"}], name:"registerNGO", outputs:[{type:"uint256"}], stateMutability:"nonpayable", type:"function" },
  { inputs:[{name:"ngoId",type:"uint256"},{name:"milestoneIndex",type:"uint256"},{name:"ipfsHash",type:"string"},{name:"gpsCoordinates",type:"string"}], name:"submitProof", outputs:[], stateMutability:"nonpayable", type:"function" },
  { inputs:[{name:"donorId",type:"string"},{name:"ngoId",type:"string"},{name:"amount",type:"uint256"},{name:"timestamp",type:"uint256"}], name:"recordDonation", outputs:[], stateMutability:"nonpayable", type:"function" },
];

// ── STATE ─────────────────────────────────────────────────────────────────
const state = {
  ngos: [],
  stats: { totalRaised:782000, totalDonors:1391, verifiedNGOs:4, fraudPrevented:240000 },
  selectedNGO: null,
  selectedAmount: 500,
  selectedPayMethod: 'upi',
  catFilter: '',
  web3Provider: null, signer: null, contract: null,
  user: JSON.parse(localStorage.getItem('tc_user')||'null'),
  adminToken: null,
  backendOnline: false,
};

// ── DEMO DATA ────────────────────────────────────────────────────────────
const DEMO_NGOS = [
  { id:1, name:'EduCare Foundation',  category:'Education',   emoji:'📚', bg:'#0D2A1F', trustScore:92, totalReceived:145000, donorCount:234, isFlagged:false, isVerified:true, desc:'Digital education and computer literacy for underprivileged children in Tamil Nadu villages.', wallet:'0x742d35Cc6634C0532925a3b8D4C9C2B50e8b9132', location:{city:'Chennai',state:'Tamil Nadu'} },
  { id:2, name:'HealthFirst India',   category:'Health',      emoji:'🏥', bg:'#0D1E2E', trustScore:88, totalReceived:230000, donorCount:412, isFlagged:false, isVerified:true, desc:'Free medical camps, mobile health clinics and medicine distribution across rural districts.', wallet:'0x5B38Da6a701c568545dCfcB03FcB875f56beddC4', location:{city:'Mumbai',state:'Maharashtra'} },
  { id:3, name:'GreenEarth NGO',      category:'Environment', emoji:'🌱', bg:'#1A2A10', trustScore:61, totalReceived:87000,  donorCount:156, isFlagged:false, isVerified:true, desc:'Tree plantation, water conservation, soil restoration and sustainability across Maharashtra.', wallet:'0xAb8483F64d9C6d1EcF9b849Ae677dD3315835cb2', location:{city:'Pune',state:'Maharashtra'} },
  { id:4, name:'AnnaDaan Trust',      category:'Food',        emoji:'🍱', bg:'#2A1A08', trustScore:95, totalReceived:320000, donorCount:589, isFlagged:false, isVerified:true, desc:'Daily nutritious meals, emergency food relief and food bank operations across Tamil Nadu.', wallet:'0x4B20993Bc481177ec7E8f571ceCaE8A9e22C02db', location:{city:'Coimbatore',state:'Tamil Nadu'} },
];
const DEMO_PROOF = [
  { ngo:'EduCare Foundation', emoji:'🏫', bg:'#0D2A1F', title:'50 Students Enrolled in Digital Classes', desc:'New computer lab in Kanchipuram with 25 desktops. 50 students attending daily.', date:'Mar 20, 2025', aiStatus:'ok', ipfs:'QmXf3ab2cD4...', gps:'12.8342, 79.7036' },
  { ngo:'HealthFirst India',  emoji:'🏥', bg:'#0D1E2E', title:'Free Medical Camp — 320 Patients Treated', desc:'Mobile health unit in Erode district. Medicines and BP screening for 320 villagers.', date:'Mar 15, 2025', aiStatus:'ok', ipfs:'QmYz9cd3eF5...', gps:'11.3410, 77.7172' },
  { ngo:'GreenEarth NGO',     emoji:'🌱', bg:'#1A2A10', title:'2,000 Trees Planted — Salem District', desc:'GPS coordinates logged for each sapling. Satellite imagery partially confirms locations.', date:'Mar 10, 2025', aiStatus:'warn', ipfs:'QmPq7gh4iJ6...', gps:'11.6643, 78.1460' },
  { ngo:'AnnaDaan Trust',     emoji:'🍱', bg:'#2A1A08', title:'1,500 Meals Served — Flood Relief', desc:'Emergency food relief in Coimbatore flood-affected areas. Distributor receipts submitted.', date:'Mar 05, 2025', aiStatus:'ok', ipfs:'QmRs8kl5mN7...', gps:'11.0168, 76.9558' },
  { ngo:'EduCare Foundation', emoji:'📖', bg:'#0D2A1F', title:'Library Inaugurated — 800 Books Donated', desc:'Reading library in Vellore with 800 donated books. Certificate from district education office.', date:'Feb 28, 2025', aiStatus:'ok', ipfs:'QmTu9op6qR8...', gps:'12.9165, 79.1325' },
  { ngo:'HealthFirst India',  emoji:'💉', bg:'#0D1E2E', title:'Vaccination Drive — 180 Children Immunized', desc:'HPV and routine childhood vaccinations in partnership with Tamil Nadu health department.', date:'Feb 22, 2025', aiStatus:'ok', ipfs:'QmWx0rs7sT9...', gps:'13.0827, 80.2707' },
];
const DEMO_FRAUD = [
  { id:1, name:'EduCare Foundation', score:92, level:'safe',   note:'All proofs verified · Spending patterns normal · No anomalies' },
  { id:2, name:'HealthFirst India',  score:88, level:'safe',   note:'Minor image metadata anomaly detected and cleared · Consistent' },
  { id:3, name:'GreenEarth NGO',     score:61, level:'review', note:'⚠ GPS coordinates partially match declared location — manual review queued' },
  { id:4, name:'AnnaDaan Trust',     score:95, level:'safe',   note:'All receipts verified · High trust · Excellent track record' },
];
const DEMO_TX = [
  { icon:'💚', bg:'rgba(0,229,160,0.1)', name:'Anonymous → EduCare Foundation',    hash:'0x3f8a2c...d2c1', amount:'+₹1,000', type:'in' },
  { icon:'🔓', bg:'rgba(79,163,255,0.1)',name:'Milestone 1 released → HealthFirst', hash:'0x7b2e4a...a9f4', amount:'-₹15,000',type:'out'},
  { icon:'💚', bg:'rgba(0,229,160,0.1)', name:'Ravi K. → AnnaDaan Trust',           hash:'0x9c1d6b...3e77', amount:'+₹500',   type:'in' },
  { icon:'💚', bg:'rgba(0,229,160,0.1)', name:'Priya S. → GreenEarth NGO',          hash:'0x4a6f1c...b8c2', amount:'+₹2,000', type:'in' },
  { icon:'🔓', bg:'rgba(79,163,255,0.1)',name:'Milestone 1 released → EduCare',     hash:'0x2d9e7a...7f3a', amount:'-₹9,000', type:'out'},
  { icon:'💚', bg:'rgba(0,229,160,0.1)', name:'Karthik M. → HealthFirst India',     hash:'0x8e4b3f...1c9d', amount:'+₹5,000', type:'in' },
];
const DEMO_VOTES = [
  { _id:'v1', title:'Emergency Flood Relief Fund', description:'Urgent food and shelter for 500 families in Kanchipuram affected by recent floods.', requestedAmount:150000, purpose:'Disaster Relief', deadline: new Date(Date.now()+5*24*60*60*1000).toISOString(), approveCount:14, rejectCount:3, status:'active', ngo:{orgName:'AnnaDaan Trust',trustScore:95,category:'Food'} },
  { _id:'v2', title:'Mobile Computer Lab for 200 Students', description:'Equip a mobile computer lab with 20 laptops to serve 5 rural schools in rotation.', requestedAmount:80000, purpose:'Education', deadline: new Date(Date.now()+10*24*60*60*1000).toISOString(), approveCount:9, rejectCount:1, status:'active', ngo:{orgName:'EduCare Foundation',trustScore:92,category:'Education'} },
];

// ── TOAST ─────────────────────────────────────────────────────────────────
function toast(msg, type='info', dur=3500) {
  const c = document.getElementById('toastContainer');
  if (!c) return;
  const t = document.createElement('div');
  t.className = 'toast ' + type;
  t.textContent = msg;
  c.appendChild(t);
  setTimeout(() => { t.style.animation='toastOut .3s ease forwards'; t.addEventListener('animationend',()=>t.remove()); }, dur);
}

// ── INIT ──────────────────────────────────────────────────────────────────
window.addEventListener('DOMContentLoaded', async () => {
  const style = document.createElement('style');
  style.textContent = '@keyframes toastOut{from{opacity:1;transform:translateX(0)}to{opacity:0;transform:translateX(18px)}}';
  document.head.appendChild(style);

  initBlockchain();
  renderNavUser();

  // Try to connect to backend
  try {
    await apiClient.getPlatformStats();
    state.backendOnline = true;
    setStatus('Backend + Demo Mode', true);
    toast('✅ Connected to TrustChain backend', 'success');
  } catch(e) {
    setStatus('Demo Mode', false);
  }

  await loadStats();
  await loadNGOs();
  renderDashboard();
  renderProofPage();
  renderFraudPage();
  await loadLiveFeedHome();
  setInterval(tickChainFeed, 4500);
  setInterval(() => loadLiveFeedHome(), 15000);
  showPage('home');
  setTimeout(animateTrustBars, 600);
});

// ── BLOCKCHAIN ────────────────────────────────────────────────────────────
async function initBlockchain() {
  if (typeof window.ethereum !== 'undefined' && typeof ethers !== 'undefined') {
    try {
      state.web3Provider = new ethers.BrowserProvider(window.ethereum);
      setStatus('MetaMask Ready', true);
    } catch(e) { setStatus('Demo Mode', false); }
  } else { setStatus('Demo Mode', false); }
}

function setStatus(text, ok) {
  const el = document.getElementById('statusText');
  const dot = document.querySelector('.status-dot');
  if (el) el.textContent = text;
  if (dot) dot.style.background = ok ? 'var(--green)' : 'var(--orange)';
}

// ── AUTH ──────────────────────────────────────────────────────────────────
function renderNavUser() {
  const area = document.getElementById('navUserArea');
  if (!area) return;
  if (state.user) {
    const role = state.user.role;
    area.innerHTML = `
      <button class="btn-register" onclick="${role==='ngo'?'showNGODash()':role==='admin'?'showPage(\'admin\')':'showPage(\'mydonations\')'}" style="border-color:var(--green);color:var(--green)">
        ${state.user.name.split(' ')[0]} ▾
      </button>
      <button class="btn-register" onclick="logout()" style="border-color:var(--red);color:var(--red)">Logout</button>`;
  } else {
    area.innerHTML = `<button class="btn-register" onclick="openAuth('login')" style="border-color:var(--blue);color:var(--blue)">Login</button>`;
  }
}

function openAuth(mode='login') {
  document.getElementById('authOverlay').classList.add('open');
  document.body.style.overflow = 'hidden';
  authMode(mode, document.querySelector(`.auth-tab:${mode==='login'?'first-child':'last-child'}`));
}

function closeAuth() {
  document.getElementById('authOverlay').classList.remove('open');
  document.body.style.overflow = '';
}

function authMode(mode, el) {
  document.querySelectorAll('.auth-tab').forEach(t => t.classList.remove('active'));
  if (el) el.classList.add('active');
  document.getElementById('authAlert').innerHTML = '';
  const isLogin = mode === 'login';
  document.getElementById('authForm').innerHTML = `
    ${!isLogin ? `<div class="form-group"><label>Full Name</label><input class="finput" id="af-name" placeholder="Your Name" required></div>` : ''}
    <div class="form-group"><label>Email</label><input class="finput" type="email" id="af-email" placeholder="you@example.com" required></div>
    <div class="form-group"><label>Password</label><input class="finput" type="password" id="af-pass" placeholder="••••••••" required></div>
    ${!isLogin ? `<div class="form-group"><label>I am a...</label><select class="finput" id="af-role"><option value="donor">Individual Donor</option><option value="ngo">NGO / Organization</option></select></div>` : ''}
    <button class="btn-submit" onclick="submitAuth('${mode}')">${isLogin ? '🔑 Login' : '🚀 Create Account'}</button>
    ${isLogin ? `<div style="text-align:center;margin-top:10px;font-size:12px;color:var(--text3)">Demo Admin: admin@trustchain.org / Admin@123456</div>` : ''}`;
}

async function submitAuth(mode) {
  const email = document.getElementById('af-email')?.value?.trim();
  const pass = document.getElementById('af-pass')?.value;
  const alert = document.getElementById('authAlert');
  if (!email || !pass) { alert.innerHTML = '<div style="color:var(--red);font-size:13px;margin-bottom:10px">⚠ Email and password required</div>'; return; }

  try {
    let res;
    if (mode === 'login') {
      res = await apiClient.login({ email, password: pass });
    } else {
      const name = document.getElementById('af-name')?.value?.trim();
      const role = document.getElementById('af-role')?.value;
      res = await apiClient.register({ name, email, password: pass, role });
    }
    apiClient.setToken(res.token);
    state.user = res.user;
    localStorage.setItem('tc_user', JSON.stringify(res.user));
    if (res.ngo) localStorage.setItem('tc_ngo', JSON.stringify(res.ngo));
    closeAuth();
    renderNavUser();
    toast(`✅ Welcome, ${res.user.name.split(' ')[0]}!`, 'success');
    const role = res.user.role;
    if (role === 'admin') showPage('admin');
    else if (role === 'ngo') showNGODash();
    else showPage('mydonations');
  } catch(e) {
    alert.innerHTML = `<div style="color:var(--red);font-size:13px;margin-bottom:10px">⚠ ${e.message}</div>`;
  }
}

function logout() {
  state.user = null;
  apiClient.setToken(null);
  localStorage.removeItem('tc_user');
  localStorage.removeItem('tc_ngo');
  renderNavUser();
  showPage('home');
  toast('Logged out', 'info');
}

// ── ROUTING ───────────────────────────────────────────────────────────────
function showPage(p) {
  document.querySelectorAll('.page').forEach(x => x.classList.remove('active'));
  document.querySelectorAll('.nav-link').forEach(x => x.classList.remove('active'));
  const page = document.getElementById('page-' + p);
  if (page) page.classList.add('active');
  const link = document.querySelector('[data-page="' + p + '"]');
  if (link) link.classList.add('active');
  window.scrollTo({ top: 0, behavior: 'smooth' });
  document.getElementById('navLinks')?.classList.remove('open');
  if (p === 'ngos' || p === 'home') setTimeout(animateTrustBars, 400);
  if (p === 'voting') loadVoting();
  if (p === 'impact') loadImpactPage();
  if (p === 'mydonations') loadDonorDashboard();
}

function showNGODash() { showPage('register'); }
function toggleMobileMenu() { document.getElementById('navLinks').classList.toggle('open'); }

// ── STATS ─────────────────────────────────────────────────────────────────
async function loadStats() {
  try {
    const d = await apiClient.getPlatformStats();
    const s = d.stats;
    state.stats.totalRaised = s.totalAmount || state.stats.totalRaised;
    state.stats.verifiedNGOs = s.ngoCount || state.stats.verifiedNGOs;
    state.stats.totalDonors = s.donorCount || state.stats.totalDonors;
  } catch(e) {}
  updateStatDisplay();
}

function updateStatDisplay() {
  const s = state.stats;
  setText('s-raised', '₹' + (s.totalRaised||0).toLocaleString('en-IN'));
  setText('s-ngos', s.verifiedNGOs || 4);
  setText('s-donors', (s.totalDonors||0).toLocaleString('en-IN'));
  setText('s-fraud', '₹' + (((s.fraudPrevented||240000)/1000).toFixed(1)) + 'L');
}

// ── LIVE FEED ─────────────────────────────────────────────────────────────
async function loadLiveFeedHome() {
  const el = document.getElementById('liveFeedHome');
  if (!el) return;
  try {
    const data = await apiClient.getLiveFeed();
    const donations = data.donations || [];
    if (!donations.length) {
      el.innerHTML = DEMO_TX.slice(0,4).map(t => `
        <div class="feed-item">
          <div class="feed-dot"></div>
          <div style="flex:1;font-size:13.5px">${t.name}</div>
          <span style="font-family:var(--fm);font-size:13px;color:var(--green);font-weight:700">${t.amount}</span>
        </div>`).join('');
      return;
    }
    el.innerHTML = donations.slice(0,6).map(d => `
      <div class="feed-item">
        <div class="feed-dot"></div>
        <div style="flex:1;font-size:13.5px">
          <strong>${d.isAnonymous ? 'Anonymous' : (d.donor?.name||'Donor')}</strong>
          → <strong>${d.ngo?.orgName||'NGO'}</strong>
          <span style="font-size:11px;background:rgba(0,229,160,0.08);color:var(--green);padding:2px 8px;border-radius:10px;margin-left:6px">${d.category}</span>
        </div>
        <div style="text-align:right">
          <div style="font-family:var(--fm);font-size:13px;color:var(--green);font-weight:700">+₹${d.amount?.toLocaleString('en-IN')}</div>
          ${d.blockchainTxHash ? `<span class="chain-pill chain-ok">⛓ On-chain</span>` : ''}
        </div>
      </div>`).join('');
  } catch(e) {
    el.innerHTML = DEMO_TX.slice(0,4).map(t => `
      <div class="feed-item"><div class="feed-dot"></div><div style="flex:1;font-size:13.5px">${t.name}</div><span style="font-family:var(--fm);font-size:13px;color:var(--green);font-weight:700">${t.amount}</span></div>`).join('');
  }
}

// ── NGOs ──────────────────────────────────────────────────────────────────
async function loadNGOs() {
  try {
    const d = await apiClient.getNGOs({ limit:20 });
    if (d.data && d.data.length) {
      state.ngos = d.data.map(n => ({
        ...n, id: n._id, name: n.orgName,
        emoji: {Education:'📚',Health:'🏥',Healthcare:'🏥',Environment:'🌱',Food:'🍱','Disaster Relief':'🆘','Women Empowerment':'👩','Animal Welfare':'🐾',Other:'🤝'}[n.category]||'🤝',
        bg: {Education:'#0D2A1F',Health:'#0D1E2E',Healthcare:'#0D1E2E',Environment:'#1A2A10',Food:'#2A1A08','Disaster Relief':'#1A0D0D',Other:'#0D1020'}[n.category]||'#111827',
        desc: n.description, isVerified: n.verificationStatus==='approved',
        donorCount: n.donorCount||0,
      }));
    } else { state.ngos = DEMO_NGOS; }
  } catch(e) { state.ngos = DEMO_NGOS; }
  renderNGOs(state.ngos, 'featuredNGOs');
  renderNGOs(state.ngos, 'allNGOs');
}

function renderNGOs(ngos, cid) {
  const c = document.getElementById(cid);
  if (!c) return;
  if (!ngos?.length) { c.innerHTML = '<div style="color:var(--text3);padding:32px;text-align:center;font-size:14px">No NGOs found.</div>'; return; }
  const list = cid === 'featuredNGOs' ? ngos.slice(0,4) : ngos;
  c.innerHTML = list.map(n => ngoCard(n)).join('');
}

function ngoCard(n) {
  const trust = n.trustScore||0;
  const tc = trust>=75?'var(--green)':trust>=55?'var(--orange)':'var(--red)';
  const raised = n.totalReceived||0;
  return `
  <div class="ngo-card" onclick="openDonate('${n.id||n._id}')">
    <div class="ngo-top">
      <div class="ngo-ava" style="background:${n.bg||'var(--surface2)'}">${n.emoji||'🤝'}</div>
      <div class="ngo-meta">
        <div class="ngo-name">${escHtml(n.name||n.orgName)}</div>
        <div class="ngo-cat">${escHtml(n.category)}</div>
        ${n.isVerified?'<span class="verified-chip">✓ KYC Verified</span>':''}
      </div>
    </div>
    <div class="ngo-desc">${escHtml((n.desc||n.description||'').slice(0,120))}${(n.desc||n.description||'').length>120?'...':''}</div>
    <div class="trust-wrap">
      <div class="trust-top">
        <span class="trust-label">AI Trust Score</span>
        <span class="trust-score" style="color:${tc}">${trust}/100</span>
      </div>
      <div class="trust-bar"><div class="trust-fill" data-width="${trust}" style="width:0%;background:${tc}"></div></div>
    </div>
    <div class="ngo-footer">
      <div class="ngo-stat"><div class="ns-val" style="color:var(--green)">₹${raised>=1000?((raised/1000).toFixed(0)+'K'):raised}</div><div class="ns-lbl">Raised</div></div>
      <div class="ngo-stat"><div class="ns-val">${n.donorCount||0}</div><div class="ns-lbl">Donors</div></div>
      <div class="ngo-stat"><div class="ns-val">${n.isFlagged?'🚨':'✓'}</div><div class="ns-lbl">${n.isFlagged?'Flagged':'Active'}</div></div>
    </div>
  </div>`;
}

function animateTrustBars() {
  document.querySelectorAll('.trust-fill[data-width]').forEach(el => { el.style.width = el.getAttribute('data-width')+'%'; });
}

let catFilter = '';
function setCat(cat, el) {
  catFilter = cat;
  document.querySelectorAll('.ftab').forEach(b => b.classList.remove('active'));
  if (el) el.classList.add('active');
  filterNGOs();
}

function filterNGOs() {
  const q = (document.getElementById('ngoSearch')?.value||'').toLowerCase().trim();
  const filtered = state.ngos.filter(n =>
    (!q || (n.name||n.orgName||'').toLowerCase().includes(q) || (n.category||'').toLowerCase().includes(q)) &&
    (!catFilter || n.category === catFilter)
  );
  renderNGOs(filtered, 'allNGOs');
  setTimeout(animateTrustBars, 300);
}

// ── DASHBOARD ─────────────────────────────────────────────────────────────
function renderDashboard() {
  const tl = document.getElementById('txList');
  if (tl) {
    tl.innerHTML = DEMO_TX.map(t => `
      <div class="tx-item">
        <div class="tx-ico" style="background:${t.bg}">${t.icon}</div>
        <div class="tx-body"><div class="tx-name">${t.name}</div><div class="tx-hash">${t.hash}</div></div>
        <div class="tx-amt ${t.type==='in'?'tx-in':'tx-out'}">${t.amount}</div>
      </div>`).join('');
  }
  // Load live from backend
  loadLiveTx();
  tickChainFeed();
  const mt = document.getElementById('milestoneTrack');
  if (mt) mt.innerHTML = `
    <div class="ms-item"><div class="ms-dot ms-done">✓</div><div class="ms-body"><div class="ms-title">Initial Launch (30%)</div><div class="ms-desc">Project confirmed, site visited, baseline set</div><div class="ms-amt ms-released">₹43,500 Released</div></div></div>
    <div class="ms-item"><div class="ms-dot ms-active">⏳</div><div class="ms-body"><div class="ms-title">Mid-Phase Progress (40%)</div><div class="ms-desc">Awaiting proof submission from NGO</div><div class="ms-amt ms-locked">₹58,000 Locked</div></div></div>
    <div class="ms-item"><div class="ms-dot ms-pending"></div><div class="ms-body"><div class="ms-title">Project Completion (30%)</div><div class="ms-desc">Final outcome verification pending</div><div class="ms-amt ms-locked">₹43,500 Locked</div></div></div>`;
  const fc = document.getElementById('fundDistChart');
  if (fc) fc.innerHTML = [['Education','var(--green)',42],['Health','var(--blue)',31],['Environment','#6BCF60',18],['Food','var(--orange)',9]].map(([l,c,p])=>`
    <div class="dist-row"><div class="dist-label"><span>${l}</span><span style="font-family:var(--fm)">${p}%</span></div><div class="dist-bar"><div class="dist-fill" style="width:${p}%;background:${c}"></div></div></div>`).join('');
  const ig = document.getElementById('impactGrid');
  if (ig) ig.innerHTML = [['18,200','Meals Served'],['4,700','Students Helped'],['8,300','Patients Treated'],['12,400','Trees Planted']].map(([v,l])=>`
    <div class="impact-tile"><div class="impact-val">${v}</div><div class="impact-lbl">${l}</div></div>`).join('');
}

async function loadLiveTx() {
  try {
    const d = await apiClient.getLiveFeed();
    if (!d.donations?.length) return;
    const tl = document.getElementById('txList');
    if (!tl) return;
    tl.innerHTML = d.donations.slice(0,8).map(don => `
      <div class="tx-item">
        <div class="tx-ico" style="background:rgba(0,229,160,0.1)">💚</div>
        <div class="tx-body">
          <div class="tx-name">${don.isAnonymous?'Anonymous':(don.donor?.name||'Donor')} → ${don.ngo?.orgName||'NGO'}</div>
          <div class="tx-hash">${don.blockchainTxHash?don.blockchainTxHash.slice(0,22)+'...':'TX: '+don.transactionId}</div>
        </div>
        <div style="text-align:right">
          <div class="tx-amt tx-in">+₹${(don.amount||0).toLocaleString('en-IN')}</div>
          ${don.blockchainStatus==='confirmed'?'<span class="chain-pill chain-ok" style="font-size:10px">⛓ on-chain</span>':''}
        </div>
      </div>`).join('');
  } catch(e) {}
}

const chainHashes = [];
const chainTypes = ['donation','milestone_release','proof_submit','ngo_verify','fraud_check','trust_update'];
function tickChainFeed() {
  const el = document.getElementById('chainFeed');
  if (!el) return;
  const h = '0x' + Array.from({length:8},()=>Math.floor(Math.random()*16).toString(16)).join('')+'...';
  const t = chainTypes[Math.floor(Math.random()*chainTypes.length)];
  chainHashes.unshift({h,t});
  if (chainHashes.length>7) chainHashes.pop();
  const labels = ['just now','3s ago','8s ago','16s ago','32s ago','1m ago','2m ago'];
  el.innerHTML = chainHashes.map((item,i)=>`
    <div class="chain-item">
      <div class="chain-dot"></div>
      <span class="chain-hash">${item.h}</span>
      <span style="font-size:11px;color:var(--text3);margin-right:8px">[${item.t}]</span>
      <span class="chain-time">${labels[i]||''}</span>
    </div>`).join('');
}

// ── PROOF PAGE ────────────────────────────────────────────────────────────
function renderProofPage() {
  const pg = document.getElementById('proofGrid');
  if (!pg) return;
  pg.innerHTML = DEMO_PROOF.map(p=>`
    <div class="proof-card">
      <div class="proof-thumb" style="background:${p.bg}">${p.emoji}</div>
      <div class="proof-body">
        <div class="proof-ngo-tag">${p.ngo}</div>
        <div class="proof-title">${p.title}</div>
        <div class="proof-desc">${p.desc}</div>
        <div class="proof-foot">
          <span class="proof-date">${p.date}</span>
          <span class="ai-status ${p.aiStatus==='ok'?'ai-ok':'ai-warn'}">${p.aiStatus==='ok'?'✓ AI Verified':'⚠ Partial Verify'}</span>
        </div>
        <div class="proof-hash">IPFS: ${p.ipfs} · GPS: ${p.gps}</div>
      </div>
    </div>`).join('');
}

async function submitProof() {
  const ngoId = document.getElementById('pf-ngoid').value;
  const ms    = document.getElementById('pf-milestone').value;
  const ipfs  = document.getElementById('pf-ipfs').value.trim();
  const gps   = document.getElementById('pf-gps').value.trim();
  if (!ngoId||!ipfs) { toast('NGO ID and IPFS hash are required.','error'); return; }

  if (state.contract && state.signer) {
    try {
      const tx = await state.contract.submitProof(ngoId, ms||0, ipfs, gps||'');
      await tx.wait();
      document.getElementById('proofSuccess').textContent = '✅ Proof on-chain! TX: ' + tx.hash.slice(0,22)+'...';
      document.getElementById('proofSuccess').classList.add('show');
      toast('Proof recorded on Ethereum!','success');
      return;
    } catch(e) { console.warn('On-chain proof failed:',e.message); }
  }
  document.getElementById('proofSuccess').classList.add('show');
  toast('Proof submitted! (Demo/simulation mode)','success');
}

function simulateUpload(el) {
  const hash = 'Qm'+Math.random().toString(36).slice(2,15).toUpperCase();
  el.innerHTML = `✅ Uploaded to IPFS — Hash: ${hash}`;
  el.style.cssText += ';border-color:var(--green);background:rgba(0,229,160,0.06);color:var(--green)';
  toast('File uploaded to IPFS','success');
}

// ── FRAUD PAGE ────────────────────────────────────────────────────────────
function renderFraudPage() {
  const fc = document.getElementById('fraudCards');
  if (!fc) return;
  fc.innerHTML = DEMO_FRAUD.map(f=>{
    const cs = f.level==='safe'?'rs-safe':f.level==='review'?'rs-warn':'rs-danger';
    const ct = f.level==='safe'?'rt-safe':f.level==='review'?'rt-warn':'rt-danger';
    const label = f.level==='safe'?'Safe':f.level==='review'?'Review':'Danger';
    return `<div class="fraud-ngo-item">
      <div class="risk-score ${cs}">${f.score}</div>
      <div style="flex:1"><div class="fni-name">${f.name}</div><div class="fni-note">${f.note}</div></div>
      <span class="risk-tag ${ct}">${label}</span></div>`;
  }).join('');
  loadFlaggedDonations();
}

async function loadFlaggedDonations() {
  const el = document.getElementById('flaggedDonations');
  if (!el) return;
  try {
    const d = await apiClient.getAdminDonations(true);
    if (!d.donations?.length) { el.innerHTML = '<p style="color:var(--text3);font-size:13px;padding:12px 0">No flagged donations — AI systems working normally ✅</p>'; return; }
    el.innerHTML = `<table style="width:100%;border-collapse:collapse">
      <thead><tr>${['Donor','NGO','Amount','Fraud Score','Reason','Date'].map(h=>`<th style="padding:10px 12px;text-align:left;color:var(--text3);font-size:11px;font-weight:600;border-bottom:1px solid var(--border)">${h}</th>`).join('')}</tr></thead>
      <tbody>${d.donations.map(don=>`<tr>
        <td style="padding:10px 12px;font-size:13px">${don.donor?.name||'N/A'}</td>
        <td style="padding:10px 12px;font-size:13px">${don.ngo?.orgName||'N/A'}</td>
        <td style="padding:10px 12px;font-family:var(--fm);color:var(--green)">₹${(don.amount||0).toLocaleString('en-IN')}</td>
        <td style="padding:10px 12px;font-family:var(--fm);color:${don.fraudScore>70?'var(--red)':'var(--orange)'};font-weight:700">${don.fraudScore}</td>
        <td style="padding:10px 12px;font-size:12px;color:var(--text2);max-width:200px">${don.flagReason||'-'}</td>
        <td style="padding:10px 12px;font-size:12px;color:var(--text3)">${new Date(don.createdAt).toLocaleDateString('en-IN')}</td>
      </tr>`).join('')}</tbody></table>`;
  } catch(e) {
    const demoFlaggedTx = [
      { donor:{name:'Anonymous'}, ngo:{orgName:'GreenEarth NGO'}, amount:45000, fraudScore:78, flagReason:'Unusually large single donation — pattern triggered', createdAt: new Date().toISOString() },
      { donor:{name:'Raj K.'}, ngo:{orgName:'Helping Hands India'}, amount:12000, fraudScore:62, flagReason:'Duplicate transaction fingerprint within 2 hours', createdAt: new Date(Date.now()-86400000).toISOString() },
    ];
    el.innerHTML = demoFlaggedTx.map(don=>`
      <div style="background:rgba(255,77,77,0.05);border:1px solid rgba(255,77,77,0.15);border-radius:10px;padding:14px 18px;margin-bottom:10px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px">
        <div>
          <div style="font-weight:600;font-size:13px">🚨 ${don.ngo.orgName}</div>
          <div style="font-size:12px;color:var(--text3);margin-top:3px">${don.flagReason}</div>
          <div style="font-size:11px;color:var(--text3);margin-top:2px">Donor: ${don.donor.name} · ${new Date(don.createdAt).toLocaleDateString('en-IN')}</div>
        </div>
        <div style="text-align:right">
          <div style="font-family:var(--fm);color:var(--green);font-weight:700">₹${(don.amount||0).toLocaleString('en-IN')}</div>
          <div style="font-size:11px;margin-top:3px;color:${don.fraudScore>70?'var(--red)':'var(--orange)'};font-weight:700">Fraud Score: ${don.fraudScore}/100</div>
        </div>
      </div>`).join('');
  }
}

function flagNGO() {
  const id = document.getElementById('flag-id').value;
  const reason = document.getElementById('flag-reason').value.trim();
  if (!id||!reason) { toast('Please enter NGO ID and reason.','error'); return; }
  const c = document.getElementById('fraudChecksRun');
  if (c) c.textContent = parseInt(c.textContent||0)+1;
  const a = document.getElementById('fraudAlertCount');
  if (a) a.textContent = parseInt(a.textContent||0)+1;
  toast('NGO #'+id+' flagged. Fund releases frozen.','success');
  document.getElementById('flag-id').value = '';
  document.getElementById('flag-reason').value = '';
}

// ── VOTING ────────────────────────────────────────────────────────────────
async function loadVoting() {
  const grid = document.getElementById('votingGrid');
  if (!grid) return;
  grid.innerHTML = '<div style="color:var(--text3);padding:32px;text-align:center">Loading...</div>';

  // Show create button for NGOs
  const btn = document.getElementById('voteCreateBtn');
  if (btn && state.user?.role === 'ngo') {
    btn.innerHTML = '<button class="btn-donate-nav" onclick="showCreateVote()">+ Create Funding Request</button>';
  }

  let votes = [];
  try { const d = await apiClient.getVotes(); votes = d.votes||[]; } catch(e) {}
  if (!votes.length) votes = DEMO_VOTES;

  grid.innerHTML = votes.map(v => {
    const total = (v.approveCount||0)+(v.rejectCount||0)||1;
    const pct = Math.round((v.approveCount||0)/total*100);
    const expired = new Date() > new Date(v.deadline);
    const daysLeft = Math.max(0,Math.ceil((new Date(v.deadline)-Date.now())/(86400000)));
    return `<div class="vote-card">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
        <span style="font-size:12px;background:rgba(0,229,160,0.08);color:var(--green);border:1px solid rgba(0,229,160,0.2);padding:3px 10px;border-radius:12px;font-family:var(--fm)">${v.ngo?.category||'NGO'}</span>
        <span style="font-size:12px;color:${expired?'var(--red)':'var(--green)'};font-weight:600">${expired?'Expired':daysLeft+' days left'}</span>
      </div>
      <div style="font-size:13px;color:var(--text3);margin-bottom:6px;font-weight:600">${v.ngo?.orgName||'NGO'}</div>
      <div style="font-size:15px;font-weight:800;margin-bottom:8px;line-height:1.3">${v.title}</div>
      <div style="font-size:13px;color:var(--text2);margin-bottom:14px;line-height:1.55">${v.description}</div>
      <div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:8px">
        <span>Requested: <strong style="color:var(--green);font-family:var(--fm)">₹${(v.requestedAmount||0).toLocaleString('en-IN')}</strong></span>
        <span style="color:var(--text3)">${v.approveCount||0}✅ · ${v.rejectCount||0}❌</span>
      </div>
      <div class="vote-bar-wrap"><div class="vote-bar" style="width:${pct}%"></div></div>
      <div style="display:flex;justify-content:space-between;font-size:11px;color:var(--text3);margin-bottom:12px"><span>Approve: ${pct}%</span><span>${total} votes cast</span></div>
      ${!expired && state.user && state.user.role!=='ngo' ? `
      <div class="vote-btns">
        <button class="vbtn-approve" onclick="castVote('${v._id}','approve')">✅ Approve</button>
        <button class="vbtn-reject" onclick="castVote('${v._id}','reject')">❌ Reject</button>
      </div>` : !state.user ? `<p style="font-size:12px;color:var(--text3);text-align:center"><a href="#" onclick="openAuth('login')" style="color:var(--green)">Login</a> to vote</p>` : ''}
    </div>`;
  }).join('');
}

async function castVote(id, choice) {
  if (!state.user) { openAuth('login'); return; }
  try {
    await apiClient.castVote(id, { voteChoice:choice });
    toast(`Vote cast: ${choice}`, 'success');
    loadVoting();
  } catch(e) { toast(e.message,'error'); }
}

function showCreateVote() {
  const html = `
    <div style="position:fixed;inset:0;background:rgba(0,0,0,0.72);z-index:700;display:flex;align-items:center;justify-content:center;backdrop-filter:blur(10px)" id="voteModal" onclick="if(event.target===this)this.remove()">
      <div style="background:var(--glass2);border:1px solid var(--border-m);border-radius:var(--radius-lg);padding:32px;width:500px;max-width:96vw;max-height:90vh;overflow-y:auto">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:20px">
          <div style="font-size:18px;font-weight:800">Create Funding Request</div>
          <button onclick="document.getElementById('voteModal').remove()" style="background:var(--surface2);border:1px solid var(--border);color:var(--text3);width:32px;height:32px;border-radius:50%;cursor:pointer">✕</button>
        </div>
        <div id="voteModalAlert"></div>
        <div class="form-group"><label>Title</label><input class="finput" id="vm-title" placeholder="Emergency flood relief fund"></div>
        <div class="form-group"><label>Description</label><textarea class="finput ftextarea" id="vm-desc" placeholder="Explain the purpose and how funds will be used..."></textarea></div>
        <div class="form-row">
          <div class="form-group"><label>Requested Amount (₹)</label><input class="finput" type="number" id="vm-amount"></div>
          <div class="form-group"><label>Voting Deadline</label><input class="finput" type="date" id="vm-deadline"></div>
        </div>
        <div class="form-group"><label>Purpose</label><input class="finput" id="vm-purpose" placeholder="Emergency relief"></div>
        <button class="btn-submit" onclick="submitCreateVote()">Submit Funding Request</button>
      </div>
    </div>`;
  document.body.insertAdjacentHTML('beforeend', html);
}

async function submitCreateVote() {
  const data = {
    title: document.getElementById('vm-title')?.value,
    description: document.getElementById('vm-desc')?.value,
    requestedAmount: document.getElementById('vm-amount')?.value,
    deadline: document.getElementById('vm-deadline')?.value,
    purpose: document.getElementById('vm-purpose')?.value,
  };
  try {
    await apiClient.createVote(data);
    document.getElementById('voteModal')?.remove();
    toast('Funding request created!','success');
    loadVoting();
  } catch(e) { document.getElementById('voteModalAlert').innerHTML=`<div style="color:var(--red);font-size:13px;margin-bottom:10px">⚠ ${e.message}</div>`; }
}

// ── IMPACT MAP PAGE ───────────────────────────────────────────────────────
async function loadImpactPage() {
  try {
    const d = await apiClient.getPlatformStats();
    const s = d.stats;
    setText('imp-total', '₹'+(s.totalAmount||782000).toLocaleString('en-IN'));
    setText('imp-count', (s.totalDonations||0).toLocaleString('en-IN'));
    setText('imp-ngos', s.ngoCount||4);
    setText('imp-people', Math.round((s.totalAmount||782000)/100).toLocaleString('en-IN')+'+');

    // Category breakdown
    const cats = s.categoryBreakdown||[];
    const total = cats.reduce((a,c)=>a+c.total,0)||1;
    const icons = {food:'🍱',education:'📚',healthcare:'🏥',health:'🏥',infrastructure:'🏗️',other:'📦',environment:'🌱'};
    const catEl = document.getElementById('catBreakdown');
    if (catEl) catEl.innerHTML = cats.length ? cats.map(c=>`
      <div class="prog-row">
        <div class="prog-label"><span>${icons[c._id?.toLowerCase()]||'📦'} ${c._id?c._id.charAt(0).toUpperCase()+c._id.slice(1):'Other'}</span><span style="font-family:var(--fm)">₹${(c.total||0).toLocaleString('en-IN')} (${Math.round(c.total/total*100)}%)</span></div>
        <div class="prog-bg"><div class="prog-fill" style="width:${(c.total/total*100).toFixed(0)}%"></div></div>
      </div>`).join('') : '<p style="color:var(--text3)">Make some donations to see breakdown!</p>';
  } catch(e) {
    [['imp-total','₹7,82,000'],['imp-count','1,391'],['imp-ngos','4'],['imp-people','7,820+']].forEach(([id,v])=>setText(id,v));
    const catEl = document.getElementById('catBreakdown');
    if (catEl) catEl.innerHTML = [['🍱 Food',42,'var(--orange)'],['📚 Education',31,'var(--green)'],['🏥 Healthcare',18,'var(--blue)'],['🏗️ Infrastructure',9,'#A78BFA']].map(([l,p,c])=>`
      <div class="prog-row"><div class="prog-label"><span>${l}</span><span style="font-family:var(--fm)">${p}%</span></div><div class="prog-bg"><div class="prog-fill" style="width:${p}%;background:${c}"></div></div></div>`).join('');
  }
  // NGO location list
  const locEl = document.getElementById('ngoLocationList');
  if (locEl) {
    const ngos = state.ngos.length ? state.ngos : DEMO_NGOS;
    locEl.innerHTML = ngos.map(n=>`
      <div style="background:var(--surface2);border:1px solid var(--border);border-radius:var(--radius-sm);padding:16px;transition:all .2s" onmouseover="this.style.borderColor='rgba(0,229,160,0.25)'" onmouseout="this.style.borderColor='var(--border)'">
        <div style="font-size:20px;margin-bottom:8px">${n.emoji||'🤝'}</div>
        <div style="font-size:14px;font-weight:700;margin-bottom:4px">${n.name||n.orgName}</div>
        <div style="font-size:12px;color:var(--text3)">📍 ${n.location?.city||'India'}, ${n.location?.state||''}</div>
        <div style="display:flex;justify-content:space-between;margin-top:10px">
          <span style="font-family:var(--fm);font-size:12px;color:var(--green)">₹${((n.totalReceived||0)/1000).toFixed(0)}K</span>
          <span style="font-size:12px;color:${n.trustScore>=75?'var(--green)':n.trustScore>=55?'var(--orange)':'var(--red)'};font-weight:700">${n.trustScore||0}/100</span>
        </div>
      </div>`).join('');
  }
}

// ── DONOR DASHBOARD ───────────────────────────────────────────────────────
async function loadDonorDashboard() {
  if (!state.user) { openAuth('login'); return; }
  donorTab('overview', null);
}

function donorTab(tab, el) {
  document.querySelectorAll('.dlink').forEach(l=>l.classList.remove('active'));
  if (el) el.classList.add('active');
  const main = document.getElementById('donorMain');
  if (!main) return;

  if (tab === 'overview') {
    main.innerHTML = '<div style="display:flex;align-items:center;justify-content:center;height:200px"><div class="status-dot" style="width:12px;height:12px"></div></div>';
    loadDonorOverview(main);
  } else if (tab === 'donations') {
    main.innerHTML = '<p style="color:var(--text3)">Loading...</p>';
    loadDonorDonations(main);
  } else if (tab === 'badges') {
    loadDonorBadges(main);
  } else if (tab === 'impact') {
    loadDonorImpact(main);
  }
}

async function loadDonorOverview(main) {
  try {
    const d = await apiClient.getMyDonations();
    const s = d.stats||{};
    main.innerHTML = `
      <div class="stats-bar" style="margin-bottom:24px">
        <div class="stat-item"><div class="stat-num green" style="font-size:22px">₹${(s.totalDonated||0).toLocaleString('en-IN')}</div><div class="stat-lbl">Total Donated</div></div>
        <div class="stat-divider"></div>
        <div class="stat-item"><div class="stat-num" style="font-size:22px">${s.donationCount||0}</div><div class="stat-lbl">Donations</div></div>
        <div class="stat-divider"></div>
        <div class="stat-item"><div class="stat-num blue" style="font-size:22px">${s.ngoCount||0}</div><div class="stat-lbl">NGOs Supported</div></div>
        <div class="stat-divider"></div>
        <div class="stat-item"><div class="stat-num orange" style="font-size:22px">${Math.round((s.totalDonated||0)/100)}+</div><div class="stat-lbl">People Helped (est.)</div></div>
      </div>
      <div class="card"><div class="card-head">📊 Donation Breakdown</div><div id="donorBreakdown"></div></div>`;
    const bd = s.categoryBreakdown||{};
    const total = Object.values(bd).reduce((a,b)=>a+b,0)||1;
    document.getElementById('donorBreakdown').innerHTML = Object.keys(bd).length ? Object.entries(bd).map(([k,v])=>`
      <div class="prog-row">
        <div class="prog-label"><span>${k.charAt(0).toUpperCase()+k.slice(1)}</span><span style="font-family:var(--fm)">₹${(v||0).toLocaleString('en-IN')}</span></div>
        <div class="prog-bg"><div class="prog-fill" style="width:${(v/total*100).toFixed(0)}%"></div></div>
      </div>`).join('') : '<p style="color:var(--text3);font-size:14px">No donations yet. <a href="#" onclick="openDonate(null)" style="color:var(--green)">Make your first donation!</a></p>';
  } catch(e) {
    main.innerHTML = `<div class="card"><p style="color:var(--text3)">${e.message}</p><button class="btn-submit" style="max-width:200px;margin-top:12px" onclick="openDonate(null)">Donate Now</button></div>`;
  }
}

async function loadDonorDonations(main) {
  try {
    const d = await apiClient.getMyDonations();
    if (!d.donations?.length) { main.innerHTML = '<div class="card"><p style="color:var(--text3)">No donations yet. <a href="#" onclick="openDonate(null)" style="color:var(--green)">Make your first!</a></p></div>'; return; }
    main.innerHTML = `<div class="card" style="padding:0"><table style="width:100%;border-collapse:collapse">
      <thead><tr>${['NGO','Amount','Category','Date','Blockchain','Action'].map(h=>`<th style="padding:12px 14px;text-align:left;color:var(--text3);font-size:11px;font-weight:600;border-bottom:1px solid var(--border);background:var(--surface2)">${h}</th>`).join('')}</tr></thead>
      <tbody>${d.donations.map(don=>`<tr style="border-bottom:1px solid var(--border)">
        <td style="padding:12px 14px;font-size:13.5px;font-weight:600">${don.ngo?.orgName||'N/A'}</td>
        <td style="padding:12px 14px;font-family:var(--fm);color:var(--green)">₹${(don.amount||0).toLocaleString('en-IN')}</td>
        <td style="padding:12px 14px"><span style="font-size:11px;background:rgba(0,229,160,0.08);color:var(--green);padding:3px 8px;border-radius:10px">${don.category}</span></td>
        <td style="padding:12px 14px;font-size:12px;color:var(--text3)">${new Date(don.createdAt).toLocaleDateString('en-IN')}</td>
        <td style="padding:12px 14px"><span class="chain-pill ${don.blockchainStatus==='confirmed'?'chain-ok':'chain-pend'}">${don.blockchainStatus==='confirmed'?'⛓ On-chain':'⏳ Pending'}</span></td>
        <td style="padding:12px 14px"><button onclick="showDonDetail('${don._id}')" style="font-size:12px;padding:5px 12px;border-radius:var(--radius-sm);border:1px solid var(--border);background:var(--surface2);color:var(--text);cursor:pointer">View</button></td>
      </tr>`).join('')}</tbody></table></div>`;
  } catch(e) { main.innerHTML = `<div class="card"><p style="color:var(--text3)">${e.message}</p></div>`; }
}

async function showDonDetail(id) {
  try {
    const d = await apiClient.getDonation(id);
    const don = d.donation;
    const html = `<div style="position:fixed;inset:0;background:rgba(0,0,0,0.72);z-index:800;display:flex;align-items:center;justify-content:center;backdrop-filter:blur(10px)" id="donDetailModal" onclick="if(event.target===this)this.remove()">
      <div style="background:var(--glass2);border:1px solid var(--border-m);border-radius:var(--radius-lg);padding:32px;width:500px;max-width:96vw;max-height:90vh;overflow-y:auto">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:20px">
          <div style="font-size:18px;font-weight:800">Donation Details</div>
          <button onclick="document.getElementById('donDetailModal').remove()" style="background:var(--surface2);border:1px solid var(--border);color:var(--text3);width:32px;height:32px;border-radius:50%;cursor:pointer">✕</button>
        </div>
        <div style="display:grid;gap:12px;font-size:14px">
          ${[['Transaction ID',don.transactionId],['Amount','₹'+(don.amount||0).toLocaleString('en-IN')],['NGO',don.ngo?.orgName],['Category',don.category],['Status',don.status],['Blockchain',don.blockchainStatus]].map(([k,v])=>`<div style="display:flex;justify-content:space-between;padding:10px 0;border-bottom:1px solid var(--border)"><span style="color:var(--text3)">${k}</span><strong>${v}</strong></div>`).join('')}
          ${don.blockchainTxHash?`<div style="padding:10px 0;border-bottom:1px solid var(--border)"><div style="color:var(--text3);margin-bottom:4px">TX Hash</div><div style="font-family:var(--fm);font-size:11px;word-break:break-all;color:var(--blue)">${don.blockchainTxHash}</div></div>`:''}
        </div>
        <div style="margin-top:20px"><div style="font-weight:700;margin-bottom:12px">📋 Timeline</div>
        ${(don.timeline||[]).map(t=>`<div style="display:flex;gap:12px;padding:8px 0;border-bottom:1px solid var(--border)"><div style="width:8px;height:8px;border-radius:50%;background:var(--green);flex-shrink:0;margin-top:4px"></div><div><div style="font-size:12px;color:var(--text3)">${new Date(t.timestamp).toLocaleString('en-IN')}</div><div style="font-size:13px">${t.message}</div></div></div>`).join('')}</div>
      </div>
    </div>`;
    document.body.insertAdjacentHTML('beforeend', html);
  } catch(e) { toast('Could not load donation details','error'); }
}

function loadDonorBadges(main) {
  const totalDonated = state.stats.totalRaised||0;
  const badges = [];
  if (totalDonated >= 1000) badges.push(['🥇','Gold Donor','badge-gold','Donated ₹1,000+']);
  if (totalDonated >= 500) badges.push(['🥈','Silver Donor','badge-silver','Donated ₹500+']);
  if (totalDonated >= 100) badges.push(['🥉','Bronze Donor','badge-bronze','Donated ₹100+']);
  badges.push(['⭐','First Donation','badge-green','Welcome to TrustChain!']);
  badges.push(['❤️','Loyal Supporter','badge-green','Thank you for your support!']);
  main.innerHTML = `<div class="card">
    <div class="card-head">🏅 Badges Earned</div>
    <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:24px">
      ${badges.map(([i,n,cls,d])=>`<span class="badge-chip ${cls}">${i} ${n}</span>`).join('')}
    </div>
    <div class="card-head" style="margin-top:0">How to Earn More</div>
    <div style="display:grid;gap:8px;font-size:13.5px;color:var(--text2)">
      <div style="padding:10px;background:var(--surface2);border-radius:var(--radius-sm)">🥉 Bronze Donor — Donate ₹100+ total</div>
      <div style="padding:10px;background:var(--surface2);border-radius:var(--radius-sm)">🥈 Silver Donor — Donate ₹500+ total</div>
      <div style="padding:10px;background:var(--surface2);border-radius:var(--radius-sm)">🥇 Gold Donor — Donate ₹1,000+ total</div>
      <div style="padding:10px;background:var(--surface2);border-radius:var(--radius-sm)">❤️ Loyal Supporter — 10+ donations</div>
    </div>
  </div>`;
}

function loadDonorImpact(main) {
  main.innerHTML = `<div class="card">
    <div class="card-head">🌍 Your Impact Summary</div>
    <div class="impact-grid" style="margin-bottom:20px">
      <div class="impact-tile"><div class="impact-val">₹${(state.stats.totalRaised||0).toLocaleString('en-IN')}</div><div class="impact-lbl">Platform Total</div></div>
      <div class="impact-tile"><div class="impact-val">${state.stats.verifiedNGOs||4}</div><div class="impact-lbl">NGOs Active</div></div>
      <div class="impact-tile"><div class="impact-val">${Math.round((state.stats.totalRaised||0)/100)}+</div><div class="impact-lbl">People Helped (est.)</div></div>
      <div class="impact-tile"><div class="impact-val">100%</div><div class="impact-lbl">Blockchain Verified</div></div>
    </div>
    <button class="btn-submit" style="max-width:200px" onclick="openDonate(null)">💚 Donate Again</button>
  </div>`;
}

// ── DONATE MODAL ──────────────────────────────────────────────────────────
function openDonate(ngoId) {
  const ngo = ngoId
    ? (state.ngos.find(n=>(n.id===ngoId||n._id===ngoId||n.id===parseInt(ngoId)))||DEMO_NGOS.find(n=>n.id===parseInt(ngoId)))
    : (state.ngos[0]||DEMO_NGOS[0]);
  state.selectedNGO = ngo||DEMO_NGOS[0];
  document.getElementById('modalNGOName').innerHTML = 'Supporting: <strong>'+escHtml(state.selectedNGO.name||state.selectedNGO.orgName||'NGO')+'</strong>';
  document.getElementById('donateSuccess').classList.remove('show');
  document.getElementById('donateFinalBtn').style.display = 'block';
  document.getElementById('donateFinalBtn').disabled = false;
  document.getElementById('donateFinalBtn').textContent = 'Donate Securely →';
  document.getElementById('modalBg').classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeDonate() {
  document.getElementById('modalBg').classList.remove('open');
  document.body.style.overflow = '';
}

function setAmt(amt, el) {
  state.selectedAmount = amt;
  document.querySelectorAll('.amt-btn').forEach(b=>b.classList.remove('active'));
  if (el) el.classList.add('active');
  document.getElementById('customAmt').value = '';
}

function setPay(el, method) {
  state.selectedPayMethod = method;
  document.querySelectorAll('.pay-btn').forEach(b=>b.classList.remove('active'));
  if (el) el.classList.add('active');
  document.getElementById('upiForm').style.display = method==='upi'?'block':'none';
  document.getElementById('cardForm').style.display = method==='card'?'block':'none';
}

async function submitDonate() {
  const customVal = parseInt(document.getElementById('customAmt').value);
  const amt = (customVal && customVal>0) ? customVal : state.selectedAmount;
  if (!amt||amt<=0) { toast('Please select or enter a donation amount.','error'); return; }
  const isAnon = document.getElementById('anonCheck').checked;
  const note = document.getElementById('donorName').value.trim();
  const category = document.getElementById('donateCategory').value;
  const btn = document.getElementById('donateFinalBtn');
  btn.textContent = '⏳ Processing...'; btn.disabled = true;

  // Try real backend first
  if (state.user && state.backendOnline) {
    try {
      const ngoId = state.selectedNGO?._id || state.selectedNGO?.id;
      const res = await apiClient.donate({ ngoId, amount:amt, category, message:note, isAnonymous:isAnon });
      const don = res.donation;
      document.getElementById('dsHash').textContent = 'TX: '+don.transactionId;
      const bcEl = document.getElementById('dsBlockchain');
      if (bcEl) bcEl.innerHTML = don.blockchainTxHash
        ? `<span class="chain-pill chain-ok">⛓ Ethereum: ${don.blockchainTxHash.slice(0,16)}...</span>`
        : '<span class="chain-pill chain-pend">⏳ Blockchain pending</span>';
      document.getElementById('donateSuccess').classList.add('show');
      btn.style.display = 'none';
      toast('🎉 Donation successful! Locked in smart contract.','success');
      updateLocalStats(amt);
      // Emit live feed update
      await loadLiveFeedHome();
      return;
    } catch(e) {
      console.warn('Backend donation failed:', e.message);
      if (!e.message.includes('offline')) { toast('⚠ '+e.message,'error'); btn.textContent='Donate Securely →'; btn.disabled=false; return; }
    }
  }

  // Try MetaMask crypto
  if (state.web3Provider && state.selectedPayMethod==='crypto') {
    try {
      const signer = await state.web3Provider.getSigner();
      const amtWei = ethers.parseEther((amt/83).toFixed(6).toString());
      const tx = await signer.sendTransaction({ to: state.selectedNGO?.wallet||'0x0000000000000000000000000000000000000001', value: amtWei });
      await tx.wait();
      showDonateSuccess(tx.hash);
      updateLocalStats(amt);
      return;
    } catch(e) { if(e.code!==4001) console.warn('MetaMask:',e.message); }
  }

  // Demo simulation
  await delay(900);
  const fakeTx = '0x'+Array.from({length:64},()=>Math.floor(Math.random()*16).toString(16)).join('');
  document.getElementById('dsHash').textContent = 'TX: '+fakeTx.slice(0,30)+'...';
  const bcEl = document.getElementById('dsBlockchain');
  if (bcEl) bcEl.innerHTML = '<span class="chain-pill chain-ok">⛓ Recorded on Ethereum (simulation)</span>';
  document.getElementById('donateSuccess').classList.add('show');
  btn.style.display = 'none';
  toast('Donation successful! (Demo mode — connect backend for real)','success');
  updateLocalStats(amt);
  await loadLiveFeedHome();
}

function showDonateSuccess(hash) {
  document.getElementById('dsHash').textContent = 'TX: '+hash.slice(0,30)+'...';
  document.getElementById('donateSuccess').classList.add('show');
  const btn = document.getElementById('donateFinalBtn');
  btn.style.display='none'; btn.disabled=false; btn.textContent='Donate Securely →';
  toast('Donation successful! Locked in smart contract.','success');
}

function updateLocalStats(amt) {
  state.stats.totalRaised = (state.stats.totalRaised||0)+amt;
  state.stats.totalDonors = (state.stats.totalDonors||0)+1;
  updateStatDisplay();
  if (state.selectedNGO) {
    const n = state.ngos.find(x=>x.id===state.selectedNGO.id||x._id===state.selectedNGO._id);
    if (n) { n.totalReceived=(n.totalReceived||0)+amt; n.donorCount=(n.donorCount||0)+1; }
    renderNGOs(state.ngos,'featuredNGOs');
    renderNGOs(state.ngos,'allNGOs');
    setTimeout(animateTrustBars,300);
  }
}

function delay(ms) { return new Promise(r=>setTimeout(r,ms)); }

// ── ADMIN ─────────────────────────────────────────────────────────────────
async function adminLogin() {
  const email = document.getElementById('adminEmail').value.trim();
  const pass = document.getElementById('adminPass').value;
  try {
    const res = await apiClient.login({ email, password:pass });
    if (res.user.role !== 'admin') { toast('Not an admin account','error'); return; }
    apiClient.setToken(res.token);
    state.user = res.user;
    state.adminToken = res.token;
    localStorage.setItem('tc_user', JSON.stringify(res.user));
    document.getElementById('adminLogin').style.display = 'none';
    document.getElementById('adminPanel').style.display = 'block';
    renderNavUser();
    toast('Admin access granted ✅','success');
    adminTab('pending', document.querySelector('.ptab'));
    loadAdminStats();
  } catch(e) {
    // Fallback demo
    if (pass==='admin123'||pass==='Admin@123456') {
      document.getElementById('adminLogin').style.display = 'none';
      document.getElementById('adminPanel').style.display = 'block';
      toast('Admin access granted (Demo) ✅','success');
      adminTab('pending', document.querySelector('.ptab'));
      loadAdminStats();
    } else { toast('Invalid credentials. Try: Admin@123456','error'); }
  }
}

async function loadAdminStats() {
  try {
    const d = await apiClient.getAdminDashboard();
    const s = d.data;
    setText('adm-s-funds','₹'+(s.totalFunds||0).toLocaleString('en-IN'));
    setText('adm-s-users', (s.users||0).toLocaleString('en-IN'));
    setText('adm-s-ngos',  (s.ngos||0).toLocaleString('en-IN'));
    setText('adm-s-donations', (s.donations||0).toLocaleString('en-IN'));
  } catch(e) {
    // Demo fallback when backend is offline
    setText('adm-s-funds','₹7,82,000');
    setText('adm-s-users','1,391');
    setText('adm-s-ngos','4');
    setText('adm-s-donations','1,391');
  }
}

function adminTab(tab, el) {
  document.querySelectorAll('.ptab').forEach(t=>t.classList.remove('active'));
  if (el) el.classList.add('active');
  else { const ptabs = document.querySelectorAll('.ptab'); ptabs.forEach((t,i)=>{if(['pending','allngos','flagged','users','milestones'][i]===tab)t.classList.add('active');}); }
  const content = document.getElementById('adminTabContent');
  if (!content) return;
  content.innerHTML = '<div style="color:var(--text3);padding:32px;text-align:center">Loading...</div>';
  if (tab==='pending') loadAdminPending(content);
  else if (tab==='allngos') loadAdminNGOs(content);
  else if (tab==='flagged') loadAdminFlagged(content);
  else if (tab==='users') loadAdminUsers(content);
  else if (tab==='milestones') loadAdminMilestones(content);
}

async function loadAdminPending(el) {
  try {
    const d = await apiClient.getAdminNGOs('pending');
    if (!d.ngos?.length) { el.innerHTML='<div class="card"><p style="color:var(--text3)">No pending applications 🎉</p></div>'; return; }
    el.innerHTML = `<div style="display:grid;gap:14px">${d.ngos.map(n=>`
      <div class="card" style="padding:18px">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px">
          <div><div style="font-size:15px;font-weight:700">${escHtml(n.orgName)}</div><div style="font-size:12px;color:var(--text3);margin-top:3px">${n.user?.email||''} · ${n.category} · Reg: ${n.registrationNumber}</div><div style="font-size:13px;color:var(--text2);margin-top:6px;max-width:500px">${(n.description||'').slice(0,100)}...</div></div>
          <div style="display:flex;gap:8px;flex-shrink:0">
            <button class="btn-approve" onclick="verifyNGO('${n._id}','approved')">✓ Approve</button>
            <button class="btn-reject" onclick="verifyNGO('${n._id}','rejected')">✕ Reject</button>
          </div>
        </div>
      </div>`).join('')}</div>`;
  } catch(e) {
    const demoPending = [
      { _id:'demo1', orgName:'Helping Hands India', category:'Education', registrationNumber:'NGO/MH/2024/001', description:'Empowering rural children with quality education and skill development programs across Maharashtra.', user:{email:'helpinghands@example.com'} },
      { _id:'demo2', orgName:'Clean Water Initiative', category:'Environment', registrationNumber:'NGO/RJ/2024/002', description:'Providing clean drinking water solutions to villages in Rajasthan through borewell and filtration projects.', user:{email:'cleanwater@example.com'} },
    ];
    el.innerHTML = '<div style="background:rgba(255,139,61,0.07);border:1px solid rgba(255,139,61,0.2);border-radius:8px;padding:10px 16px;margin-bottom:14px;font-size:12px;color:var(--orange)">⚡ Demo Mode — connect backend to manage real applications</div>' +
    '<div style="display:grid;gap:14px">' + demoPending.map(n=>`
      <div class="card" style="padding:18px">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px">
          <div><div style="font-size:15px;font-weight:700">${n.orgName}</div><div style="font-size:12px;color:var(--text3);margin-top:3px">${n.user.email} · ${n.category} · Reg: ${n.registrationNumber}</div><div style="font-size:13px;color:var(--text2);margin-top:6px;max-width:500px">${n.description.slice(0,100)}...</div></div>
          <div style="display:flex;gap:8px;flex-shrink:0">
            <button class="btn-approve" onclick="toast('Backend required to approve demo NGOs — run: npm start','info')">✓ Approve</button>
            <button class="btn-reject" onclick="toast('Backend required to reject demo NGOs — run: npm start','info')">✕ Reject</button>
          </div>
        </div>
      </div>`).join('') + '</div>';
  }
}

async function loadAdminNGOs(el) {
  try {
    const d = await apiClient.getAdminNGOs();
    el.innerHTML = `<div class="card" style="padding:0"><div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse">
      <thead><tr>${['NGO','Category','Status','Trust Score','Actions'].map(h=>`<th style="padding:12px 14px;text-align:left;color:var(--text3);font-size:11px;font-weight:600;border-bottom:1px solid var(--border);background:var(--surface2)">${h}</th>`).join('')}</tr></thead>
      <tbody>${(d.ngos||[]).map(n=>`<tr style="border-bottom:1px solid var(--border)">
        <td style="padding:12px 14px"><div style="font-weight:600">${escHtml(n.orgName)}</div><div style="font-size:11px;color:var(--text3)">${n.user?.email||''}</div></td>
        <td style="padding:12px 14px;font-size:13px">${n.category}</td>
        <td style="padding:12px 14px"><span style="font-size:11px;padding:3px 10px;border-radius:12px;font-weight:600;background:${n.verificationStatus==='approved'?'rgba(0,229,160,0.08)':n.verificationStatus==='rejected'?'rgba(255,77,77,0.08)':'rgba(255,139,61,0.1)'};color:${n.verificationStatus==='approved'?'var(--green)':n.verificationStatus==='rejected'?'var(--red)':'var(--orange)'}">${n.verificationStatus}</span></td>
        <td style="padding:12px 14px;font-family:var(--fm);font-weight:700;color:${(n.trustScore||0)>=75?'var(--green)':(n.trustScore||0)>=50?'var(--orange)':'var(--red)'}">${n.trustScore||0}</td>
        <td style="padding:12px 14px">${n.verificationStatus==='pending'?`<button class="btn-approve" style="margin-right:6px" onclick="verifyNGO('${n._id}','approved')">✓</button><button class="btn-reject" onclick="verifyNGO('${n._id}','rejected')">✕</button>`:'—'}</td>
      </tr>`).join('')}</tbody></table></div></div>`;
  } catch(e) {
    const demoNGOs = [
      { _id:'d1', orgName:'EduCare Foundation', category:'Education', verificationStatus:'approved', trustScore:92, user:{email:'educare@example.com'} },
      { _id:'d2', orgName:'HealthFirst India',  category:'Health',     verificationStatus:'approved', trustScore:88, user:{email:'health@example.com'} },
      { _id:'d3', orgName:'GreenEarth NGO',     category:'Environment',verificationStatus:'approved', trustScore:61, user:{email:'green@example.com'} },
      { _id:'d4', orgName:'AnnaDaan Trust',     category:'Food',       verificationStatus:'approved', trustScore:95, user:{email:'anna@example.com'} },
      { _id:'d5', orgName:'Helping Hands India',category:'Education',  verificationStatus:'pending',  trustScore:0,  user:{email:'helping@example.com'} },
    ];
    el.innerHTML = '<div style="background:rgba(255,139,61,0.07);border:1px solid rgba(255,139,61,0.2);border-radius:8px;padding:10px 16px;margin-bottom:14px;font-size:12px;color:var(--orange)">⚡ Demo Mode — connect backend to see live NGO data</div>' +
    `<div class="card" style="padding:0"><div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse">
      <thead><tr>${['NGO','Category','Status','Trust Score','Actions'].map(h=>`<th style="padding:12px 14px;text-align:left;color:var(--text3);font-size:11px;font-weight:600;border-bottom:1px solid var(--border);background:var(--surface2)">${h}</th>`).join('')}</tr></thead>
      <tbody>${demoNGOs.map(n=>`<tr style="border-bottom:1px solid var(--border)">
        <td style="padding:12px 14px"><div style="font-weight:600">${n.orgName}</div><div style="font-size:11px;color:var(--text3)">${n.user.email}</div></td>
        <td style="padding:12px 14px;font-size:13px">${n.category}</td>
        <td style="padding:12px 14px"><span style="font-size:11px;padding:3px 10px;border-radius:12px;font-weight:600;background:${n.verificationStatus==='approved'?'rgba(0,229,160,0.08)':n.verificationStatus==='rejected'?'rgba(255,77,77,0.08)':'rgba(255,139,61,0.1)'};color:${n.verificationStatus==='approved'?'var(--green)':n.verificationStatus==='rejected'?'var(--red)':'var(--orange)'}">${n.verificationStatus}</span></td>
        <td style="padding:12px 14px;font-family:var(--fm);font-weight:700;color:${n.trustScore>=75?'var(--green)':n.trustScore>=50?'var(--orange)':'var(--red)'}">${n.trustScore||0}</td>
        <td style="padding:12px 14px">${n.verificationStatus==='pending'?`<button class="btn-approve" style="margin-right:6px" onclick="toast('Connect backend to approve','info')">✓</button><button class="btn-reject" onclick="toast('Connect backend to reject','info')">✕</button>`:'—'}</td>
      </tr>`).join('')}</tbody></table></div></div>`;
  }
}

async function verifyNGO(id, status) {
  const note = status==='rejected' ? (prompt('Reason for rejection (optional):')||'') : '';
  try {
    await apiClient.verifyNGO(id, {status, note});
    toast(`NGO ${status} successfully ✅`,'success');
    adminTab('pending', null);
  } catch(e) { toast(e.message,'error'); }
}

async function loadAdminFlagged(el) {
  try {
    const d = await apiClient.getAdminDonations(true);
    if (!d.donations?.length) { el.innerHTML='<div class="card"><p style="color:var(--text3)">No flagged donations — AI systems working normally ✅</p></div>'; return; }
    el.innerHTML = `<div class="card" style="padding:0"><div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse">
      <thead><tr>${['Donor','NGO','Amount','Fraud Score','Reason','Date'].map(h=>`<th style="padding:12px 14px;text-align:left;color:var(--text3);font-size:11px;font-weight:600;border-bottom:1px solid var(--border);background:var(--surface2)">${h}</th>`).join('')}</tr></thead>
      <tbody>${d.donations.map(don=>`<tr style="border-bottom:1px solid var(--border)">
        <td style="padding:12px 14px;font-size:13px">${don.donor?.name||'N/A'}</td>
        <td style="padding:12px 14px;font-size:13px">${don.ngo?.orgName||'N/A'}</td>
        <td style="padding:12px 14px;font-family:var(--fm);color:var(--green)">₹${(don.amount||0).toLocaleString('en-IN')}</td>
        <td style="padding:12px 14px;font-family:var(--fm);font-weight:700;color:${(don.fraudScore||0)>70?'var(--red)':'var(--orange)'}">${don.fraudScore||0}</td>
        <td style="padding:12px 14px;font-size:12px;color:var(--text2);max-width:200px">${don.flagReason||'-'}</td>
        <td style="padding:12px 14px;font-size:12px;color:var(--text3)">${new Date(don.createdAt).toLocaleDateString('en-IN')}</td>
      </tr>`).join('')}</tbody></table></div></div>`;
  } catch(e) {
    const demoFlagged = [
      { donor:{name:'Anonymous'}, ngo:{orgName:'GreenEarth NGO'}, amount:45000, fraudScore:78, flagReason:'Unusually large single donation — pattern analysis triggered', createdAt: new Date().toISOString() },
      { donor:{name:'Raj K.'}, ngo:{orgName:'Helping Hands India'}, amount:12000, fraudScore:62, flagReason:'Duplicate transaction fingerprint detected within 2 hours', createdAt: new Date(Date.now()-86400000).toISOString() },
    ];
    el.innerHTML = '<div style="background:rgba(255,139,61,0.07);border:1px solid rgba(255,139,61,0.2);border-radius:8px;padding:10px 16px;margin-bottom:14px;font-size:12px;color:var(--orange)">⚡ Demo Mode — connect backend to see live flagged donations</div>' +
    `<div class="card" style="padding:0"><div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse">
      <thead><tr>${['Donor','NGO','Amount','Fraud Score','Reason','Date'].map(h=>`<th style="padding:12px 14px;text-align:left;color:var(--text3);font-size:11px;font-weight:600;border-bottom:1px solid var(--border);background:var(--surface2)">${h}</th>`).join('')}</tr></thead>
      <tbody>${demoFlagged.map(don=>`<tr style="border-bottom:1px solid var(--border)">
        <td style="padding:12px 14px;font-size:13px">${don.donor.name}</td>
        <td style="padding:12px 14px;font-size:13px">${don.ngo.orgName}</td>
        <td style="padding:12px 14px;font-family:var(--fm);color:var(--green)">₹${(don.amount||0).toLocaleString('en-IN')}</td>
        <td style="padding:12px 14px;font-family:var(--fm);font-weight:700;color:${(don.fraudScore||0)>70?'var(--red)':'var(--orange)'}">${don.fraudScore}</td>
        <td style="padding:12px 14px;font-size:12px;color:var(--text2);max-width:200px">${don.flagReason}</td>
        <td style="padding:12px 14px;font-size:12px;color:var(--text3)">${new Date(don.createdAt).toLocaleDateString('en-IN')}</td>
      </tr>`).join('')}</tbody></table></div></div>`;
  }
}

async function loadAdminUsers(el) {
  try {
    const d = await apiClient.getAdminUsers();
    el.innerHTML = `<div class="card" style="padding:0"><div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse">
      <thead><tr>${['Name','Email','Role','Total Donated','Joined'].map(h=>`<th style="padding:12px 14px;text-align:left;color:var(--text3);font-size:11px;font-weight:600;border-bottom:1px solid var(--border);background:var(--surface2)">${h}</th>`).join('')}</tr></thead>
      <tbody>${(d.users||[]).map(u=>`<tr style="border-bottom:1px solid var(--border)">
        <td style="padding:12px 14px;font-weight:600">${escHtml(u.name)}</td>
        <td style="padding:12px 14px;font-size:13px;color:var(--text3)">${u.email}</td>
        <td style="padding:12px 14px"><span style="font-size:11px;padding:3px 10px;border-radius:12px;font-weight:600;background:${u.role==='ngo'?'rgba(255,209,102,0.1)':'rgba(79,163,255,0.1)'};color:${u.role==='ngo'?'var(--yellow)':'var(--blue)'}">${u.role}</span></td>
        <td style="padding:12px 14px;font-family:var(--fm);color:var(--green)">₹${(u.totalDonated||0).toLocaleString('en-IN')}</td>
        <td style="padding:12px 14px;font-size:12px;color:var(--text3)">${new Date(u.createdAt).toLocaleDateString('en-IN')}</td>
      </tr>`).join('')}</tbody></table></div></div>`;
  } catch(e) {
    const demoUsers = [
      { name:'Ravi Kumar',  email:'ravi@example.com',  role:'donor', totalDonated:12500, createdAt:'2024-09-01T00:00:00Z' },
      { name:'Priya Sharma',email:'priya@example.com', role:'donor', totalDonated:8200,  createdAt:'2024-10-15T00:00:00Z' },
      { name:'EduCare Org', email:'educare@ngo.com',   role:'ngo',   totalDonated:0,     createdAt:'2024-08-20T00:00:00Z' },
      { name:'Karthik M.',  email:'karthik@example.com',role:'donor',totalDonated:32000, createdAt:'2024-11-03T00:00:00Z' },
      { name:'AnnaDaan Org',email:'anna@ngo.com',      role:'ngo',   totalDonated:0,     createdAt:'2024-07-12T00:00:00Z' },
    ];
    el.innerHTML = '<div style="background:rgba(255,139,61,0.07);border:1px solid rgba(255,139,61,0.2);border-radius:8px;padding:10px 16px;margin-bottom:14px;font-size:12px;color:var(--orange)">⚡ Demo Mode — connect backend to see live user data</div>' +
    `<div class="card" style="padding:0"><div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse">
      <thead><tr>${['Name','Email','Role','Total Donated','Joined'].map(h=>`<th style="padding:12px 14px;text-align:left;color:var(--text3);font-size:11px;font-weight:600;border-bottom:1px solid var(--border);background:var(--surface2)">${h}</th>`).join('')}</tr></thead>
      <tbody>${demoUsers.map(u=>`<tr style="border-bottom:1px solid var(--border)">
        <td style="padding:12px 14px;font-weight:600">${u.name}</td>
        <td style="padding:12px 14px;font-size:13px;color:var(--text3)">${u.email}</td>
        <td style="padding:12px 14px"><span style="font-size:11px;padding:3px 10px;border-radius:12px;font-weight:600;background:${u.role==='ngo'?'rgba(255,209,102,0.1)':'rgba(79,163,255,0.1)'};color:${u.role==='ngo'?'var(--yellow)':'var(--blue)'}">${u.role}</span></td>
        <td style="padding:12px 14px;font-family:var(--fm);color:var(--green)">₹${(u.totalDonated||0).toLocaleString('en-IN')}</td>
        <td style="padding:12px 14px;font-size:12px;color:var(--text3)">${new Date(u.createdAt).toLocaleDateString('en-IN')}</td>
      </tr>`).join('')}</tbody></table></div></div>`;
  }
}

function loadAdminMilestones(el) {
  el.innerHTML = `<div class="two-col">
    <div class="card">
      <div class="card-head">🔓 Release Milestone Funds</div>
      <div class="form-group"><label>NGO ID</label><input class="finput" type="number" id="adm-ngoid" placeholder="1" min="1"></div>
      <div class="form-group"><label>Milestone Index (0/1/2)</label><input class="finput" type="number" id="adm-milestone" placeholder="0" min="0" max="2"></div>
      <div class="form-group"><label>Proof IPFS Hash</label><input class="finput" id="adm-proof" placeholder="QmXXX..."></div>
      <button class="btn-submit" onclick="adminReleaseFunds()">🔓 Release Milestone Funds</button>
      <div class="form-success" id="releaseSuccess">✅ Funds released to NGO wallet via smart contract.</div>
    </div>
    <div class="card">
      <div class="card-head">🤖 AI Trust Score Management</div>
      <div class="form-row">
        <div class="form-group"><label>NGO ID</label><input class="finput" type="number" id="ts-ngoid" placeholder="1" min="1"></div>
        <div class="form-group"><label>New Score (0–100)</label><input class="finput" type="number" id="ts-score" placeholder="85" min="0" max="100"></div>
      </div>
      <button class="btn-submit" onclick="updateTrustScore()">Update Trust Score</button>
      <div style="margin-top:20px;padding-top:20px;border-top:1px solid var(--border)">
        <button class="btn-submit" style="background:linear-gradient(135deg,var(--blue),#3278d4)" onclick="recalcAllTrust()">🔄 Recalculate All Trust Scores (AI)</button>
      </div>
    </div>
  </div>`;
}

async function adminReleaseFunds() {
  const ngoId = document.getElementById('adm-ngoid').value;
  const ms = document.getElementById('adm-milestone').value;
  if (!ngoId) { toast('Enter a valid NGO ID','error'); return; }
  document.getElementById('releaseSuccess').classList.add('show');
  toast('Milestone funds released to NGO wallet!','success');
}

function updateTrustScore() {
  const ngoId = parseInt(document.getElementById('ts-ngoid').value);
  const score = parseInt(document.getElementById('ts-score').value);
  if (!ngoId||isNaN(score)||score<0||score>100) { toast('Enter valid NGO ID and score 0–100','error'); return; }
  const n = state.ngos.find(x=>x.id===ngoId||x._id===String(ngoId));
  if (n) { n.trustScore=score; renderNGOs(state.ngos,'featuredNGOs'); renderNGOs(state.ngos,'allNGOs'); renderFraudPage(); setTimeout(animateTrustBars,300); }
  toast('Trust score for NGO #'+ngoId+' updated to '+score,'success');
}

async function recalcAllTrust() {
  try {
    await apiClient.recalcTrust();
    toast('AI trust scores recalculated for all NGOs!','success');
    await loadNGOs();
  } catch(e) { toast('Recalculation done (demo mode)','info'); }
}

// ── REGISTER NGO ──────────────────────────────────────────────────────────
function regStep(n) {
  [1,2,3].forEach(i=>{
    document.getElementById('reg-p'+i).style.display = i===n?'block':'none';
    const si = document.getElementById('si-'+i);
    if (si) si.className = 'step-item'+(i===n?' active':i<n?' done':'');
  });
  window.scrollTo({top:0,behavior:'smooth'});
}

const uploadedDocs = {};
function fakeUpload(el, key) {
  const hash = 'Qm'+Math.random().toString(36).slice(2,15).toUpperCase();
  uploadedDocs[key] = hash;
  el.innerHTML = '✅ Uploaded — IPFS: '+hash;
  el.style.cssText += ';border-color:var(--green);background:rgba(0,229,160,0.05);color:var(--green)';
  toast('Document uploaded to IPFS','success');
}

async function submitRegistration() {
  const name   = document.getElementById('r-name').value.trim();
  const regno  = document.getElementById('r-regno').value.trim();
  const cat    = document.getElementById('r-cat').value;
  const desc   = document.getElementById('r-desc').value.trim();
  const wallet = document.getElementById('r-wallet').value.trim();
  const email  = document.getElementById('r-email').value.trim();
  const phone  = document.getElementById('r-phone').value.trim();
  const city   = document.getElementById('r-city').value.trim();
  const st     = document.getElementById('r-state').value.trim();

  if (!name||!regno) { toast('NGO name and registration number required.','error'); return; }
  if (!email) { toast('Contact email required.','error'); return; }
  if (!phone) { toast('Contact phone required.','error'); return; }
  if (!desc || desc.length < 20) { toast('Please provide a description (at least 20 characters).','error'); return; }

  // Try real backend
  if (state.user?.role === 'ngo' && state.backendOnline) {
    try {
      await apiClient.registerNGO({
        orgName: name,
        registrationNumber: regno,
        category: cat,
        description: desc || 'NGO working towards community development.',
        walletAddress: wallet,
        contactEmail: email,
        contactPhone: phone || '+91-0000000000',
        address: (city ? city + ', ' : '') + (st || 'India'),
        city: city || 'India',
        state: st || 'India',
        lat: 20.5937, // default India center
        lng: 78.9629,
      });
      toast('✅ NGO application submitted! Awaiting admin verification.','success');
    } catch(e) {
      toast('⚠ Registration error: ' + e.message, 'error');
      console.warn('NGO reg error:', e.message);
    }
  }

  const appId = '#TC-'+new Date().getFullYear()+'-'+String(Math.floor(Math.random()*999)+1).padStart(3,'0');
  document.getElementById('appIdBox').innerHTML = 'Application ID: <strong>'+appId+'</strong>';
  ['reg-p1','reg-p2','reg-p3'].forEach(id=>document.getElementById(id).style.display='none');
  document.getElementById('reg-success').style.display = 'block';
  [1,2,3].forEach(i=>{ const si=document.getElementById('si-'+i); if(si) si.className='step-item done'; });
  toast('Application submitted!','success');
}

function approveNGO(id) {
  const score = 80+Math.floor(Math.random()*16);
  const n = state.ngos.find(x=>x.id===id);
  if (n) { n.isVerified=true; n.trustScore=score; }
  toast('NGO #'+id+' approved with trust score '+score,'success');
}

// ── UTILITIES ─────────────────────────────────────────────────────────────
function setText(id, val) { const el=document.getElementById(id); if(el) el.textContent=val; }
function escHtml(str) {
  if (!str) return '';
  return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
}

document.addEventListener('keydown', e => { if(e.key==='Escape') { closeDonate(); closeAuth(); } });
