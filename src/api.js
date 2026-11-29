const API_BASE = '/api';

export function getStoredToken() {
  const t = localStorage.getItem('erp_token');
  return (t && t !== 'undefined' && t !== 'null') ? t : null;
}

export function setStoredToken(token) {
  if (token && token !== 'undefined' && token !== 'null') localStorage.setItem('erp_token', token);
  else localStorage.removeItem('erp_token');
}

export function getStoredUser() {
  try {
    const u = localStorage.getItem('erp_user');
    if (!u || u === 'undefined' || u === 'null') return null;
    const parsed = JSON.parse(u);
    return (parsed && typeof parsed === 'object' && parsed.id) ? parsed : null;
  } catch (e) {
    return null;
  }
}

export function setStoredUser(user) {
  if (user && typeof user === 'object' && user.id) localStorage.setItem('erp_user', JSON.stringify(user));
  else localStorage.removeItem('erp_user');
}

async function fetchWithAuth(endpoint, options = {}) {
  const token = getStoredToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers
  };

  const res = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers
  });

  if (!res.ok) {
    let errMessage = 'Request failed';
    try {
      const err = await res.json();
      errMessage = err.error || errMessage;
    } catch (e) {
      errMessage = await res.text();
    }
    throw new Error(errMessage);
  }

  return res.json();
}

export const api = {
  // Auth
  login: async (username, password) => {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Login failed');
    }
    const data = await res.json();
    setStoredToken(data.token);
    setStoredUser(data.user);
    return data;
  },
  logout: () => {
    setStoredToken(null);
    setStoredUser(null);
  },
  getMe: () => fetchWithAuth('/auth/me'),

  // Masters
  getItems: (category) => fetchWithAuth(`/items${category ? `?category=${category}` : ''}`),
  createItem: (data) => fetchWithAuth('/items', { method: 'POST', body: JSON.stringify(data) }),
  getCustomers: () => fetchWithAuth('/customers'),
  createCustomer: (data) => fetchWithAuth('/customers', { method: 'POST', body: JSON.stringify(data) }),
  getSuppliers: () => fetchWithAuth('/suppliers'),
  createSupplier: (data) => fetchWithAuth('/suppliers', { method: 'POST', body: JSON.stringify(data) }),
  getBoms: () => fetchWithAuth('/boms'),
  createBom: (data) => fetchWithAuth('/boms', { method: 'POST', body: JSON.stringify(data) }),

  // Inventory
  getInventorySummary: () => fetchWithAuth('/inventory/summary'),
  getStockLedger: (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return fetchWithAuth(`/inventory/ledger${q ? `?${q}` : ''}`);
  },
  adjustStock: (data) => fetchWithAuth('/inventory/adjust', { method: 'POST', body: JSON.stringify(data) }),

  // Purchases
  getPurchases: () => fetchWithAuth('/purchases'),
  createPurchase: (data) => fetchWithAuth('/purchases', { method: 'POST', body: JSON.stringify(data) }),

  // Production
  getProductionRuns: () => fetchWithAuth('/production/runs'),
  getProductionRun: (id) => fetchWithAuth(`/production/runs/${id}`),
  createProductionRun: (data) => fetchWithAuth('/production/runs', { method: 'POST', body: JSON.stringify(data) }),

  // Orders
  getOrders: () => fetchWithAuth('/orders'),
  createOrder: (data) => fetchWithAuth('/orders', { method: 'POST', body: JSON.stringify(data) }),
  approveOrder: (id) => fetchWithAuth(`/orders/${id}/approve`, { method: 'POST' }),
  rejectOrder: (id, reason) => fetchWithAuth(`/orders/${id}/reject`, { method: 'POST', body: JSON.stringify({ reason }) }),

  // Invoices
  getInvoices: () => fetchWithAuth('/invoices'),
  createInvoiceFromOrder: (data) => fetchWithAuth('/invoices/create-from-order', { method: 'POST', body: JSON.stringify(data) }),
  dispatchInvoice: (id) => fetchWithAuth(`/invoices/${id}/dispatch`, { method: 'POST' }),
  cancelInvoice: (id, reason) => fetchWithAuth(`/invoices/${id}/cancel`, { method: 'POST', body: JSON.stringify({ reason }) }),

  // Payments
  getPayments: () => fetchWithAuth('/payments'),
  createPayment: (data) => fetchWithAuth('/payments', { method: 'POST', body: JSON.stringify(data) }),
  getAgeing: () => fetchWithAuth('/payments/ageing'),

  // Costing
  getCosting: () => fetchWithAuth('/costing'),

  // Reports
  getSalesReport: (params) => {
    const q = new URLSearchParams(params).toString();
    return fetchWithAuth(`/reports/sales${q ? `?${q}` : ''}`);
  },
  getGstSummary: (params) => {
    const q = new URLSearchParams(params).toString();
    return fetchWithAuth(`/reports/gst-summary${q ? `?${q}` : ''}`);
  },
  getProductionVariance: (params) => {
    const q = new URLSearchParams(params).toString();
    return fetchWithAuth(`/reports/production-variance${q ? `?${q}` : ''}`);
  },

  // Dashboard & Audit
  getDashboard: () => fetchWithAuth('/dashboard'),
  getAuditLogs: () => fetchWithAuth('/audit-logs'),

  // Benchmark
  resetBenchmark: () => fetchWithAuth('/benchmark/reset', { method: 'POST' })
};
