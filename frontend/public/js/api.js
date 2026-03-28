/**
 * TrustChain API Client
 * Automatically detects backend URL.
 * - If served from port 5000 (node server): uses /api (same origin)
 * - If served from another port (Live Server etc.): proxies to localhost:5000/api
 */
const API = (() => {
  // If page is served by the Node backend itself (port 5000), use relative path
  if (window.location.port === '5000' || window.location.port === '') return '/api';
  // Otherwise point directly to the backend
  return 'http://localhost:5000/api';
})();

const apiClient = {
  token: localStorage.getItem('tc_token'),
  setToken(t) { this.token = t; if(t) localStorage.setItem('tc_token',t); else localStorage.removeItem('tc_token'); },

  async req(method, path, data, isForm=false) {
    const headers = {};
    if (this.token) headers['Authorization'] = `Bearer ${this.token}`;
    if (!isForm) headers['Content-Type'] = 'application/json';
    const opts = { method, headers };
    if (data) opts.body = isForm ? data : JSON.stringify(data);
    try {
      const res = await fetch(API + path, opts);
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || 'Request failed');
      return json;
    } catch(e) {
      if (e.message === 'Failed to fetch') throw new Error('Backend offline — running in demo mode');
      throw e;
    }
  },

  get(p) { return this.req('GET',p); },
  post(p,d) { return this.req('POST',p,d); },
  put(p,d) { return this.req('PUT',p,d); },
  postForm(p,d) { return this.req('POST',p,d,true); },

  // Auth
  login(d) { return this.post('/auth/login',d); },
  register(d) { return this.post('/auth/register',d); },
  getMe() { return this.get('/auth/me'); },

  // NGOs
  getNGOs(params={}) { return this.get('/ngos?'+new URLSearchParams(params)); },
  getNGO(id) { return this.get(`/ngos/${id}`); },
  registerNGO(d) { return this.post('/ngos/register',d); },
  getNGOStats() { return this.get('/ngos/my/stats'); },
  uploadProof(fd) { return this.postForm('/ngos/proof',fd); },
  uploadDocs(fd) { return this.postForm('/ngos/documents',fd); },

  // Donations
  donate(d) { return this.post('/donations',d); },
  getMyDonations() { return this.get('/donations/mine'); },
  getDonation(id) { return this.get(`/donations/${id}`); },
  getLiveFeed() { return this.get('/donations/live'); },
  getPlatformStats() { return this.get('/donations/stats'); },

  // Voting
  getVotes() { return this.get('/voting'); },
  createVote(d) { return this.post('/voting',d); },
  castVote(id,d) { return this.post(`/voting/${id}/vote`,d); },

  // Admin
  getAdminDashboard() { return this.get('/admin/dashboard'); },
  getAdminNGOs(s) { return this.get(`/admin/ngos${s?'?status='+s:''}`); },
  verifyNGO(id,d) { return this.put(`/admin/ngos/${id}/verify`,d); },
  getAdminUsers() { return this.get('/admin/users'); },
  getAdminDonations(flagged) { return this.get(`/admin/donations${flagged?'?flagged=true':''}`); },
  recalcTrust() { return this.post('/ai/recalculate-all',{}); },
};
