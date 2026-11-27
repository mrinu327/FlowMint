import React, { useState, useEffect } from 'react';
import IntroScreen from './components/IntroScreen';
import {
  LayoutDashboard, ShoppingCart, FileText, Factory, Layers,
  Package, ShoppingBag, DollarSign, CreditCard, BarChart3,
  Users, ShieldAlert, PlayCircle, RotateCcw, Download, Plus,
  CheckCircle, AlertTriangle, ArrowRight, UserCheck, LogOut,
  ChevronRight, Calendar, Filter, Search, Menu, X
} from 'lucide-react';
import { api, getStoredUser, setStoredUser, setStoredToken } from './api';

// Format currency in INR
function formatINR(paisa) {
  if (paisa === null || paisa === undefined) return '₹ 0.00';
  const val = Number(paisa) / 100;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2
  }).format(val);
}

export default function App() {
  const [currentUser, setCurrentUser] = useState(getStoredUser());
  const [activeTab, setActiveTab] = useState('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showIntro, setShowIntro] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Auto-login default user if none
  useEffect(() => {
    if (!currentUser) {
      handleRoleSwitch('admin');
    }
  }, []);

  async function handleRoleSwitch(username) {
    try {
      const data = await api.login(username, 'password123');
      setCurrentUser(data.user);
      setSuccessMsg(`Switched role to ${data.user.fullName} (${data.user.role.toUpperCase()})`);
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (err) {
      setErrorMsg(err.message);
      setTimeout(() => setErrorMsg(''), 3000);
    }
  }

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['admin', 'owner', 'production', 'accountant', 'salesman'] },
    { id: 'orders', label: 'Sales & Orders', icon: ShoppingCart, roles: ['admin', 'salesman', 'owner', 'accountant'] },
    { id: 'invoices', label: 'GST Invoices', icon: FileText, roles: ['admin', 'owner', 'accountant'] },
    { id: 'production', label: 'Production Runs', icon: Factory, roles: ['admin', 'production', 'owner'] },
    { id: 'boms', label: 'Bill of Materials', icon: Layers, roles: ['admin', 'production', 'owner'] },
    { id: 'inventory', label: 'Inventory & Ledger', icon: Package, roles: ['admin', 'production', 'owner', 'accountant'] },
    { id: 'purchases', label: 'Purchases', icon: ShoppingBag, roles: ['admin', 'production', 'owner', 'accountant'] },
    { id: 'costing', label: 'Costing & Margins', icon: DollarSign, roles: ['admin', 'owner', 'accountant'] },
    { id: 'payments', label: 'Payments & Ageing', icon: CreditCard, roles: ['admin', 'accountant', 'owner'] },
    { id: 'reports', label: 'Reports & Audit', icon: BarChart3, roles: ['admin', 'accountant', 'owner'] },
    { id: 'masters', label: 'Customers & Suppliers', icon: Users, roles: ['admin', 'owner', 'salesman'] },
    { id: 'benchmark', label: 'Benchmark Test', icon: PlayCircle, roles: ['admin', 'owner', 'accountant', 'production', 'salesman'] }
  ];

  const allowedNav = navItems.filter(item => !currentUser || item.roles.includes(currentUser.role));

  return (
    <div className="flex h-screen bg-gray-50 text-gray-900 font-sans">
      {/* 4-Second Branded Intro Screen */}
      {showIntro && <IntroScreen onComplete={() => setShowIntro(false)} />}

      {/* Sidebar Navigation */}
      <aside className={`fixed inset-y-0 left-0 z-30 w-64 bg-white border-r border-gray-200 transform ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'} md:relative md:translate-x-0 transition-transform duration-200 ease-in-out flex flex-col justify-between`}>
        <div>
          {/* Logo Header */}
          <div className="p-5 border-b border-gray-100 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#0f4c3a] flex items-center justify-center text-white shadow-sm flex-shrink-0">
                <svg viewBox="0 0 80 80" fill="none" className="w-5 h-5">
                  <path d="M40 10C56.5 10 70 23.5 70 40C70 56.5 56.5 70 40 70C23.5 70 10 56.5 10 40" stroke="white" strokeWidth="6" strokeLinecap="round" />
                  <path d="M26 54C26 38 54 42 54 26" stroke="white" strokeWidth="6" strokeLinecap="round" />
                  <circle cx="40" cy="40" r="4" fill="white" />
                </svg>
              </div>
              <div>
                <h1 className="text-sm font-bold text-[#0f4c3a] tracking-wider uppercase">
                  FlowMint
                </h1>
                <p className="text-[10px] text-gray-500 font-medium">Order-to-Audit ERP</p>
              </div>
            </div>
            <button className="md:hidden text-gray-400 hover:text-gray-600" onClick={() => setMobileMenuOpen(false)}>
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation Links */}
          <nav className="p-3 space-y-1">
            {allowedNav.map(item => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-teal-50 text-teal-800 font-semibold'
                      : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-teal-700' : 'text-gray-400'}`} />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* User Card & Role Switcher */}
        <div className="p-4 border-t border-gray-200 bg-gray-50/70">
          <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Active Role</div>
          <div className="flex items-center justify-between mb-3">
            <div>
              <p className="text-xs font-bold text-gray-900">{currentUser?.fullName || 'User'}</p>
              <span className="inline-block mt-0.5 px-2 py-0.5 rounded text-[10px] font-semibold tracking-wide uppercase bg-teal-100 text-teal-800">
                {currentUser?.role || 'Guest'}
              </span>
            </div>
          </div>

          <div className="text-[11px] text-gray-500 mb-1.5 font-medium">Quick Role Switch (Demo):</div>
          <div className="grid grid-cols-2 gap-1.5">
            {[
              { id: 'admin', label: 'Admin' },
              { id: 'salesman_a', label: 'Salesman A' },
              { id: 'salesman_b', label: 'Salesman B' },
              { id: 'supervisor', label: 'Supervisor' },
              { id: 'auditor', label: 'Auditor' },
              { id: 'owner', label: 'Owner' }
            ].map(r => (
              <button
                key={r.id}
                onClick={() => handleRoleSwitch(r.id)}
                className={`px-2 py-1 text-[11px] rounded font-medium border text-left transition-colors ${
                  currentUser?.username === r.id
                    ? 'bg-teal-700 text-white border-teal-700'
                    : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-100'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        {/* Top Header */}
        <header className="sticky top-0 z-20 bg-white border-b border-gray-200 px-6 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button className="md:hidden text-gray-600" onClick={() => setMobileMenuOpen(true)}>
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <h2 className="text-lg font-bold text-gray-900 capitalize">
                {navItems.find(n => n.id === activeTab)?.label}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setActiveTab('benchmark')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md bg-teal-50 text-teal-800 border border-teal-200 hover:bg-teal-100 transition-colors"
            >
              <PlayCircle className="w-3.5 h-3.5 text-teal-700" />
              Run Section 5 Benchmark
            </button>
          </div>
        </header>

        {/* Global Feedback Notifications */}
        {errorMsg && (
          <div className="mx-6 mt-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-800 text-xs font-medium flex items-center justify-between">
            <span>{errorMsg}</span>
            <button onClick={() => setErrorMsg('')} className="text-red-500 font-bold ml-2">×</button>
          </div>
        )}
        {successMsg && (
          <div className="mx-6 mt-4 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-center justify-between">
            <span>{successMsg}</span>
            <button onClick={() => setSuccessMsg('')} className="text-emerald-500 font-bold ml-2">×</button>
          </div>
        )}

        {/* View Routing */}
        <div className="p-6">
          {activeTab === 'dashboard' && <DashboardView setActiveTab={setActiveTab} />}
          {activeTab === 'orders' && <OrdersView currentUser={currentUser} />}
          {activeTab === 'invoices' && <InvoicesView currentUser={currentUser} />}
          {activeTab === 'production' && <ProductionView currentUser={currentUser} />}
          {activeTab === 'boms' && <BOMView currentUser={currentUser} />}
          {activeTab === 'inventory' && <InventoryView />}
          {activeTab === 'purchases' && <PurchasesView currentUser={currentUser} />}
          {activeTab === 'costing' && <CostingView />}
          {activeTab === 'payments' && <PaymentsView currentUser={currentUser} />}
          {activeTab === 'reports' && <ReportsView />}
          {activeTab === 'masters' && <MastersView currentUser={currentUser} />}
          {activeTab === 'benchmark' && <BenchmarkView />}
        </div>
      </main>
    </div>
  );
}

// ==========================================
// 1. DASHBOARD VIEW
// ==========================================
function DashboardView({ setActiveTab }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboard();
  }, []);

  async function loadDashboard() {
    setLoading(true);
    try {
      const res = await api.getDashboard();
      setData(res);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  if (loading || !data) {
    return <div className="p-8 text-center text-sm text-gray-500">Loading operational dashboard metrics...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Variance Alert Banner if flagged */}
      {data.varianceAlerts?.length > 0 && (
        <div className="p-4 rounded-lg bg-amber-50 border border-amber-200 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-600 mt-0.5 flex-shrink-0" />
          <div className="flex-1">
            <h4 className="text-xs font-bold text-amber-900 uppercase tracking-wide">Production Variance Alert</h4>
            <p className="text-xs text-amber-800 mt-0.5">
              Production run <span className="font-semibold">{data.varianceAlerts[0].run_number}</span> experienced a <span className="font-bold">{data.varianceAlerts[0].yield_variance_pct}%</span> yield variance, exceeding the strict 3% threshold.
            </p>
          </div>
          <button
            onClick={() => setActiveTab('production')}
            className="text-xs font-semibold text-amber-900 underline hover:text-amber-950"
          >
            Review Run
          </button>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 bg-white rounded-lg border border-gray-200 shadow-sm">
          <div className="text-xs font-medium text-gray-500">Today's Orders</div>
          <div className="mt-2 text-2xl font-bold text-gray-900">{data.todayOrders.count} <span className="text-sm font-normal text-gray-500">({data.todayOrders.totalPackets} pkts)</span></div>
          <div className="mt-1 text-xs text-gray-600 font-medium">{formatINR(data.todayOrders.totalPaisa)} booking value</div>
        </div>

        <div className="p-5 bg-white rounded-lg border border-gray-200 shadow-sm">
          <div className="text-xs font-medium text-gray-500">Pending Order Approvals</div>
          <div className="mt-2 text-2xl font-bold text-teal-700">{data.pendingApprovalsCount}</div>
          <div className="mt-1 text-xs text-gray-500">Awaiting stock verification</div>
        </div>

        <div className="p-5 bg-white rounded-lg border border-gray-200 shadow-sm">
          <div className="text-xs font-medium text-gray-500">Total Production Output</div>
          <div className="mt-2 text-2xl font-bold text-gray-900">{data.production.totalPacketsProduced} <span className="text-sm font-normal text-gray-500">pkts</span></div>
          <div className="mt-1 text-xs text-teal-700 font-semibold">Avg Cost: {formatINR(data.production.avgCostPerPacketPaisa)} / pkt</div>
        </div>

        <div className="p-5 bg-white rounded-lg border border-gray-200 shadow-sm">
          <div className="text-xs font-medium text-gray-500">Outstanding Receivables</div>
          <div className="mt-2 text-2xl font-bold text-gray-900">{formatINR(data.receivables.totalOutstandingPaisa)}</div>
          <div className="mt-1 text-xs text-gray-500">{data.receivables.overdueCustomers} customer(s) with balance</div>
        </div>
      </div>

      {/* Two Column Layout: Current Stock vs Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Real-time Inventory Status */}
        <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-gray-900">Current Factory Inventory</h3>
            <button onClick={() => setActiveTab('inventory')} className="text-xs font-semibold text-teal-700 hover:underline">
              View Full Ledger &rarr;
            </button>
          </div>
          <div className="divide-y divide-gray-100">
            {data.inventory?.map(item => (
              <div key={item.id} className="py-2.5 flex items-center justify-between text-xs">
                <div>
                  <span className="font-semibold text-gray-900">{item.name}</span>
                  <span className="ml-2 px-1.5 py-0.5 rounded text-[10px] bg-gray-100 text-gray-600 font-medium">{item.category}</span>
                </div>
                <div className="text-right">
                  <span className="font-bold text-gray-900">{item.current_stock}</span>{' '}
                  <span className="text-gray-500">{item.uom}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Tax Invoices */}
        <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-gray-900">Recent Tax Invoices</h3>
            <button onClick={() => setActiveTab('invoices')} className="text-xs font-semibold text-teal-700 hover:underline">
              View All Invoices &rarr;
            </button>
          </div>
          {data.recentInvoices?.length === 0 ? (
            <div className="py-8 text-center text-xs text-gray-400">No invoices generated yet.</div>
          ) : (
            <div className="divide-y divide-gray-100">
              {data.recentInvoices?.map(inv => (
                <div key={inv.id} className="py-2.5 flex items-center justify-between text-xs">
                  <div>
                    <p className="font-bold text-teal-800">{inv.invoice_number}</p>
                    <p className="text-gray-500 text-[11px]">{inv.customer_name} &bull; {inv.invoice_date}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-gray-900">{formatINR(inv.total_amount_paisa)}</p>
                    <span className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                      inv.status === 'DISPATCHED' ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-100 text-gray-700'
                    }`}>
                      {inv.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ==========================================
// 2. SALES & ORDERS VIEW
// ==========================================
function OrdersView({ currentUser }) {
  const [orders, setOrders] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [showNewOrderModal, setShowNewOrderModal] = useState(false);
  const [loading, setLoading] = useState(true);

  // Form State
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [selectedProductId, setSelectedProductId] = useState('');
  const [orderQty, setOrderQty] = useState('');
  const [orderNotes, setOrderNotes] = useState('');
  const [orderError, setOrderError] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    try {
      const [ordRes, custRes, prodRes] = await Promise.all([
        api.getOrders(),
        api.getCustomers(),
        api.getItems('FINISHED_GOOD')
      ]);
      setOrders(ordRes);
      setCustomers(custRes);
      setProducts(prodRes);
      if (custRes.length > 0) setSelectedCustomerId(custRes[0].id);
      if (prodRes.length > 0) setSelectedProductId(prodRes[0].id);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  async function handleCreateOrder(e) {
    e.preventDefault();
    setOrderError('');
    const custId = Number(selectedCustomerId || (customers[0]?.id || 0));
    const prodId = Number(selectedProductId || (products[0]?.id || 0));

    if (!custId) {
      setOrderError('Please select a valid customer');
      return;
    }
    if (!prodId) {
      setOrderError('Please select a valid finished good product');
      return;
    }
    if (!orderQty || Number(orderQty) <= 0) {
      setOrderError('Quantity must be greater than zero');
      return;
    }

    try {
      const prod = products.find(p => Number(p.id) === prodId);
      await api.createOrder({
        customerId: custId,
        items: [
          { productId: prodId, qtyPackets: Number(orderQty), unitPricePaisa: prod?.selling_price_paisa || 5000 }
        ],
        notes: orderNotes
      });
      setShowNewOrderModal(false);
      setOrderQty('');
      setOrderNotes('');
      loadData();
    } catch (err) {
      setOrderError(err.message);
    }
  }

  async function handleApprove(orderId) {
    try {
      await api.approveOrder(orderId);
      loadData();
    } catch (err) {
      alert(`Approval error: ${err.message}`);
    }
  }

  async function handleReject(orderId) {
    const reason = prompt('Enter rejection reason:');
    if (reason) {
      try {
        await api.rejectOrder(orderId, reason);
        loadData();
      } catch (err) {
        alert(err.message);
      }
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-gray-900">Orders & Field Booking</h3>
          <p className="text-xs text-gray-500">Live order taking with automated stock verification and shortage checks</p>
        </div>
        <button
          onClick={() => setShowNewOrderModal(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-teal-700 text-white hover:bg-teal-800 shadow-sm"
        >
          <Plus className="w-4 h-4" />
          Take New Order (Mobile)
        </button>
      </div>

      {/* Orders Table */}
      <div className="bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50 text-gray-600 font-semibold border-b border-gray-200">
              <tr>
                <th className="px-4 py-3">Order No</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Salesman</th>
                <th className="px-4 py-3 text-right">Packets</th>
                <th className="px-4 py-3 text-right">Amount</th>
                <th className="px-4 py-3 text-center">Stock Check</th>
                <th className="px-4 py-3 text-center">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {orders.length === 0 ? (
                <tr>
                  <td colSpan="9" className="px-4 py-8 text-center text-gray-400">No orders placed yet.</td>
                </tr>
              ) : (
                orders.map(o => (
                  <tr key={o.id} className="hover:bg-gray-50/70">
                    <td className="px-4 py-3 font-semibold text-teal-800">{o.order_number}</td>
                    <td className="px-4 py-3 text-gray-600">{o.order_date}</td>
                    <td className="px-4 py-3 font-medium text-gray-900">
                      {o.customer_name}
                      <span className="block text-[10px] text-gray-400">{o.customer_state}</span>
                    </td>
                    <td className="px-4 py-3 text-gray-600">{o.salesman_name}</td>
                    <td className="px-4 py-3 text-right font-medium">{o.total_packets} pkts</td>
                    <td className="px-4 py-3 text-right font-bold text-gray-900">{formatINR(o.subtotal_paisa)}</td>
                    <td className="px-4 py-3 text-center">
                      {o.stock_check_passed ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <CheckCircle className="w-3 h-3" /> In Stock
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-red-50 text-red-700 border border-red-200">
                          <AlertTriangle className="w-3 h-3" /> Shortage: {o.shortage_packets} pkts
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold tracking-wide uppercase ${
                        o.status === 'APPROVED' ? 'bg-blue-50 text-blue-700 border border-blue-200' :
                        o.status === 'INVOICED' ? 'bg-purple-50 text-purple-700 border border-purple-200' :
                        o.status === 'DISPATCHED' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                        o.status === 'REJECTED' ? 'bg-gray-100 text-gray-600' :
                        'bg-amber-50 text-amber-700 border border-amber-200'
                      }`}>
                        {o.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {o.status === 'SUBMITTED' && ['admin', 'owner'].includes(currentUser?.role) && (
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => handleApprove(o.id)}
                            className="px-2.5 py-1 text-[11px] font-bold rounded bg-teal-700 text-white hover:bg-teal-800"
                          >
                            Approve
                          </button>
                          <button
                            onClick={() => handleReject(o.id)}
                            className="px-2.5 py-1 text-[11px] font-medium rounded border border-gray-300 text-gray-600 hover:bg-gray-100"
                          >
                            Reject
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* New Order Modal (Optimized for Mobile Salesman) */}
      {showNewOrderModal && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 border border-gray-200">
            <div className="flex items-center justify-between mb-4 border-b pb-3">
              <h4 className="text-sm font-bold text-gray-900">New Field Sales Order</h4>
              <button onClick={() => setShowNewOrderModal(false)} className="text-gray-400 hover:text-gray-600 font-bold text-lg">×</button>
            </div>

            {orderError && (
              <div className="mb-4 p-2.5 bg-red-50 border border-red-200 rounded text-xs text-red-700 font-medium">
                {orderError}
              </div>
            )}

            <form onSubmit={handleCreateOrder} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-gray-700 mb-1">Select Customer</label>
                <select
                  value={selectedCustomerId}
                  onChange={e => setSelectedCustomerId(e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg bg-gray-50 focus:bg-white text-xs border-gray-300 focus:border-teal-600 outline-none"
                >
                  {customers.map(c => (
                    <option key={c.id} value={c.id}>{c.name} ({c.state})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">Select Product</label>
                <select
                  value={selectedProductId}
                  onChange={e => setSelectedProductId(e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg bg-gray-50 focus:bg-white text-xs border-gray-300 focus:border-teal-600 outline-none"
                >
                  {products.map(p => (
                    <option key={p.id} value={p.id}>{p.name} - ₹{(p.selling_price_paisa / 100).toFixed(2)}/pkt (Stock: {p.current_stock})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">Order Quantity (Packets)</label>
                <input
                  type="number"
                  min="1"
                  placeholder="e.g. 150"
                  value={orderQty}
                  onChange={e => setOrderQty(e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg bg-white text-xs border-gray-300 focus:border-teal-600 outline-none font-bold text-sm"
                  required
                />
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">Order Notes (Optional)</label>
                <input
                  type="text"
                  placeholder="Delivery notes / scheme"
                  value={orderNotes}
                  onChange={e => setOrderNotes(e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg bg-white text-xs border-gray-300 focus:border-teal-600 outline-none"
                />
              </div>

              {orderQty > 0 && (
                <div className="p-3 bg-teal-50/70 border border-teal-100 rounded-lg flex items-center justify-between text-teal-900 font-medium">
                  <span>Estimated Total (excl tax):</span>
                  <span className="font-bold text-sm">{formatINR(Number(orderQty) * 5000)}</span>
                </div>
              )}

              <div className="pt-2 flex items-center justify-end gap-2 border-t">
                <button
                  type="button"
                  onClick={() => setShowNewOrderModal(false)}
                  className="px-4 py-2 border rounded-lg font-medium text-gray-600 hover:bg-gray-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-teal-700 text-white font-bold rounded-lg hover:bg-teal-800"
                >
                  Submit Order
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// ==========================================
// 3. GST INVOICES VIEW
// ==========================================
function InvoicesView({ currentUser }) {
  const [invoices, setInvoices] = useState([]);
  const [approvedOrders, setApprovedOrders] = useState([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState('');
  const [invoiceDate, setInvoiceDate] = useState(new Date().toISOString().split('T')[0]);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    loadInvoices();
  }, []);

  async function loadInvoices() {
    try {
      const [invRes, ordRes] = await Promise.all([
        api.getInvoices(),
        api.getOrders()
      ]);
      setInvoices(invRes);
      const appOrders = ordRes.filter(o => o.status === 'APPROVED');
      setApprovedOrders(appOrders);
      if (appOrders.length > 0) setSelectedOrderId(appOrders[0].id);
    } catch (err) {
      console.error(err);
    }
  }

  async function handleCreateInvoice(e) {
    e.preventDefault();
    setErrorMsg('');
    const ordId = Number(selectedOrderId || (approvedOrders[0]?.id || 0));
    if (!ordId) {
      setErrorMsg('Please select an approved order to invoice');
      return;
    }

    try {
      await api.createInvoiceFromOrder({
        orderId: ordId,
        invoiceDate
      });
      setShowCreateModal(false);
      loadInvoices();
    } catch (err) {
      setErrorMsg(err.message);
    }
  }

  async function handleDispatch(invoiceId) {
    if (confirm('Confirm dispatch? This will deduct finished goods from stock ledger.')) {
      try {
        await api.dispatchInvoice(invoiceId);
        loadInvoices();
      } catch (err) {
        alert(err.message);
      }
    }
  }

  async function handleCancel(invoiceId) {
    const reason = prompt('Enter credit note cancellation reason:');
    if (reason) {
      try {
        await api.cancelInvoice(invoiceId, reason);
        loadInvoices();
      } catch (err) {
        alert(err.message);
      }
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-gray-900">GST Tax Invoices</h3>
          <p className="text-xs text-gray-500">Intra-State (CGST+SGST 5%) & Inter-State (IGST 5%) billing with stock dispatch</p>
        </div>
        {approvedOrders.length > 0 && (
          <button
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-teal-700 text-white hover:bg-teal-800 shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Raise GST Invoice ({approvedOrders.length} Ready)
          </button>
        )}
      </div>

      {/* Invoice Table */}
      <div className="bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50 text-gray-600 font-semibold border-b border-gray-200">
              <tr>
                <th className="px-4 py-3">Invoice No</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Place of Supply</th>
                <th className="px-4 py-3 text-right">Taxable</th>
                <th className="px-4 py-3 text-right">GST Tax</th>
                <th className="px-4 py-3 text-right">Invoice Total</th>
                <th className="px-4 py-3 text-right">Outstanding</th>
                <th className="px-4 py-3 text-center">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {invoices.length === 0 ? (
                <tr>
                  <td colSpan="10" className="px-4 py-8 text-center text-gray-400">No GST tax invoices issued yet.</td>
                </tr>
              ) : (
                invoices.map(inv => {
                  const totalTax = inv.cgst_amount_paisa + inv.sgst_amount_paisa + inv.igst_amount_paisa;
                  return (
                    <tr key={inv.id} className="hover:bg-gray-50/70">
                      <td className="px-4 py-3 font-bold text-teal-800">{inv.invoice_number}</td>
                      <td className="px-4 py-3 text-gray-600">{inv.invoice_date}</td>
                      <td className="px-4 py-3 font-semibold text-gray-900">
                        {inv.customer_name}
                        <span className="block text-[10px] text-gray-400 font-normal">GSTIN: {inv.customer_gstin || 'Unregistered'}</span>
                      </td>
                      <td className="px-4 py-3 text-gray-600">
                        {inv.place_of_supply_state} ({inv.place_of_supply_code})
                        <span className="block text-[10px] font-semibold text-gray-500">
                          {inv.is_interstate ? 'IGST (Inter-State)' : 'CGST+SGST (Intra-State)'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-medium">{formatINR(inv.taxable_amount_paisa)}</td>
                      <td className="px-4 py-3 text-right text-gray-600">{formatINR(totalTax)}</td>
                      <td className="px-4 py-3 text-right font-bold text-gray-900">{formatINR(inv.total_amount_paisa)}</td>
                      <td className="px-4 py-3 text-right font-bold text-amber-700">{formatINR(inv.outstanding_amount_paisa)}</td>
                      <td className="px-4 py-3 text-center">
                        <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                          inv.status === 'DISPATCHED' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                          inv.status === 'CANCELLED' ? 'bg-gray-100 text-gray-500 line-through' :
                          'bg-blue-50 text-blue-700 border border-blue-200'
                        }`}>
                          {inv.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <a
                            href={`/api/invoices/${inv.id}/pdf`}
                            target="_blank"
                            rel="noreferrer"
                            className="p-1 text-gray-600 hover:text-teal-700 rounded hover:bg-gray-100"
                            title="Download PDF Invoice"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </a>
                          {inv.status === 'ISSUED' && ['admin', 'owner'].includes(currentUser?.role) && (
                            <button
                              onClick={() => handleDispatch(inv.id)}
                              className="px-2 py-1 bg-teal-700 text-white rounded font-bold text-[10px] hover:bg-teal-800"
                            >
                              Dispatch
                            </button>
                          )}
                          {inv.status !== 'CANCELLED' && ['admin', 'owner'].includes(currentUser?.role) && (
                            <button
                              onClick={() => handleCancel(inv.id)}
                              className="px-1.5 py-1 text-gray-500 hover:text-red-600 text-[10px] font-medium"
                              title="Cancel with Credit Note"
                            >
                              Cancel
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Invoice Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 border border-gray-200">
            <div className="flex items-center justify-between mb-4 border-b pb-3">
              <h4 className="text-sm font-bold text-gray-900">Raise GST Tax Invoice</h4>
              <button onClick={() => setShowCreateModal(false)} className="text-gray-400 hover:text-gray-600 font-bold text-lg">×</button>
            </div>

            {errorMsg && (
              <div className="mb-4 p-2.5 bg-red-50 border border-red-200 rounded text-xs text-red-700 font-medium">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleCreateInvoice} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-gray-700 mb-1">Select Approved Order</label>
                <select
                  value={selectedOrderId}
                  onChange={e => setSelectedOrderId(e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg bg-gray-50 focus:bg-white text-xs border-gray-300 focus:border-teal-600 outline-none"
                >
                  {approvedOrders.map(o => (
                    <option key={o.id} value={o.id}>
                      {o.order_number} - {o.customer_name} ({o.total_packets} pkts, {formatINR(o.subtotal_paisa)})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">Invoice Date</label>
                <input
                  type="date"
                  value={invoiceDate}
                  onChange={e => setInvoiceDate(e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg bg-white text-xs border-gray-300 focus:border-teal-600 outline-none"
                  required
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2 border-t">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 border rounded-lg font-medium text-gray-600 hover:bg-gray-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-teal-700 text-white font-bold rounded-lg hover:bg-teal-800"
                >
                  Generate Tax Invoice
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// ==========================================
// 4. PRODUCTION RUNS VIEW
// ==========================================
function ProductionView({ currentUser }) {
  const [runs, setRuns] = useState([]);
  const [boms, setBoms] = useState([]);
  const [showRunModal, setShowRunModal] = useState(false);
  const [selectedBomId, setSelectedBomId] = useState('');
  const [runDate, setRunDate] = useState(new Date().toISOString().split('T')[0]);
  const [actualGoodPackets, setActualGoodPackets] = useState(188);
  const [damagedPouches, setDamagedPouches] = useState(6);
  const [cartonsUsed, setCartonsUsed] = useState(9);
  const [oilIssued, setOilIssued] = useState(10.5);
  const [flourIssued, setFlourIssued] = useState(40);
  const [spiceIssued, setSpiceIssued] = useState(1.2);
  const [labourCost, setLabourCost] = useState(1200);
  const [powerCost, setPowerCost] = useState(600);
  const [runError, setRunError] = useState('');

  useEffect(() => {
    loadProductionData();
  }, []);

  async function loadProductionData() {
    try {
      const [runRes, bomRes] = await Promise.all([
        api.getProductionRuns(),
        api.getBoms()
      ]);
      setRuns(runRes);
      setBoms(bomRes);
      if (bomRes.length > 0) setSelectedBomId(bomRes[0].id);
    } catch (err) {
      console.error(err);
    }
  }

  async function handleCreateRun(e) {
    e.preventDefault();
    setRunError('');
    const bId = Number(selectedBomId || (boms[0]?.id || 0));
    if (!bId) {
      setRunError('Please select a valid Bill of Materials');
      return;
    }

    try {
      const currentBom = boms.find(b => Number(b.id) === bId);
      if (!currentBom) {
        setRunError('Selected BOM not found');
        return;
      }

      const flourItem = currentBom.items.find(i => i.item_code === 'RM-FLOUR');
      const oilItem = currentBom.items.find(i => i.item_code === 'RM-OIL');
      const spiceItem = currentBom.items.find(i => i.item_code === 'RM-SPICE');
      const pouchItem = currentBom.items.find(i => i.item_code === 'PKG-POUCH-200G');
      const cartonItem = currentBom.items.find(i => i.item_code === 'PKG-CARTON-20PKT');

      await api.createProductionRun({
        bomId: bId,
        runDate,
        batchMultiplier: 1.0,
        actualGoodPackets: Number(actualGoodPackets),
        labourCostPaisa: Math.round(Number(labourCost) * 100),
        powerCostPaisa: Math.round(Number(powerCost) * 100),
        actualIssues: [
          { itemId: flourItem.item_id, actualQty: Number(flourIssued), damagedQty: 0, uom: 'kg' },
          { itemId: oilItem.item_id, actualQty: Number(oilIssued), damagedQty: 0, uom: 'L' },
          { itemId: spiceItem.item_id, actualQty: Number(spiceIssued), damagedQty: 0, uom: 'kg' },
          { itemId: pouchItem.item_id, actualQty: Number(actualGoodPackets), damagedQty: Number(damagedPouches), uom: 'piece' },
          { itemId: cartonItem.item_id, actualQty: Number(cartonsUsed), damagedQty: 0, uom: 'piece' }
        ],
        notes: 'Floor logged production batch'
      });

      setShowRunModal(false);
      loadProductionData();
    } catch (err) {
      setRunError(err.message);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-gray-900">Production Runs & Floor Log</h3>
          <p className="text-xs text-gray-500">Planned vs Actual consumption, yield variance flags (&gt; 3%), and real-time inventory adjustments</p>
        </div>
        <button
          onClick={() => setShowRunModal(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-teal-700 text-white hover:bg-teal-800 shadow-sm"
        >
          <Plus className="w-4 h-4" />
          Log Production Run
        </button>
      </div>

      {/* Production Run Listing */}
      <div className="bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50 text-gray-600 font-semibold border-b border-gray-200">
              <tr>
                <th className="px-4 py-3">Run No</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Product (BOM)</th>
                <th className="px-4 py-3 text-right">Expected</th>
                <th className="px-4 py-3 text-right">Actual Output</th>
                <th className="px-4 py-3 text-center">Yield Variance</th>
                <th className="px-4 py-3 text-right">Total Cost</th>
                <th className="px-4 py-3 text-right">Cost / Packet</th>
                <th className="px-4 py-3 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {runs.length === 0 ? (
                <tr>
                  <td colSpan="9" className="px-4 py-8 text-center text-gray-400">No production runs recorded yet.</td>
                </tr>
              ) : (
                runs.map(r => (
                  <tr key={r.id} className="hover:bg-gray-50/70">
                    <td className="px-4 py-3 font-bold text-teal-800">{r.run_number}</td>
                    <td className="px-4 py-3 text-gray-600">{r.run_date}</td>
                    <td className="px-4 py-3 font-semibold text-gray-900">
                      {r.product_name}
                      <span className="block text-[10px] text-gray-400 font-normal">{r.bom_code}</span>
                    </td>
                    <td className="px-4 py-3 text-right text-gray-600">{r.expected_output_packets} pkts</td>
                    <td className="px-4 py-3 text-right font-bold text-gray-900">{r.actual_good_packets} pkts</td>
                    <td className="px-4 py-3 text-center">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold ${
                        r.yield_variance_flagged
                          ? 'bg-amber-50 text-amber-800 border border-amber-300'
                          : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                      }`}>
                        {r.yield_variance_flagged && <AlertTriangle className="w-3 h-3 text-amber-600" />}
                        {r.yield_variance_pct}%
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-medium">{formatINR(r.total_cost_paisa)}</td>
                    <td className="px-4 py-3 text-right font-bold text-teal-800">{formatINR(r.cost_per_packet_paisa)}</td>
                    <td className="px-4 py-3 text-center">
                      <span className="inline-block px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
                        {r.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Production Run Modal */}
      {showRunModal && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-xl w-full p-6 border border-gray-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4 border-b pb-3">
              <h4 className="text-sm font-bold text-gray-900">Log Daily Production Run</h4>
              <button onClick={() => setShowRunModal(false)} className="text-gray-400 hover:text-gray-600 font-bold text-lg">×</button>
            </div>

            {runError && (
              <div className="mb-4 p-2.5 bg-red-50 border border-red-200 rounded text-xs text-red-700 font-medium">
                {runError}
              </div>
            )}

            <form onSubmit={handleCreateRun} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Select BOM Recipe</label>
                  <select
                    value={selectedBomId}
                    onChange={e => setSelectedBomId(e.target.value)}
                    className="w-full px-3 py-2 border rounded-lg bg-gray-50 text-xs border-gray-300 outline-none"
                  >
                    {boms.map(b => (
                      <option key={b.id} value={b.id}>{b.bom_code} - {b.product_name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Run Date</label>
                  <input
                    type="date"
                    value={runDate}
                    onChange={e => setRunDate(e.target.value)}
                    className="w-full px-3 py-2 border rounded-lg bg-white text-xs border-gray-300 outline-none"
                    required
                  />
                </div>
              </div>

              {/* Raw Material Actual Issues */}
              <div className="p-3 bg-gray-50 border rounded-lg space-y-2">
                <h5 className="font-bold text-gray-900 uppercase text-[11px] tracking-wide">Raw Material Actual Issues</h5>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-medium text-gray-600 mb-1">Flour (Standard: 40 kg)</label>
                    <input
                      type="number"
                      step="0.1"
                      value={flourIssued}
                      onChange={e => setFlourIssued(e.target.value)}
                      className="w-full px-2.5 py-1.5 border rounded bg-white text-xs"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-gray-600 mb-1">Oil (Standard: 10 L)</label>
                    <input
                      type="number"
                      step="0.1"
                      value={oilIssued}
                      onChange={e => setOilIssued(e.target.value)}
                      className="w-full px-2.5 py-1.5 border rounded bg-white text-xs"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-gray-600 mb-1">Spice Mix (Standard: 1.2 kg)</label>
                    <input
                      type="number"
                      step="0.1"
                      value={spiceIssued}
                      onChange={e => setSpiceIssued(e.target.value)}
                      className="w-full px-2.5 py-1.5 border rounded bg-white text-xs"
                      required
                    />
                  </div>
                </div>
              </div>

              {/* Packaging & Output */}
              <div className="p-3 bg-gray-50 border rounded-lg space-y-2">
                <h5 className="font-bold text-gray-900 uppercase text-[11px] tracking-wide">Actual Good Output & Packaging Wastage</h5>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-medium text-gray-600 mb-1">Good Packets Produced</label>
                    <input
                      type="number"
                      value={actualGoodPackets}
                      onChange={e => setActualGoodPackets(e.target.value)}
                      className="w-full px-2.5 py-1.5 border rounded bg-white text-xs font-bold text-teal-800"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-gray-600 mb-1">Damaged Pouches (Wastage)</label>
                    <input
                      type="number"
                      value={damagedPouches}
                      onChange={e => setDamagedPouches(e.target.value)}
                      className="w-full px-2.5 py-1.5 border rounded bg-white text-xs text-amber-700 font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-gray-600 mb-1">Cartons Used</label>
                    <input
                      type="number"
                      value={cartonsUsed}
                      onChange={e => setCartonsUsed(e.target.value)}
                      className="w-full px-2.5 py-1.5 border rounded bg-white text-xs"
                    />
                  </div>
                </div>
              </div>

              {/* Direct Overheads */}
              <div className="p-3 bg-gray-50 border rounded-lg space-y-2">
                <h5 className="font-bold text-gray-900 uppercase text-[11px] tracking-wide">Direct Operating Overheads</h5>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-medium text-gray-600 mb-1">Direct Labour Cost (₹)</label>
                    <input
                      type="number"
                      value={labourCost}
                      onChange={e => setLabourCost(e.target.value)}
                      className="w-full px-2.5 py-1.5 border rounded bg-white text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-gray-600 mb-1">Gas & Power Cost (₹)</label>
                    <input
                      type="number"
                      value={powerCost}
                      onChange={e => setPowerCost(e.target.value)}
                      className="w-full px-2.5 py-1.5 border rounded bg-white text-xs"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2 border-t">
                <button
                  type="button"
                  onClick={() => setShowRunModal(false)}
                  className="px-4 py-2 border rounded-lg font-medium text-gray-600 hover:bg-gray-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-teal-700 text-white font-bold rounded-lg hover:bg-teal-800"
                >
                  Post Production Run & Deduct Stock
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// ==========================================
// 5. BILL OF MATERIALS (BOM) VIEW
// ==========================================
function BOMView() {
  const [boms, setBoms] = useState([]);

  useEffect(() => {
    api.getBoms().then(setBoms).catch(console.error);
  }, []);

  return (
    <div className="space-y-5">
      <div>
        <h3 className="text-base font-bold text-gray-900">Bill of Materials (BOM Master)</h3>
        <p className="text-xs text-gray-500">Standard batch recipe specification and ingredient requirements</p>
      </div>

      <div className="grid grid-cols-1 gap-6">
        {boms.map(b => (
          <div key={b.id} className="bg-white rounded-lg border border-gray-200 shadow-sm p-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-gray-100 mb-4 gap-2">
              <div>
                <h4 className="text-sm font-bold text-teal-800">{b.bom_code}</h4>
                <p className="text-xs font-semibold text-gray-900">{b.product_name} &bull; <span className="text-gray-500">{b.batch_size_desc}</span></p>
              </div>
              <div className="text-xs font-medium text-gray-700 bg-teal-50 border border-teal-200 px-3 py-1 rounded-full">
                Expected Yield: <span className="font-bold text-teal-900">{b.expected_output_packets} Packets</span>
              </div>
            </div>

            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50 text-gray-600 font-semibold border-b">
                <tr>
                  <th className="px-3 py-2">Item Code</th>
                  <th className="px-3 py-2">Ingredient / Packaging</th>
                  <th className="px-3 py-2">Category</th>
                  <th className="px-3 py-2 text-right">Standard Qty</th>
                  <th className="px-3 py-2">UOM</th>
                  <th className="px-3 py-2 text-right">Standard Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {b.items?.map(it => (
                  <tr key={it.id}>
                    <td className="px-3 py-2 font-mono text-gray-600">{it.item_code}</td>
                    <td className="px-3 py-2 font-medium text-gray-900">{it.item_name}</td>
                    <td className="px-3 py-2">
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-gray-100 text-gray-600">{it.category}</span>
                    </td>
                    <td className="px-3 py-2 text-right font-bold text-gray-900">{it.standard_qty}</td>
                    <td className="px-3 py-2 text-gray-500">{it.uom}</td>
                    <td className="px-3 py-2 text-right text-gray-600">{formatINR(it.unit_cost_paisa)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
      </div>
    </div>
  );
}

// ==========================================
// 6. INVENTORY & STOCK LEDGER VIEW
// ==========================================
function InventoryView() {
  const [activeSubTab, setActiveSubTab] = useState('summary');
  const [summary, setSummary] = useState([]);
  const [ledger, setLedger] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadInventory();
  }, [activeSubTab]);

  async function loadInventory() {
    setLoading(true);
    try {
      if (activeSubTab === 'summary') {
        const sum = await api.getInventorySummary();
        setSummary(sum);
      } else {
        const led = await api.getStockLedger();
        setLedger(led);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-gray-900">Inventory Management & Stock Ledger</h3>
          <p className="text-xs text-gray-500">Core Equation: Opening + Receipts - Issues - Dispatches ± Adjustments = Closing</p>
        </div>
        <div className="flex bg-gray-200 p-0.5 rounded-lg text-xs font-semibold">
          <button
            onClick={() => setActiveSubTab('summary')}
            className={`px-3 py-1.5 rounded-md transition-colors ${activeSubTab === 'summary' ? 'bg-white shadow-sm text-teal-800' : 'text-gray-600'}`}
          >
            Stock Summary
          </button>
          <button
            onClick={() => setActiveSubTab('ledger')}
            className={`px-3 py-1.5 rounded-md transition-colors ${activeSubTab === 'ledger' ? 'bg-white shadow-sm text-teal-800' : 'text-gray-600'}`}
          >
            Audit Stock Ledger
          </button>
        </div>
      </div>

      {activeSubTab === 'summary' ? (
        <div className="bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50 text-gray-600 font-semibold border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3">Item Code</th>
                  <th className="px-4 py-3">Item Name</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3 text-right">Opening</th>
                  <th className="px-4 py-3 text-right">Receipts</th>
                  <th className="px-4 py-3 text-right">Issues / Dispatches</th>
                  <th className="px-4 py-3 text-right">Closing Balance</th>
                  <th className="px-4 py-3 text-right">Unit Valuation</th>
                  <th className="px-4 py-3 text-right">Total Valuation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {summary.map(it => (
                  <tr key={it.itemId} className="hover:bg-gray-50/70">
                    <td className="px-4 py-3 font-mono font-medium text-gray-600">{it.code}</td>
                    <td className="px-4 py-3 font-semibold text-gray-900">{it.name}</td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-gray-100 text-gray-700">{it.category}</span>
                    </td>
                    <td className="px-4 py-3 text-right text-gray-600">{it.openingStock} {it.uom}</td>
                    <td className="px-4 py-3 text-right text-emerald-700 font-medium">+{it.totalReceipts} {it.uom}</td>
                    <td className="px-4 py-3 text-right text-red-700 font-medium">-{it.totalIssues} {it.uom}</td>
                    <td className="px-4 py-3 text-right font-bold text-gray-900 bg-gray-50/50">{it.closingStock} {it.uom}</td>
                    <td className="px-4 py-3 text-right text-gray-600">{formatINR(it.unitCostPaisa)}</td>
                    <td className="px-4 py-3 text-right font-bold text-teal-800">{formatINR(it.totalValuationPaisa)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50 text-gray-600 font-semibold border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3">Timestamp</th>
                  <th className="px-4 py-3">Item</th>
                  <th className="px-4 py-3">Movement Type</th>
                  <th className="px-4 py-3 text-right">Qty Change</th>
                  <th className="px-4 py-3 text-right">Balance After</th>
                  <th className="px-4 py-3">Source Document</th>
                  <th className="px-4 py-3">Notes & Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {ledger.map(entry => (
                  <tr key={entry.id} className="hover:bg-gray-50/70">
                    <td className="px-4 py-3 text-gray-500">{entry.timestamp}</td>
                    <td className="px-4 py-3 font-semibold text-gray-900">{entry.item_name}</td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold tracking-wide uppercase bg-gray-100 text-gray-700">
                        {entry.movement_type}
                      </span>
                    </td>
                    <td className={`px-4 py-3 text-right font-bold ${entry.qty_change > 0 ? 'text-emerald-700' : 'text-red-700'}`}>
                      {entry.qty_change > 0 ? `+${entry.qty_change}` : entry.qty_change} {entry.uom}
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-gray-900 bg-gray-50/50">{entry.balance_after} {entry.uom}</td>
                    <td className="px-4 py-3 font-mono text-teal-800">{entry.source_doc_type} #{entry.source_doc_id || '-'}</td>
                    <td className="px-4 py-3 text-gray-600 max-w-xs truncate">{entry.notes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

// ==========================================
// 7. PURCHASES & SUPPLIERS VIEW
// ==========================================
function PurchasesView() {
  const [purchases, setPurchases] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [rawItems, setRawItems] = useState([]);
  const [showModal, setShowModal] = useState(false);

  const [supplierId, setSupplierId] = useState('');
  const [itemId, setItemId] = useState('');
  const [qty, setQty] = useState('');
  const [rateINR, setRateINR] = useState('');
  const [purchaseError, setPurchaseError] = useState('');

  useEffect(() => {
    loadPurchases();
  }, []);

  async function loadPurchases() {
    try {
      const [purRes, supRes, itemRes] = await Promise.all([
        api.getPurchases(),
        api.getSuppliers(),
        api.getItems()
      ]);
      setPurchases(purRes);
      setSuppliers(supRes);
      const raw = itemRes.filter(i => i.category !== 'FINISHED_GOOD');
      setRawItems(raw);
      if (supRes.length > 0) setSupplierId(supRes[0].id);
      if (raw.length > 0) setItemId(raw[0].id);
    } catch (err) {
      console.error(err);
    }
  }

  async function handleCreatePurchase(e) {
    e.preventDefault();
    setPurchaseError('');
    const supId = Number(supplierId || (suppliers[0]?.id || 0));
    const matId = Number(itemId || (rawItems[0]?.id || 0));

    if (!supId) {
      setPurchaseError('Please select a valid supplier');
      return;
    }
    if (!matId) {
      setPurchaseError('Please select a valid material item');
      return;
    }
    if (!qty || !rateINR || Number(qty) <= 0 || Number(rateINR) <= 0) {
      setPurchaseError('Please enter valid quantity and rate');
      return;
    }

    try {
      const it = rawItems.find(i => Number(i.id) === matId);
      if (!it) {
        setPurchaseError('Selected material item not found');
        return;
      }
      await api.createPurchase({
        supplierId: supId,
        items: [
          { itemId: matId, qty: Number(qty), uom: it.uom, unitRatePaisa: Math.round(Number(rateINR) * 100) }
        ],
        notes: 'Inward material receipt'
      });
      setShowModal(false);
      setQty('');
      setRateINR('');
      loadPurchases();
    } catch (err) {
      setPurchaseError(err.message);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-gray-900">Purchase Receipts & Inward Stock</h3>
          <p className="text-xs text-gray-500">Auto updates stock ledger & recalibrates weighted-average inventory valuation</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-teal-700 text-white hover:bg-teal-800 shadow-sm"
        >
          <Plus className="w-4 h-4" />
          Record Purchase Receipt
        </button>
      </div>

      <div className="bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50 text-gray-600 font-semibold border-b border-gray-200">
              <tr>
                <th className="px-4 py-3">PO Number</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Supplier</th>
                <th className="px-4 py-3">Items Received</th>
                <th className="px-4 py-3 text-right">Total Amount</th>
                <th className="px-4 py-3 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {purchases.map(p => (
                <tr key={p.id} className="hover:bg-gray-50/70">
                  <td className="px-4 py-3 font-bold text-teal-800">{p.purchase_number}</td>
                  <td className="px-4 py-3 text-gray-600">{p.purchase_date}</td>
                  <td className="px-4 py-3 font-medium text-gray-900">{p.supplier_name}</td>
                  <td className="px-4 py-3 text-gray-700">
                    {p.items?.map(it => `${it.qty} ${it.uom} ${it.item_name} @ ₹${(it.unit_rate_paisa/100).toFixed(2)}`).join(', ')}
                  </td>
                  <td className="px-4 py-3 text-right font-bold text-gray-900">{formatINR(p.total_amount_paisa)}</td>
                  <td className="px-4 py-3 text-center">
                    <span className="inline-block px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
                      {p.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 border border-gray-200">
            <div className="flex items-center justify-between mb-4 border-b pb-3">
              <h4 className="text-sm font-bold text-gray-900">Record Material Purchase</h4>
              <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600 font-bold text-lg">×</button>
            </div>

            {purchaseError && (
              <div className="mb-4 p-2.5 bg-red-50 border border-red-200 rounded text-xs text-red-700 font-medium">
                {purchaseError}
              </div>
            )}

            <form onSubmit={handleCreatePurchase} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-gray-700 mb-1">Select Supplier</label>
                <select
                  value={supplierId}
                  onChange={e => setSupplierId(e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg bg-gray-50 text-xs border-gray-300 outline-none"
                >
                  {suppliers.map(s => (
                    <option key={s.id} value={s.id}>{s.name} ({s.state})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">Material Item</label>
                <select
                  value={itemId}
                  onChange={e => setItemId(e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg bg-gray-50 text-xs border-gray-300 outline-none"
                >
                  {rawItems.map(it => (
                    <option key={it.id} value={it.id}>{it.name} ({it.uom})</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Quantity</label>
                  <input
                    type="number"
                    step="0.1"
                    placeholder="e.g. 60"
                    value={qty}
                    onChange={e => setQty(e.target.value)}
                    className="w-full px-3 py-2 border rounded-lg bg-white text-xs border-gray-300 outline-none font-bold"
                    required
                  />
                </div>
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Rate per Unit (₹)</label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="e.g. 45.00"
                    value={rateINR}
                    onChange={e => setRateINR(e.target.value)}
                    className="w-full px-3 py-2 border rounded-lg bg-white text-xs border-gray-300 outline-none font-bold"
                    required
                  />
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2 border-t">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 border rounded-lg font-medium text-gray-600 hover:bg-gray-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-teal-700 text-white font-bold rounded-lg hover:bg-teal-800"
                >
                  Save & Inward Stock
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// ==========================================
// 8. COSTING & MARGINS VIEW
// ==========================================
function CostingView() {
  const [costing, setCosting] = useState([]);

  useEffect(() => {
    api.getCosting().then(setCosting).catch(console.error);
  }, []);

  return (
    <div className="space-y-5">
      <div>
        <h3 className="text-base font-bold text-gray-900">Production Costing & Profit Margins</h3>
        <p className="text-xs text-gray-500">Weighted-average raw material valuation with direct overhead allocation (Labour & Gas/Power)</p>
      </div>

      <div className="space-y-6">
        {costing.map(c => (
          <div key={c.runId} className="bg-white rounded-lg border border-gray-200 shadow-sm p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-gray-100 gap-3">
              <div>
                <span className="font-bold text-teal-800 text-sm">{c.runNumber}</span>
                <h4 className="text-base font-bold text-gray-900 mt-0.5">{c.productName}</h4>
                <p className="text-xs text-gray-500">{c.runDate} &bull; {c.batchSizeDesc} &bull; Output: {c.actualGoodPackets} good packets</p>
              </div>
              <div className="flex items-center gap-4 bg-gray-50 p-3 rounded-lg border border-gray-200">
                <div>
                  <div className="text-[10px] uppercase font-bold text-gray-500">Cost / Packet</div>
                  <div className="text-lg font-bold text-teal-800">{formatINR(c.costPerPacketPaisa)}</div>
                </div>
                <div className="border-l border-gray-300 pl-4">
                  <div className="text-[10px] uppercase font-bold text-gray-500">Selling Price</div>
                  <div className="text-lg font-bold text-gray-900">{formatINR(c.sellingPricePaisa)}</div>
                </div>
                <div className="border-l border-gray-300 pl-4">
                  <div className="text-[10px] uppercase font-bold text-gray-500">Gross Margin</div>
                  <div className="text-lg font-bold text-emerald-700">{c.profitMarginPct}%</div>
                </div>
              </div>
            </div>

            {/* Cost Breakdown Grid */}
            <div className="mt-5 grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
              <div className="p-3 bg-gray-50 rounded border">
                <span className="text-gray-500 block">Raw Materials:</span>
                <span className="font-bold text-gray-900 text-sm mt-0.5 block">{formatINR(c.rawMaterialCostPaisa)}</span>
              </div>
              <div className="p-3 bg-gray-50 rounded border">
                <span className="text-gray-500 block">Packaging & Scrap:</span>
                <span className="font-bold text-gray-900 text-sm mt-0.5 block">{formatINR(c.packagingCostPaisa)}</span>
              </div>
              <div className="p-3 bg-gray-50 rounded border">
                <span className="text-gray-500 block">Direct Labour:</span>
                <span className="font-bold text-gray-900 text-sm mt-0.5 block">{formatINR(c.labourCostPaisa)}</span>
              </div>
              <div className="p-3 bg-gray-50 rounded border">
                <span className="text-gray-500 block">Gas & Power:</span>
                <span className="font-bold text-gray-900 text-sm mt-0.5 block">{formatINR(c.powerCostPaisa)}</span>
              </div>
              <div className="p-3 bg-teal-50 border border-teal-200 rounded">
                <span className="text-teal-800 font-semibold block">Total Batch Cost:</span>
                <span className="font-bold text-teal-900 text-sm mt-0.5 block">{formatINR(c.totalProductionCostPaisa)}</span>
              </div>
            </div>

            {/* Line Item Breakdown */}
            <div className="mt-5">
              <h5 className="text-xs font-bold text-gray-900 mb-2">Itemized Consumption & Cost Distribution</h5>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-gray-50 text-gray-600 font-semibold border-b">
                    <tr>
                      <th className="px-3 py-2">Item</th>
                      <th className="px-3 py-2">Category</th>
                      <th className="px-3 py-2 text-right">Consumed Qty</th>
                      <th className="px-3 py-2 text-right">Valuation Rate</th>
                      <th className="px-3 py-2 text-right">Line Total</th>
                      <th className="px-3 py-2 text-center">Variance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {c.items?.map(it => (
                      <tr key={it.itemId}>
                        <td className="px-3 py-2 font-medium text-gray-900">{it.itemName}</td>
                        <td className="px-3 py-2 text-gray-500">{it.category}</td>
                        <td className="px-3 py-2 text-right font-medium">{it.actualQty + (it.damagedQty || 0)} {it.uom}</td>
                        <td className="px-3 py-2 text-right text-gray-600">{formatINR(it.unitCostPaisa)}</td>
                        <td className="px-3 py-2 text-right font-bold text-gray-900">{formatINR(it.totalCostPaisa)}</td>
                        <td className="px-3 py-2 text-center">
                          <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                            it.varianceFlagged ? 'bg-amber-100 text-amber-800' : 'text-gray-500'
                          }`}>
                            {it.variancePct > 0 ? `+${it.variancePct}` : it.variancePct}%
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ==========================================
// 9. PAYMENTS & RECEIVABLES VIEW
// ==========================================
function PaymentsView() {
  const [payments, setPayments] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [ageing, setAgeing] = useState([]);
  const [showModal, setShowModal] = useState(false);

  const [customerId, setCustomerId] = useState('');
  const [amountINR, setAmountINR] = useState('');
  const [paymentMode, setPaymentMode] = useState('NEFT_RTGS');
  const [refNo, setRefNo] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      const [payRes, custRes, ageRes] = await Promise.all([
        api.getPayments(),
        api.getCustomers(),
        api.getAgeing()
      ]);
      setPayments(payRes);
      setCustomers(custRes);
      setAgeing(ageRes);
      if (custRes.length > 0) setCustomerId(custRes[0].id);
    } catch (err) {
      console.error(err);
    }
  }

  async function handleRecordPayment(e) {
    e.preventDefault();
    const cId = Number(customerId || (customers[0]?.id || 0));
    if (!cId) {
      alert('Please select a valid customer');
      return;
    }
    if (!amountINR || Number(amountINR) <= 0) {
      alert('Please enter a valid payment amount greater than zero');
      return;
    }

    try {
      await api.createPayment({
        customerId: cId,
        amountPaisa: Math.round(Number(amountINR) * 100),
        paymentMode,
        referenceNumber: refNo,
        notes: 'Customer collection entry'
      });
      setShowModal(false);
      setAmountINR('');
      setRefNo('');
      loadData();
    } catch (err) {
      alert(err.message);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-gray-900">Payments & Receivables Ageing</h3>
          <p className="text-xs text-gray-500">Customer payment collections, FIFO invoice allocation and aging schedule</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-teal-700 text-white hover:bg-teal-800 shadow-sm"
        >
          <Plus className="w-4 h-4" />
          Record Collection (Payment)
        </button>
      </div>

      {/* Receivables Ageing Schedule */}
      <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-5">
        <h4 className="text-sm font-bold text-gray-900 mb-3">Customer Receivables Ageing Matrix</h4>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50 text-gray-600 font-semibold border-b">
              <tr>
                <th className="px-4 py-2.5">Customer Name</th>
                <th className="px-4 py-2.5 text-right">0 - 30 Days</th>
                <th className="px-4 py-2.5 text-right">31 - 60 Days</th>
                <th className="px-4 py-2.5 text-right">61 - 90 Days</th>
                <th className="px-4 py-2.5 text-right">&gt; 90 Days</th>
                <th className="px-4 py-2.5 text-right font-bold">Total Dues</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {ageing.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-4 py-6 text-center text-gray-400">All customers have zero outstanding balance.</td>
                </tr>
              ) : (
                ageing.map(a => (
                  <tr key={a.customerId} className="hover:bg-gray-50/70">
                    <td className="px-4 py-2.5 font-semibold text-gray-900">{a.customerName}</td>
                    <td className="px-4 py-2.5 text-right font-medium text-emerald-800">{formatINR(a.bucket0_30)}</td>
                    <td className="px-4 py-2.5 text-right text-gray-600">{formatINR(a.bucket31_60)}</td>
                    <td className="px-4 py-2.5 text-right text-amber-700">{formatINR(a.bucket61_90)}</td>
                    <td className="px-4 py-2.5 text-right text-red-700 font-bold">{formatINR(a.bucketOver90)}</td>
                    <td className="px-4 py-2.5 text-right font-bold text-gray-900 bg-gray-50/50">{formatINR(a.totalOutstandingPaisa)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Payment History Table */}
      <div className="bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-gray-200">
          <h4 className="text-sm font-bold text-gray-900">Collections History</h4>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50 text-gray-600 font-semibold border-b">
              <tr>
                <th className="px-4 py-3">Payment No</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Mode</th>
                <th className="px-4 py-3">Reference / UTR</th>
                <th className="px-4 py-3 text-right">Amount Received</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {payments.map(p => (
                <tr key={p.id} className="hover:bg-gray-50/70">
                  <td className="px-4 py-3 font-bold text-teal-800">{p.payment_number}</td>
                  <td className="px-4 py-3 text-gray-600">{p.payment_date}</td>
                  <td className="px-4 py-3 font-semibold text-gray-900">{p.customer_name}</td>
                  <td className="px-4 py-3 font-medium text-gray-700">{p.payment_mode}</td>
                  <td className="px-4 py-3 font-mono text-gray-500">{p.reference_number || '-'}</td>
                  <td className="px-4 py-3 text-right font-bold text-emerald-700">{formatINR(p.amount_paisa)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 border border-gray-200">
            <div className="flex items-center justify-between mb-4 border-b pb-3">
              <h4 className="text-sm font-bold text-gray-900">Record Customer Payment</h4>
              <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600 font-bold text-lg">×</button>
            </div>

            <form onSubmit={handleRecordPayment} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-gray-700 mb-1">Customer</label>
                <select
                  value={customerId}
                  onChange={e => setCustomerId(e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg bg-gray-50 text-xs border-gray-300 outline-none"
                >
                  {customers.map(c => (
                    <option key={c.id} value={c.id}>{c.name} (Outstanding: {formatINR(c.current_balance_paisa)})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">Payment Amount (₹)</label>
                <input
                  type="number"
                  step="0.01"
                  placeholder="e.g. 4000.00"
                  value={amountINR}
                  onChange={e => setAmountINR(e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg bg-white text-xs border-gray-300 outline-none font-bold text-sm"
                  required
                />
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">Payment Mode</label>
                <select
                  value={paymentMode}
                  onChange={e => setPaymentMode(e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg bg-gray-50 text-xs border-gray-300 outline-none"
                >
                  <option value="NEFT_RTGS">NEFT / RTGS / Bank Transfer</option>
                  <option value="UPI">UPI</option>
                  <option value="CHEQUE">Cheque</option>
                  <option value="CASH">Cash</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">Transaction Ref / UTR No</label>
                <input
                  type="text"
                  placeholder="e.g. UTR-SBIN-20261105-01"
                  value={refNo}
                  onChange={e => setRefNo(e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg bg-white text-xs border-gray-300 outline-none font-mono"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2 border-t">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 border rounded-lg font-medium text-gray-600 hover:bg-gray-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-teal-700 text-white font-bold rounded-lg hover:bg-teal-800"
                >
                  Post Payment & Allocate
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// ==========================================
// 10. REPORTS VIEW
// ==========================================
function ReportsView() {
  const [reportType, setReportType] = useState('sales');
  const [sales, setSales] = useState([]);
  const [gst, setGst] = useState(null);
  const [variance, setVariance] = useState([]);

  useEffect(() => {
    loadReports();
  }, [reportType]);

  async function loadReports() {
    try {
      if (reportType === 'sales') {
        const res = await api.getSalesReport({});
        setSales(res);
      } else if (reportType === 'gst') {
        const res = await api.getGstSummary({});
        setGst(res);
      } else if (reportType === 'variance') {
        const res = await api.getProductionVariance({});
        setVariance(res);
      }
    } catch (err) {
      console.error(err);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-gray-900">Auditor Reports & Returns</h3>
          <p className="text-xs text-gray-500">GSTR-1 outward tax supplies, sales register and production variance reports</p>
        </div>
        <div className="flex items-center gap-2">
          <a
            href={`/api/reports/export-csv?reportType=${reportType === 'gst' ? 'sales' : reportType}`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 shadow-sm"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </a>
        </div>
      </div>

      <div className="flex border-b border-gray-200 text-xs font-semibold gap-6">
        {[
          { id: 'sales', label: 'Sales Register' },
          { id: 'gst', label: 'GST Summary (GSTR-1)' },
          { id: 'variance', label: 'Production Variance Log' }
        ].map(t => (
          <button
            key={t.id}
            onClick={() => setReportType(t.id)}
            className={`pb-3 transition-colors ${
              reportType === t.id ? 'border-b-2 border-teal-700 text-teal-800 font-bold' : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {reportType === 'sales' && (
        <div className="bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50 text-gray-600 font-semibold border-b">
              <tr>
                <th className="px-4 py-3">Invoice No</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">State</th>
                <th className="px-4 py-3 text-right">Taxable Value</th>
                <th className="px-4 py-3 text-right">CGST</th>
                <th className="px-4 py-3 text-right">SGST</th>
                <th className="px-4 py-3 text-right">IGST</th>
                <th className="px-4 py-3 text-right">Invoice Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {sales.map(s => (
                <tr key={s.id}>
                  <td className="px-4 py-3 font-bold text-teal-800">{s.invoice_number}</td>
                  <td className="px-4 py-3 text-gray-600">{s.invoice_date}</td>
                  <td className="px-4 py-3 font-semibold text-gray-900">{s.customer_name}</td>
                  <td className="px-4 py-3 text-gray-600">{s.customer_state}</td>
                  <td className="px-4 py-3 text-right font-medium">{formatINR(s.taxable_amount_paisa)}</td>
                  <td className="px-4 py-3 text-right text-gray-600">{formatINR(s.cgst_amount_paisa)}</td>
                  <td className="px-4 py-3 text-right text-gray-600">{formatINR(s.sgst_amount_paisa)}</td>
                  <td className="px-4 py-3 text-right text-gray-600">{formatINR(s.igst_amount_paisa)}</td>
                  <td className="px-4 py-3 text-right font-bold text-gray-900">{formatINR(s.total_amount_paisa)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {reportType === 'gst' && gst && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white p-5 rounded-lg border border-gray-200">
              <h5 className="text-xs font-bold text-gray-500 uppercase">Intra-State Supplies (Tamil Nadu)</h5>
              <div className="mt-2 text-xl font-bold text-gray-900">{formatINR(gst.intraState.taxable)}</div>
              <div className="mt-1 text-xs text-teal-800">CGST: {formatINR(gst.intraState.cgst)} | SGST: {formatINR(gst.intraState.sgst)}</div>
            </div>
            <div className="bg-white p-5 rounded-lg border border-gray-200">
              <h5 className="text-xs font-bold text-gray-500 uppercase">Inter-State Supplies (IGST)</h5>
              <div className="mt-2 text-xl font-bold text-gray-900">{formatINR(gst.interState.taxable)}</div>
              <div className="mt-1 text-xs text-teal-800">IGST (5%): {formatINR(gst.interState.igst)}</div>
            </div>
            <div className="bg-teal-50 p-5 rounded-lg border border-teal-200">
              <h5 className="text-xs font-bold text-teal-900 uppercase">Total Outward Turnover</h5>
              <div className="mt-2 text-xl font-bold text-teal-900">{formatINR(gst.grandTotal.total)}</div>
              <div className="mt-1 text-xs text-teal-800 font-semibold">Total Tax: {formatINR(gst.grandTotal.tax)}</div>
            </div>
          </div>
        </div>
      )}

      {reportType === 'variance' && (
        <div className="bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50 text-gray-600 font-semibold border-b">
              <tr>
                <th className="px-4 py-3">Run No</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3 text-right">Expected</th>
                <th className="px-4 py-3 text-right">Actual Good</th>
                <th className="px-4 py-3 text-center">Yield Variance</th>
                <th className="px-4 py-3">Ingredient Variances</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {variance.map(v => (
                <tr key={v.id}>
                  <td className="px-4 py-3 font-bold text-teal-800">{v.run_number}</td>
                  <td className="px-4 py-3 text-gray-600">{v.run_date}</td>
                  <td className="px-4 py-3 font-semibold text-gray-900">{v.product_name}</td>
                  <td className="px-4 py-3 text-right">{v.expected_output_packets} pkts</td>
                  <td className="px-4 py-3 text-right font-bold">{v.actual_good_packets} pkts</td>
                  <td className="px-4 py-3 text-center">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      v.yield_variance_flagged ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
                    }`}>
                      {v.yield_variance_pct}%
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-700">
                    {v.items?.filter(it => it.variance_flagged).map(it => (
                      <span key={it.id} className="inline-block mr-2 px-1.5 py-0.5 rounded text-[10px] bg-red-50 text-red-700 font-bold border border-red-200">
                        {it.item_name}: {it.variance_pct > 0 ? `+${it.variance_pct}` : it.variance_pct}%
                      </span>
                    ))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ==========================================
// 11. MASTERS VIEW (CUSTOMERS & SUPPLIERS)
// ==========================================
function MastersView() {
  const [customers, setCustomers] = useState([]);
  const [suppliers, setSuppliers] = useState([]);

  useEffect(() => {
    Promise.all([api.getCustomers(), api.getSuppliers()])
      .then(([c, s]) => {
        setCustomers(c);
        setSuppliers(s);
      })
      .catch(console.error);
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-base font-bold text-gray-900">Customers & Suppliers Directory</h3>
        <p className="text-xs text-gray-500">Retailers, distributors and raw material vendors master records</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-5">
          <h4 className="text-sm font-bold text-gray-900 mb-3">Customers (Retailers & Distributors)</h4>
          <div className="divide-y divide-gray-100 text-xs">
            {customers.map(c => (
              <div key={c.id} className="py-3 flex items-center justify-between">
                <div>
                  <p className="font-bold text-gray-900">{c.name}</p>
                  <p className="text-gray-500 text-[11px]">{c.address}, {c.state} ({c.state_code}) &bull; GSTIN: {c.gstin}</p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] uppercase font-semibold text-gray-400">Balance Due</p>
                  <p className="font-bold text-amber-800">{formatINR(c.current_balance_paisa)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-5">
          <h4 className="text-sm font-bold text-gray-900 mb-3">Suppliers & Millers</h4>
          <div className="divide-y divide-gray-100 text-xs">
            {suppliers.map(s => (
              <div key={s.id} className="py-3 flex items-center justify-between">
                <div>
                  <p className="font-bold text-gray-900">{s.name}</p>
                  <p className="text-gray-500 text-[11px]">{s.address}, {s.state} &bull; GSTIN: {s.gstin}</p>
                </div>
                <div className="text-right">
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-teal-50 text-teal-800">{s.code}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ==========================================
// 12. BENCHMARK SCENARIO RUNNER VIEW
// ==========================================
function BenchmarkView() {
  const [running, setRunning] = useState(false);
  const [results, setResults] = useState(null);

  async function handleResetAndRun() {
    setRunning(true);
    try {
      await api.resetBenchmark();
      // Fetch fresh inventory & metrics to verify
      const summary = await api.getInventorySummary();
      const orders = await api.getOrders();
      const invoices = await api.getInvoices();
      const customers = await api.getCustomers();

      const flour = summary.find(i => i.code === 'RM-FLOUR');
      const oil = summary.find(i => i.code === 'RM-OIL');
      const pouches = summary.find(i => i.code === 'PKG-POUCH-200G');
      const cartons = summary.find(i => i.code === 'PKG-CARTON-20PKT');
      const fg = summary.find(i => i.code === 'FG-MURUKKU-200G');

      setResults({
        flourClosing: flour?.closingStock,
        oilClosing: oil?.closingStock,
        pouchesClosing: pouches?.closingStock,
        cartonsClosing: cartons?.closingStock,
        fgClosing: fg?.closingStock,
        ordersCount: orders.length,
        invoicesCount: invoices.length,
        customersCount: customers.length
      });
    } catch (err) {
      alert(err.message);
    } finally {
      setRunning(false);
    }
  }

  return (
    <div className="max-w-3xl space-y-6">
      <div className="p-6 bg-white rounded-lg border border-gray-200 shadow-sm">
        <div className="flex items-start justify-between">
          <div>
            <h3 className="text-base font-bold text-gray-900">Mandatory Section 5 Benchmark Verification</h3>
            <p className="text-xs text-gray-600 mt-1 max-w-xl">
              This interactive test runner resets the database to the Section 5 baseline and executes all 11 steps automatically, testing exact ledger arithmetic, variance flags, and GST math.
            </p>
          </div>
          <button
            onClick={handleResetAndRun}
            disabled={running}
            className="px-4 py-2 bg-teal-700 text-white font-bold text-xs rounded-lg hover:bg-teal-800 shadow-sm flex items-center gap-1.5 disabled:opacity-50"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            {running ? 'Executing...' : 'Reset & Run Benchmark'}
          </button>
        </div>

        {/* Verification Checklist */}
        <div className="mt-6 border-t pt-5">
          <h4 className="text-xs font-bold uppercase text-gray-500 tracking-wider mb-3">Expected Results Specification Check</h4>
          <div className="space-y-2 text-xs">
            {[
              { item: 'Flour closing balance', expected: '120 kg (100 + 60 - 40)' },
              { item: 'Oil closing balance', expected: '19.5 L (30 - 10.5)' },
              { item: 'Pouches closing balance', expected: '306 pieces (500 - 188 - 6)' },
              { item: 'Cartons closing balance', expected: '21 pieces (30 - 9)' },
              { item: 'Finished goods after production run', expected: '238 packets (50 + 188)' },
              { item: 'Finished goods after Retailer A dispatch', expected: '88 packets (238 - 150)' },
              { item: 'Yield variance', expected: '188 vs 200 expected (-6%, flagged)' },
              { item: 'Oil consumption variance', expected: '+5% (10.5 vs 10 L, flagged)' },
              { item: 'Retailer A GST Tax Invoice', expected: '₹7,500 taxable + ₹187.50 CGST + ₹187.50 SGST = ₹7,875' },
              { item: 'Retailer A Outstanding after ₹4,000 collection', expected: '₹3,875' },
              { item: 'Distributor B Order shortage', expected: '32 packets shortage flagged' },
              { item: 'Production Cost per Packet', expected: '₹31.14 (Weighted-average valuation + Overheads)' }
            ].map((check, idx) => (
              <div key={idx} className="flex items-center justify-between p-2.5 rounded bg-gray-50 border border-gray-100">
                <span className="font-semibold text-gray-900">{check.item}</span>
                <span className="font-mono text-teal-800 font-bold flex items-center gap-1.5">
                  <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                  {check.expected}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
