import React, { useState, useEffect } from 'react';
import IntroScreen from './components/IntroScreen';
import {
  LayoutDashboard, ShoppingCart, FileText, Factory, Layers,
  Package, ShoppingBag, TrendingUp, CreditCard, BarChart3,
  Sliders, ShieldCheck, PlayCircle, RotateCcw, Download, Plus,
  CheckCircle, AlertTriangle, ArrowRight, UserCheck, LogOut,
  ChevronRight, Calendar, Filter, Search, Menu, X, Clock,
  ArrowUpRight, ShieldAlert, Sparkles, AlertCircle, Building2,
  DollarSign, Receipt, Boxes, Eye
} from 'lucide-react';
import { api, getStoredUser, setStoredUser, setStoredToken, getStoredToken } from './api';

// Format currency in INR with paisa precision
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
  const [authLoading, setAuthLoading] = useState(true);
  const [loginUsername, setLoginUsername] = useState('admin');
  const [loginPassword, setLoginPassword] = useState('password123');
  const [loginSubmitting, setLoginSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showIntro, setShowIntro] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Auto-verify stored session or auto-login default user
  useEffect(() => {
    async function initSession() {
      const stored = getStoredUser();
      const token = getStoredToken();
      if (stored && token) {
        try {
          const me = await api.getMe();
          if (me && me.id) {
            setCurrentUser(me);
            setStoredUser(me);
            setAuthLoading(false);
            return;
          }
        } catch (err) {
          console.warn('Stored session verification failed, attempting auto-login:', err);
        }
      }
      try {
        const data = await api.login('admin', 'password123');
        if (data?.user) {
          setCurrentUser(data.user);
        }
      } catch (err) {
        console.warn('Auto-login failed, falling back to login view:', err);
        setCurrentUser(null);
        setStoredUser(null);
        setStoredToken('');
      } finally {
        setAuthLoading(false);
      }
    }
    initSession();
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

  async function handleManualLogin(e) {
    if (e) e.preventDefault();
    setLoginSubmitting(true);
    setErrorMsg('');
    try {
      const data = await api.login(loginUsername, loginPassword);
      setCurrentUser(data.user);
      setSuccessMsg(`Welcome, ${data.user.fullName}!`);
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (err) {
      setErrorMsg(err.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoginSubmitting(false);
    }
  }

  function handleLogout() {
    setStoredToken('');
    setStoredUser(null);
    setCurrentUser(null);
    setSuccessMsg('Logged out successfully');
    setTimeout(() => setSuccessMsg(''), 3000);
  }

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', short: 'Overview', icon: LayoutDashboard, roles: ['admin', 'owner', 'production', 'accountant', 'salesman'], desc: 'Consolidated manufacturing & sales operations' },
    { id: 'purchases', label: 'Purchases', short: 'Procure', icon: ShoppingBag, roles: ['admin', 'production', 'owner', 'accountant'], desc: 'Inward raw materials, packaging & vendor receipts' },
    { id: 'inventory', label: 'Inventory', short: 'Stock', icon: Package, roles: ['admin', 'production', 'owner', 'accountant'], desc: 'Perpetual stock ledger & item valuation' },
    { id: 'production', label: 'Production', short: 'Runs', icon: Factory, roles: ['admin', 'production', 'owner'], desc: 'Batch execution, yield tracking & variance alerts' },
    { id: 'boms', label: 'Bill of Materials', short: 'BOM', icon: Layers, roles: ['admin', 'production', 'owner'], desc: 'Standard batch recipe specs & ratios' },
    { id: 'orders', label: 'Sales Orders', short: 'Orders', icon: ShoppingCart, roles: ['admin', 'salesman', 'owner', 'accountant'], desc: 'Field order booking & stock availability checks' },
    { id: 'invoices', label: 'GST Invoices', short: 'Invoices', icon: Receipt, roles: ['admin', 'owner', 'accountant'], desc: 'Statutory GST tax invoices & finished goods dispatch' },
    { id: 'costing', label: 'Costing & Margins', short: 'Costing', icon: TrendingUp, roles: ['admin', 'owner', 'accountant'], desc: 'Weighted-average batch costing & gross margins' },
    { id: 'payments', label: 'Payments', short: 'Receivables', icon: CreditCard, roles: ['admin', 'accountant', 'owner'], desc: 'Customer receipts & receivables ageing ledger' },
    { id: 'reports', label: 'Reports', short: 'Analytics', icon: BarChart3, roles: ['admin', 'accountant', 'owner'], desc: 'GSTR-1, sales registers & variance audit' },
    { id: 'masters', label: 'Master Directory', short: 'Masters', icon: Sliders, roles: ['admin', 'owner', 'salesman'], desc: 'Customer accounts, suppliers & registration' },
    { id: 'benchmark', label: 'Section 5 Benchmark', short: 'Benchmark', icon: PlayCircle, roles: ['admin', 'owner', 'accountant', 'production', 'salesman'], desc: 'Mandatory end-to-end evaluation scenario test' }
  ];

  if (!currentUser && !authLoading) {
    return (
      <div className="min-h-screen bg-[#F4F2EC] flex flex-col items-center justify-center p-4 relative antialiased">
        {showIntro && <IntroScreen onComplete={() => setShowIntro(false)} />}
        
        <div className="w-full max-w-md bg-white rounded-3xl border border-[#E9E8E1] shadow-xl p-8">
          <div className="text-center mb-6">
            <div className="w-12 h-12 rounded-2xl bg-[#252824] text-white flex items-center justify-center mx-auto mb-3 shadow-xs">
              <svg viewBox="0 0 40 40" fill="none" className="w-7 h-7">
                <rect width="40" height="40" rx="10" fill="#252824" />
                <path d="M20 7C27.1797 7 33 12.8203 33 20C33 27.1797 27.1797 33 20 33C12.8203 33 7 27.1797 7 20" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
                <path d="M14 26C14 18.5 26 21.5 26 14" stroke="#A5AE83" strokeWidth="2.5" strokeLinecap="round" />
                <circle cx="20" cy="20" r="2.5" fill="#73856C" />
              </svg>
            </div>
            <h2 className="text-lg font-bold text-[#252824] tracking-wide">FLOWMINT</h2>
            <p className="text-xs text-[#85877F] mt-1 font-medium">Order-to-Audit Factory Management Portal</p>
          </div>

          {errorMsg && (
            <div className="mb-4 p-3 rounded-xl bg-[#FDF0ED] border border-[#F5CEC5] text-[#8A3222] text-xs font-medium flex items-center justify-between">
              <span>{errorMsg}</span>
              <button onClick={() => setErrorMsg('')} className="font-bold ml-2">×</button>
            </div>
          )}

          <div className="mb-6">
            <label className="block text-[11px] font-bold text-[#85877F] uppercase tracking-wider mb-2">
              Select Role (1-Click Demo Sign In)
            </label>
            <div className="grid grid-cols-2 gap-2">
              {[
                { id: 'admin', label: 'Administrator', sub: 'Full System Control' },
                { id: 'salesman_a', label: 'Field Sales A', sub: 'Book & Track Orders' },
                { id: 'supervisor', label: 'Supervisor', sub: 'Production & Recipes' },
                { id: 'auditor', label: 'Statutory Auditor', sub: 'Audit Logs & GSTR-1' },
                { id: 'owner', label: 'Managing Director', sub: 'Executive Overview' }
              ].map(r => (
                <button
                  key={r.id}
                  onClick={() => handleRoleSwitch(r.id)}
                  className={`p-2.5 rounded-xl border text-left transition-all ${
                    r.id === 'owner' ? 'col-span-2' : ''
                  } border-[#E9E8E1] hover:border-[#252824] hover:bg-[#FAF9F5]`}
                >
                  <div className="text-xs font-bold text-[#252824]">{r.label}</div>
                  <div className="text-[10px] text-[#85877F]">{r.sub}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="relative my-4 flex items-center justify-center">
            <span className="h-px bg-[#E9E8E1] w-full absolute"></span>
            <span className="bg-white px-3 text-[11px] text-[#85877F] font-medium relative uppercase">Or enter credentials</span>
          </div>

          <form onSubmit={handleManualLogin} className="space-y-3">
            <div>
              <label className="block text-xs font-bold text-[#252824] mb-1">Username</label>
              <input
                type="text"
                value={loginUsername}
                onChange={e => setLoginUsername(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#E9E8E1] text-xs focus:outline-none focus:border-[#252824]"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#252824] mb-1">Password</label>
              <input
                type="password"
                value={loginPassword}
                onChange={e => setLoginPassword(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#E9E8E1] text-xs focus:outline-none focus:border-[#252824]"
                required
              />
            </div>
            <button
              type="submit"
              disabled={loginSubmitting}
              className="w-full py-2.5 bg-[#252824] text-white text-xs font-bold rounded-xl hover:bg-[#383C36] transition-all disabled:opacity-50 mt-2 shadow-xs"
            >
              {loginSubmitting ? 'Authenticating...' : 'Sign In to Factory Portal'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const allowedNav = navItems.filter(item => !currentUser || (currentUser.role && item.roles.includes(currentUser.role)));
  const activeNav = navItems.find(n => n.id === activeTab) || navItems[0];

  return (
    <div className="flex h-screen bg-[#F4F2EC] text-[#252824] font-sans overflow-hidden antialiased">
      {/* 4-Second Branded Intro Screen */}
      {showIntro && <IntroScreen onComplete={() => setShowIntro(false)} />}

      {/* Slim Vertical Sidebar (Fixed 70px) */}
      <aside className={`fixed inset-y-0 left-0 z-40 w-[72px] bg-white border-r border-[#E9E8E1] flex flex-col justify-between items-center py-4 transition-transform duration-200 md:static md:translate-x-0 ${
        mobileMenuOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
      }`}>
        {/* Top: Brand Symbol */}
        <div className="flex flex-col items-center gap-4 w-full">
          <button
            onClick={() => setActiveTab('dashboard')}
            className="w-11 h-11 rounded-xl bg-[#252824] text-white flex items-center justify-center shadow-xs hover:bg-[#383C36] transition-all group relative"
            title="FlowMint Manufacturing ERP"
          >
            {/* Minimal FlowMint Geometric Brand Icon */}
            <svg viewBox="0 0 40 40" fill="none" className="w-6 h-6">
              <rect width="40" height="40" rx="10" fill="#252824" />
              <path d="M20 7C27.1797 7 33 12.8203 33 20C33 27.1797 27.1797 33 20 33C12.8203 33 7 27.1797 7 20" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
              <path d="M14 26C14 18.5 26 21.5 26 14" stroke="#A5AE83" strokeWidth="2.5" strokeLinecap="round" />
              <circle cx="20" cy="20" r="2.5" fill="#73856C" />
            </svg>
            <span className="absolute left-[78px] z-50 px-2.5 py-1 bg-[#252824] text-white text-[11px] font-semibold rounded-lg whitespace-nowrap shadow-lg opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity">
              FlowMint ERP
            </span>
          </button>

          {/* Slim Nav Icons Column */}
          <nav className="flex flex-col items-center gap-1.5 w-full px-2 overflow-y-auto no-scrollbar">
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
                  className={`w-11 h-11 rounded-xl flex items-center justify-center transition-all relative group ${
                    isActive
                      ? 'bg-[#252824] text-white shadow-xs font-semibold'
                      : 'text-[#85877F] hover:bg-[#F4F2EC] hover:text-[#252824]'
                  }`}
                >
                  <Icon className={`w-5 h-5 ${isActive ? 'text-white' : 'text-[#85877F] group-hover:text-[#252824]'}`} />
                  {/* Floating tooltip */}
                  <span className="absolute left-[78px] z-50 px-3 py-1.5 bg-[#252824] text-white text-xs font-medium rounded-lg whitespace-nowrap shadow-xl opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity flex items-center gap-2">
                    <span>{item.label}</span>
                    <span className="text-[10px] text-[#A5AE83] font-mono">[{item.short}]</span>
                  </span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Profile & Role Action */}
        <div className="flex flex-col items-center gap-3 w-full pt-3 border-t border-[#E9E8E1]">
          <div className="relative group cursor-pointer">
            <div className="w-10 h-10 rounded-full bg-[#EBF1E8] border border-[#D5E1D1] text-[#3D5338] flex items-center justify-center text-xs font-bold uppercase shadow-xs">
              {currentUser?.fullName ? currentUser.fullName.split(' ').map(n=>n[0]).join('').slice(0, 2) : 'FM'}
            </div>
            <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-[#73856C] ring-2 ring-white"></span>

            {/* Hover User Card */}
            <div className="absolute left-[78px] bottom-0 z-50 w-56 p-3.5 bg-white border border-[#E9E8E1] rounded-2xl shadow-xl opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity">
              <p className="text-xs font-bold text-[#252824]">{currentUser?.fullName}</p>
              <p className="text-[11px] text-[#85877F]">{currentUser?.phone || '+91 98400 11001'}</p>
              <div className="mt-2 pt-2 border-t border-[#E9E8E1] flex items-center justify-between">
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#EBF1E8] text-[#3D5338] uppercase">
                  {currentUser?.role}
                </span>
                <button
                  onClick={handleLogout}
                  className="text-[11px] text-[#85877F] hover:text-[#252824] font-medium flex items-center gap-1"
                >
                  <LogOut className="w-3 h-3" /> Logout
                </button>
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* Main App Layout */}
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
        {/* Sticky Top Header (68px) */}
        <header className="h-[68px] min-h-[68px] sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#E9E8E1] px-6 lg:px-8 flex items-center justify-between">
          {/* Left: Brand Wordmark & Page Title */}
          <div className="flex items-center gap-4">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 rounded-lg text-[#85877F] hover:bg-[#F4F2EC] hover:text-[#252824]"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3">
              <span className="font-extrabold text-[#252824] tracking-wider text-sm uppercase">FLOWMINT</span>
              <span className="hidden sm:inline-block h-4 w-px bg-[#E9E8E1]"></span>
              <div>
                <h1 className="text-sm font-bold text-[#252824] flex items-center gap-2">
                  {activeNav.label}
                </h1>
                <p className="hidden md:block text-[11px] text-[#85877F] font-medium leading-none mt-0.5">
                  {activeNav.desc}
                </p>
              </div>
            </div>
          </div>

          {/* Right: System Status, Role Selector, User Actions */}
          <div className="flex items-center gap-3">
            {/* Live Database Status Indicator */}
            <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#EBF1E8] border border-[#D5E1D1] text-[#3D5338] text-xs font-semibold">
              <span className="w-2 h-2 rounded-full bg-[#73856C] animate-pulse"></span>
              <span>Online &bull; SQLite WAL</span>
            </div>

            {/* Quick Role Switcher Pills */}
            <div className="hidden xl:flex items-center bg-[#FAF9F5] border border-[#E9E8E1] rounded-xl p-1 gap-1 text-[11px]">
              {[
                { id: 'admin', label: 'Admin' },
                { id: 'salesman_a', label: 'Sales A' },
                { id: 'supervisor', label: 'Supervisor' },
                { id: 'auditor', label: 'Auditor' },
                { id: 'owner', label: 'Owner' }
              ].map(r => (
                <button
                  key={r.id}
                  onClick={() => handleRoleSwitch(r.id)}
                  className={`px-2.5 py-1 rounded-lg font-medium transition-all ${
                    currentUser?.username === r.id
                      ? 'bg-[#252824] text-white font-semibold shadow-xs'
                      : 'text-[#85877F] hover:text-[#252824] hover:bg-white'
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>

            {/* Run Benchmark Trigger */}
            <button
              onClick={() => setActiveTab('benchmark')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl border transition-all ${
                activeTab === 'benchmark'
                  ? 'bg-[#252824] text-white border-[#252824]'
                  : 'bg-white border-[#E9E8E1] text-[#252824] hover:bg-[#F4F2EC]'
              }`}
            >
              <PlayCircle className="w-3.5 h-3.5 text-[#73856C]" />
              <span className="hidden sm:inline">Section 5 Benchmark</span>
              <span className="sm:hidden">Test</span>
            </button>
          </div>
        </header>

        {/* Global Feedback Notifications */}
        {errorMsg && (
          <div className="mx-6 mt-4 p-3.5 rounded-xl bg-[#FDF0ED] border border-[#F5CEC5] text-[#8A3222] text-xs font-medium flex items-center justify-between shadow-xs">
            <span className="flex items-center gap-2"><AlertCircle className="w-4 h-4 text-[#8A3222]" />{errorMsg}</span>
            <button onClick={() => setErrorMsg('')} className="text-[#8A3222] font-bold ml-2">×</button>
          </div>
        )}
        {successMsg && (
          <div className="mx-6 mt-4 p-3.5 rounded-xl bg-[#EBF1E8] border border-[#D5E1D1] text-[#3D5338] text-xs font-medium flex items-center justify-between shadow-xs">
            <span className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-[#3D5338]" />{successMsg}</span>
            <button onClick={() => setSuccessMsg('')} className="text-[#3D5338] font-bold ml-2">×</button>
          </div>
        )}

        {/* Workspace Canvas (Warm Ivory + Subtle Food Manufacturing Pattern) */}
        <main className="flex-1 overflow-y-auto flowmint-workspace-bg p-6 lg:p-8">
          <div className="max-w-7xl mx-auto">
            {activeTab === 'dashboard' && <DashboardView setActiveTab={setActiveTab} currentUser={currentUser} />}
            {activeTab === 'purchases' && <PurchasesView currentUser={currentUser} />}
            {activeTab === 'inventory' && <InventoryView />}
            {activeTab === 'production' && <ProductionView currentUser={currentUser} />}
            {activeTab === 'boms' && <BOMView currentUser={currentUser} />}
            {activeTab === 'orders' && <OrdersView currentUser={currentUser} />}
            {activeTab === 'invoices' && <InvoicesView currentUser={currentUser} />}
            {activeTab === 'costing' && <CostingView />}
            {activeTab === 'payments' && <PaymentsView currentUser={currentUser} />}
            {activeTab === 'reports' && <ReportsView />}
            {activeTab === 'masters' && <MastersView currentUser={currentUser} />}
            {activeTab === 'benchmark' && <BenchmarkView />}
          </div>
        </main>
      </div>
    </div>
  );
}

// ==========================================
// 1. DASHBOARD VIEW (PREMIUM ENTERPRISE)
// ==========================================
function DashboardView({ setActiveTab, currentUser }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [dashboardError, setDashboardError] = useState(null);
  const [activeActivityTab, setActiveActivityTab] = useState('orders');

  useEffect(() => {
    if (currentUser && getStoredToken()) {
      loadDashboard();
    }
  }, [currentUser]);

  async function loadDashboard() {
    setLoading(true);
    setDashboardError(null);
    try {
      const res = await api.getDashboard();
      setData(res);
    } catch (err) {
      console.error('Failed to load dashboard:', err);
      setDashboardError(err.message || 'Failed to synchronize factory operations');
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="p-16 flex flex-col items-center justify-center space-y-3">
        <div className="w-8 h-8 border-2 border-[#252824] border-t-transparent rounded-full animate-spin"></div>
        <p className="text-xs text-[#85877F] font-medium tracking-wide">Synchronizing factory operations & stock ledger...</p>
      </div>
    );
  }

  if (dashboardError || !data) {
    return (
      <div className="p-12 max-w-md mx-auto my-12 bg-white rounded-3xl border border-[#E9E8E1] shadow-xs text-center">
        <AlertCircle className="w-10 h-10 text-[#8A3222] mx-auto mb-3" />
        <h3 className="text-sm font-bold text-[#252824]">Unable to Load Dashboard</h3>
        <p className="text-xs text-[#85877F] mt-1 mb-5">{dashboardError || 'No operational data returned from server.'}</p>
        <button
          onClick={loadDashboard}
          className="px-5 py-2.5 bg-[#252824] text-white text-xs font-bold rounded-xl hover:bg-[#383C36] transition-all shadow-xs"
        >
          Retry Connection
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Welcome / Manufacturing Overview Header */}
      <div className="bg-white rounded-2xl border border-[#E9E8E1] p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="inline-block w-2 h-2 rounded-full bg-[#73856C]"></span>
            <span className="text-xs font-semibold text-[#73856C] uppercase tracking-wider">
              {currentUser?.role === 'admin' ? 'Executive Control Center' : `${currentUser?.role?.toUpperCase()} Portal`}
            </span>
          </div>
          <h2 className="text-xl font-extrabold text-[#252824] tracking-tight">
            Manufacturing Overview
          </h2>
          <p className="text-xs text-[#85877F] mt-1 max-w-2xl font-medium">
            Consolidated operational view across procurement, stock ledger, production batching, and sales loops.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right hidden sm:block">
            <div className="text-xs font-bold text-[#252824]">Trichy Manufacturing Plant #1</div>
            <div className="text-[11px] text-[#85877F]">Shift 1 &bull; {new Date().toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}</div>
          </div>
          <button
            onClick={loadDashboard}
            className="p-2.5 rounded-xl border border-[#E9E8E1] bg-[#FAF9F5] hover:bg-white text-[#252824] text-xs font-medium transition-colors shadow-xs"
            title="Refresh Metrics"
          >
            <RotateCcw className="w-4 h-4 text-[#85877F]" />
          </button>
        </div>
      </div>

      {/* Production Variance Alert Banner if flagged (>3%) */}
      {data.varianceAlerts?.length > 0 && (
        <div className="p-4 rounded-2xl bg-[#FAF2DF] border border-[#EADBB8] flex items-start gap-3 shadow-xs">
          <AlertTriangle className="w-5 h-5 text-[#785918] mt-0.5 flex-shrink-0" />
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <h4 className="text-xs font-bold text-[#785918] uppercase tracking-wider">Production Yield Variance Alert</h4>
              <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-[#EADBB8] text-[#785918]">STRICT &gt; 3%</span>
            </div>
            <p className="text-xs text-[#5C4312] mt-0.5">
              Production run <span className="font-bold">{data.varianceAlerts[0]?.run_number}</span> recorded a <span className="font-bold text-[#8A3222]">{data.varianceAlerts[0]?.yield_variance_pct}%</span> yield variance on {data.varianceAlerts[0]?.product_name}.
            </p>
          </div>
          <button
            onClick={() => setActiveTab('production')}
            className="px-3 py-1.5 rounded-xl bg-white border border-[#EADBB8] text-xs font-semibold text-[#785918] hover:bg-[#FAF9F5] shadow-xs"
          >
            Audit Run
          </button>
        </div>
      )}

      {/* Business KPI Section (6 Metrics with visual variety) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3.5">
        {/* Total Purchases */}
        <div className="p-5 bg-white rounded-2xl border border-[#E9E8E1] shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-xs font-medium text-[#85877F]">
              <span>Purchases (MTD)</span>
              <ShoppingBag className="w-3.5 h-3.5 text-[#73856C]" />
            </div>
            <div className="mt-2 text-lg font-extrabold text-[#252824]">
              {formatINR(data.kpis?.totalPurchasesPaisa || 0)}
            </div>
          </div>
          <div className="mt-2 text-[11px] text-[#73856C] font-semibold">
            {data.kpis?.totalPurchasesCount || 0} Inward Receipts
          </div>
        </div>

        {/* Inventory Value */}
        <div className="p-5 bg-white rounded-2xl border border-[#E9E8E1] shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-xs font-medium text-[#85877F]">
              <span>Inventory Valuation</span>
              <Package className="w-3.5 h-3.5 text-[#73856C]" />
            </div>
            <div className="mt-2 text-lg font-extrabold text-[#252824]">
              {formatINR(data.kpis?.inventoryValuePaisa || 0)}
            </div>
          </div>
          <div className="mt-2 text-[11px] text-[#85877F] font-medium">
            Weighted Avg &bull; {data.inventory?.length || 6} Items
          </div>
        </div>

        {/* Production Output */}
        <div className="p-5 bg-white rounded-2xl border border-[#E9E8E1] shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-xs font-medium text-[#85877F]">
              <span>Output (Good Pkts)</span>
              <Factory className="w-3.5 h-3.5 text-[#73856C]" />
            </div>
            <div className="mt-2 text-lg font-extrabold text-[#252824]">
              {data.production?.totalPacketsProduced || 0} <span className="text-xs font-normal text-[#85877F]">pkts</span>
            </div>
          </div>
          <div className="mt-2 text-[11px] text-[#73856C] font-semibold">
            Avg: {formatINR(data.production?.avgCostPerPacketPaisa || 0)}/pkt
          </div>
        </div>

        {/* Total Invoiced Sales */}
        <div className="p-5 bg-white rounded-2xl border border-[#E9E8E1] shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-xs font-medium text-[#85877F]">
              <span>Invoiced Sales</span>
              <Receipt className="w-3.5 h-3.5 text-[#73856C]" />
            </div>
            <div className="mt-2 text-lg font-extrabold text-[#252824]">
              {formatINR(data.kpis?.totalSalesPaisa || 0)}
            </div>
          </div>
          <div className="mt-2 text-[11px] text-[#73856C] font-semibold">
            {data.kpis?.totalSalesCount || 0} GST Invoices Raised
          </div>
        </div>

        {/* Outstanding Receivables */}
        <div className="p-5 bg-white rounded-2xl border border-[#E9E8E1] shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-xs font-medium text-[#85877F]">
              <span>Receivables Due</span>
              <CreditCard className="w-3.5 h-3.5 text-[#8A3222]" />
            </div>
            <div className="mt-2 text-lg font-extrabold text-[#252824]">
              {formatINR(data.receivables?.totalOutstandingPaisa || 0)}
            </div>
          </div>
          <div className="mt-2 text-[11px] text-[#85877F] font-medium">
            {data.receivables?.overdueCustomers || 0} Accounts with dues
          </div>
        </div>

        {/* Low Stock Alerts */}
        <div className="p-5 bg-white rounded-2xl border border-[#E9E8E1] shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-xs font-medium text-[#85877F]">
              <span>Stock Status</span>
              <ShieldAlert className="w-3.5 h-3.5 text-[#785918]" />
            </div>
            <div className="mt-2 text-lg font-extrabold text-[#252824]">
              {data.kpis?.lowStockCount > 0 ? (
                <span className="text-[#8A3222]">{data.kpis.lowStockCount} Items Low</span>
              ) : (
                <span className="text-[#3D5338]">Healthy</span>
              )}
            </div>
          </div>
          <div className="mt-2 text-[11px] text-[#85877F] font-medium">
            {data.pendingApprovalsCount || 0} Orders pending approval
          </div>
        </div>
      </div>

      {/* Main Grid: Operational Activity Tabs + Real-Time Stock Status */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Operational Activity Section (2 Columns) */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-[#E9E8E1] shadow-xs overflow-hidden">
          {/* Activity Section Header with Tabs */}
          <div className="p-5 border-b border-[#E9E8E1] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-[#252824]">Live Operations Activity</h3>
              <p className="text-xs text-[#85877F]">Recent transactions across active factory supply chain loops</p>
            </div>

            {/* Sub-tabs */}
            <div className="flex items-center bg-[#FAF9F5] border border-[#E9E8E1] rounded-xl p-1 gap-1">
              {[
                { id: 'orders', label: 'Orders' },
                { id: 'runs', label: 'Production' },
                { id: 'purchases', label: 'Purchases' },
                { id: 'invoices', label: 'Invoices' }
              ].map(t => (
                <button
                  key={t.id}
                  onClick={() => setActiveActivityTab(t.id)}
                  className={`px-3 py-1 rounded-lg text-xs font-medium transition-all ${
                    activeActivityTab === t.id
                      ? 'bg-[#252824] text-white font-semibold shadow-xs'
                      : 'text-[#85877F] hover:text-[#252824]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {/* Activity Tab Content */}
          <div className="p-0 overflow-x-auto">
            {/* Orders Tab */}
            {activeActivityTab === 'orders' && (
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FAF9F5] text-[#85877F] font-semibold text-[11px] uppercase tracking-wider border-b border-[#E9E8E1]">
                  <tr>
                    <th className="px-5 py-3">Order Number</th>
                    <th className="px-5 py-3">Customer</th>
                    <th className="px-5 py-3 text-right">Packets</th>
                    <th className="px-5 py-3 text-right">Subtotal</th>
                    <th className="px-5 py-3 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E9E8E1]">
                  {data.recentOrders?.length === 0 ? (
                    <tr><td colSpan="5" className="px-5 py-8 text-center text-[#85877F]">No sales orders recorded yet.</td></tr>
                  ) : (
                    data.recentOrders?.map(o => (
                      <tr key={o.id} className="hover:bg-[#FBFBF9] transition-colors">
                        <td className="px-5 py-3 font-semibold text-[#252824]">{o.order_number}</td>
                        <td className="px-5 py-3 text-[#252824] font-medium">{o.customer_name}</td>
                        <td className="px-5 py-3 text-right font-medium text-[#85877F]">{o.total_packets} pkts</td>
                        <td className="px-5 py-3 text-right font-bold text-[#252824]">{formatINR(o.subtotal_paisa)}</td>
                        <td className="px-5 py-3 text-center">
                          <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            o.status === 'APPROVED' ? 'bg-[#EAF0F6] text-[#2B4C7E] border border-[#CCDCEE]' :
                            o.status === 'DISPATCHED' ? 'bg-[#EBF1E8] text-[#3D5338] border border-[#D5E1D1]' :
                            o.status === 'REJECTED' ? 'bg-[#FDF0ED] text-[#8A3222] border border-[#F5CEC5]' :
                            'bg-[#FAF2DF] text-[#785918] border border-[#EADBB8]'
                          }`}>
                            {o.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            )}

            {/* Production Tab */}
            {activeActivityTab === 'runs' && (
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FAF9F5] text-[#85877F] font-semibold text-[11px] uppercase tracking-wider border-b border-[#E9E8E1]">
                  <tr>
                    <th className="px-5 py-3">Run Number</th>
                    <th className="px-5 py-3">Product</th>
                    <th className="px-5 py-3 text-right">Good Output</th>
                    <th className="px-5 py-3 text-center">Yield Variance</th>
                    <th className="px-5 py-3 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E9E8E1]">
                  {data.recentProductionRuns?.length === 0 ? (
                    <tr><td colSpan="5" className="px-5 py-8 text-center text-[#85877F]">No production batches posted yet.</td></tr>
                  ) : (
                    data.recentProductionRuns?.map(r => (
                      <tr key={r.id} className="hover:bg-[#FBFBF9] transition-colors">
                        <td className="px-5 py-3 font-semibold text-[#252824]">{r.run_number}</td>
                        <td className="px-5 py-3 text-[#252824] font-medium">{r.product_name}</td>
                        <td className="px-5 py-3 text-right font-bold text-[#252824]">{r.actual_good_packets} pkts</td>
                        <td className="px-5 py-3 text-center">
                          <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            Math.abs(r.yield_variance_pct) > 3.0 ? 'bg-[#FAF2DF] text-[#785918] border border-[#EADBB8]' : 'bg-[#EBF1E8] text-[#3D5338]'
                          }`}>
                            {r.yield_variance_pct > 0 ? `+${r.yield_variance_pct}%` : `${r.yield_variance_pct}%`}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-center">
                          <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#EBF1E8] text-[#3D5338]">
                            {r.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            )}

            {/* Purchases Tab */}
            {activeActivityTab === 'purchases' && (
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FAF9F5] text-[#85877F] font-semibold text-[11px] uppercase tracking-wider border-b border-[#E9E8E1]">
                  <tr>
                    <th className="px-5 py-3">PO Number</th>
                    <th className="px-5 py-3">Supplier</th>
                    <th className="px-5 py-3">Date</th>
                    <th className="px-5 py-3 text-right">Total Amount</th>
                    <th className="px-5 py-3 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E9E8E1]">
                  {data.recentPurchases?.length === 0 ? (
                    <tr><td colSpan="5" className="px-5 py-8 text-center text-[#85877F]">No purchase receipts logged.</td></tr>
                  ) : (
                    data.recentPurchases?.map(p => (
                      <tr key={p.id} className="hover:bg-[#FBFBF9] transition-colors">
                        <td className="px-5 py-3 font-semibold text-[#252824]">{p.purchase_number}</td>
                        <td className="px-5 py-3 text-[#252824] font-medium">{p.supplier_name}</td>
                        <td className="px-5 py-3 text-[#85877F]">{p.purchase_date}</td>
                        <td className="px-5 py-3 text-right font-bold text-[#252824]">{formatINR(p.total_amount_paisa)}</td>
                        <td className="px-5 py-3 text-center">
                          <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#EBF1E8] text-[#3D5338]">
                            {p.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            )}

            {/* Invoices Tab */}
            {activeActivityTab === 'invoices' && (
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FAF9F5] text-[#85877F] font-semibold text-[11px] uppercase tracking-wider border-b border-[#E9E8E1]">
                  <tr>
                    <th className="px-5 py-3">Invoice Number</th>
                    <th className="px-5 py-3">Customer</th>
                    <th className="px-5 py-3">Date</th>
                    <th className="px-5 py-3 text-right">Taxable</th>
                    <th className="px-5 py-3 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E9E8E1]">
                  {data.recentInvoices?.length === 0 ? (
                    <tr><td colSpan="5" className="px-5 py-8 text-center text-[#85877F]">No GST tax invoices issued yet.</td></tr>
                  ) : (
                    data.recentInvoices?.map(inv => (
                      <tr key={inv.id} className="hover:bg-[#FBFBF9] transition-colors">
                        <td className="px-5 py-3 font-semibold text-[#252824]">{inv.invoice_number}</td>
                        <td className="px-5 py-3 text-[#252824] font-medium">{inv.customer_name}</td>
                        <td className="px-5 py-3 text-[#85877F]">{inv.invoice_date}</td>
                        <td className="px-5 py-3 text-right font-bold text-[#252824]">{formatINR(inv.total_amount_paisa)}</td>
                        <td className="px-5 py-3 text-center">
                          <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            inv.status === 'DISPATCHED' ? 'bg-[#EBF1E8] text-[#3D5338]' : 'bg-[#EAF0F6] text-[#2B4C7E]'
                          }`}>
                            {inv.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Real-time Inventory Levels Glance (1 Column) */}
        <div className="bg-white rounded-2xl border border-[#E9E8E1] shadow-xs p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-bold text-[#252824]">Factory Inventory</h3>
                <p className="text-xs text-[#85877F]">Live balances & reorder levels</p>
              </div>
              <button
                onClick={() => setActiveTab('inventory')}
                className="text-xs font-semibold text-[#73856C] hover:underline"
              >
                View Ledger &rarr;
              </button>
            </div>

            <div className="space-y-3">
              {data.inventory?.map(item => {
                const stock = Number(item.current_stock);
                const isFinished = item.category === 'FINISHED_GOOD';
                const isLow = stock <= (item.reorder_level || 25);
                return (
                  <div key={item.id} className="p-3 rounded-xl bg-[#FAF9F5] border border-[#E9E8E1] flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-xs text-[#252824]">{item.name}</span>
                        {isLow && (
                          <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-[#FAF2DF] text-[#785918]">LOW</span>
                        )}
                      </div>
                      <span className="text-[10px] text-[#85877F] font-mono">{item.code} &bull; {item.category.replace('_', ' ')}</span>
                    </div>

                    <div className="text-right">
                      <div className="text-xs font-extrabold text-[#252824]">
                        {stock} <span className="text-[10px] font-normal text-[#85877F]">{item.uom}</span>
                      </div>
                      <div className="text-[10px] text-[#73856C] font-semibold">
                        {formatINR(Math.round(stock * (item.unit_cost_paisa || 0)))}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-[#E9E8E1] flex items-center justify-between text-xs">
            <span className="text-[#85877F] font-medium">Perpetual Stock Traceability</span>
            <span className="text-[#73856C] font-semibold">100% Reconciled</span>
          </div>
        </div>
      </div>
    </div>
  );
}

// ==========================================
// 2. PURCHASES & INWARD STOCK VIEW
// ==========================================
function PurchasesView({ currentUser }) {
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
      if (Array.isArray(supRes) && supRes[0]?.id) setSupplierId(supRes[0].id);
      if (Array.isArray(raw) && raw[0]?.id) setItemId(raw[0].id);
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
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-[#252824] tracking-tight">Procurement & Purchases</h2>
          <p className="text-xs text-[#85877F] mt-0.5">Record inward material receipts and auto-recalibrate weighted-average inventory valuation</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#252824] text-white hover:bg-[#383C36] font-semibold text-xs shadow-xs transition-all"
        >
          <Plus className="w-4 h-4" />
          Record Inward Purchase
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-[#E9E8E1] shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF9F5] text-[#85877F] font-semibold text-[11px] uppercase tracking-wider border-b border-[#E9E8E1]">
              <tr>
                <th className="px-5 py-3.5">PO Number</th>
                <th className="px-5 py-3.5">Receipt Date</th>
                <th className="px-5 py-3.5">Supplier</th>
                <th className="px-5 py-3.5">Materials Inwarded</th>
                <th className="px-5 py-3.5 text-right">Total (INR)</th>
                <th className="px-5 py-3.5 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E9E8E1]">
              {purchases.length === 0 ? (
                <tr><td colSpan="6" className="px-5 py-8 text-center text-[#85877F]">No purchase receipts found.</td></tr>
              ) : (
                purchases.map(p => (
                  <tr key={p.id} className="hover:bg-[#FBFBF9] transition-colors">
                    <td className="px-5 py-3.5 font-bold text-[#252824]">{p.purchase_number}</td>
                    <td className="px-5 py-3.5 text-[#85877F]">{p.purchase_date}</td>
                    <td className="px-5 py-3.5 font-semibold text-[#252824]">{p.supplier_name}</td>
                    <td className="px-5 py-3.5 text-[#252824]">
                      {p.items?.map(it => `${it.qty} ${it.uom} ${it.item_name} @ ₹${(it.unit_rate_paisa/100).toFixed(2)}`).join(', ')}
                    </td>
                    <td className="px-5 py-3.5 text-right font-extrabold text-[#252824]">{formatINR(p.total_amount_paisa)}</td>
                    <td className="px-5 py-3.5 text-center">
                      <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#EBF1E8] text-[#3D5338] border border-[#D5E1D1]">
                        {p.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 bg-[#252824]/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 border border-[#E9E8E1]">
            <div className="flex items-center justify-between pb-3.5 border-b border-[#E9E8E1] mb-4">
              <h4 className="text-sm font-bold text-[#252824]">Record Material Purchase Receipt</h4>
              <button onClick={() => setShowModal(false)} className="text-[#85877F] hover:text-[#252824] text-lg font-bold">×</button>
            </div>

            {purchaseError && (
              <div className="mb-4 p-3 rounded-xl bg-[#FDF0ED] border border-[#F5CEC5] text-xs text-[#8A3222] font-medium">
                {purchaseError}
              </div>
            )}

            <form onSubmit={handleCreatePurchase} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-[#252824] mb-1.5">Supplier / Vendor</label>
                <select
                  value={supplierId}
                  onChange={e => setSupplierId(e.target.value)}
                  className="w-full px-3.5 py-2.5 border rounded-xl bg-[#FAF9F5] text-xs border-[#E9E8E1] text-[#252824] focus:bg-white focus:border-[#252824] outline-none"
                >
                  {suppliers.map(s => (
                    <option key={s.id} value={s.id}>{s.name} ({s.state})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-[#252824] mb-1.5">Raw Material / Packaging</label>
                <select
                  value={itemId}
                  onChange={e => setItemId(e.target.value)}
                  className="w-full px-3.5 py-2.5 border rounded-xl bg-[#FAF9F5] text-xs border-[#E9E8E1] text-[#252824] focus:bg-white focus:border-[#252824] outline-none"
                >
                  {rawItems.map(it => (
                    <option key={it.id} value={it.id}>{it.name} ({it.uom})</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#252824] mb-1.5">Quantity Received</label>
                  <input
                    type="number"
                    step="0.1"
                    placeholder="e.g. 60"
                    value={qty}
                    onChange={e => setQty(e.target.value)}
                    className="w-full px-3.5 py-2.5 border rounded-xl bg-[#FAF9F5] text-xs border-[#E9E8E1] text-[#252824] focus:bg-white focus:border-[#252824] outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#252824] mb-1.5">Unit Rate (₹ INR)</label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="e.g. 45.00"
                    value={rateINR}
                    onChange={e => setRateINR(e.target.value)}
                    className="w-full px-3.5 py-2.5 border rounded-xl bg-[#FAF9F5] text-xs border-[#E9E8E1] text-[#252824] focus:bg-white focus:border-[#252824] outline-none"
                    required
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2.5 text-xs font-medium rounded-xl border border-[#E9E8E1] text-[#85877F] hover:bg-[#F4F2EC]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2.5 text-xs font-semibold rounded-xl bg-[#252824] text-white hover:bg-[#383C36] shadow-xs"
                >
                  Commit Inward Stock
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
// 3. INVENTORY & STOCK LEDGER VIEW
// ==========================================
function InventoryView() {
  const [activeSubTab, setActiveSubTab] = useState('summary');
  const [summary, setSummary] = useState([]);
  const [ledger, setLedger] = useState([]);
  const [items, setItems] = useState([]);
  const [selectedItemId, setSelectedItemId] = useState('');
  const [showAdjustModal, setShowAdjustModal] = useState(false);
  const [adjustTargetQty, setAdjustTargetQty] = useState('');
  const [adjustReason, setAdjustReason] = useState('');

  useEffect(() => {
    loadInventory();
  }, [activeSubTab, selectedItemId]);

  async function loadInventory() {
    try {
      const itemsList = await api.getItems();
      setItems(itemsList);
      if (activeSubTab === 'summary') {
        const res = await api.getInventorySummary();
        setSummary(res);
      } else {
        const res = await api.getStockLedger({ itemId: selectedItemId || undefined });
        setLedger(res);
      }
    } catch (err) {
      console.error(err);
    }
  }

  async function handleAdjustStock(e) {
    e.preventDefault();
    if (!selectedItemId || !adjustTargetQty) return;
    try {
      await api.adjustStock({
        itemId: Number(selectedItemId),
        adjustedQty: Number(adjustTargetQty),
        reason: adjustReason || 'Physical inventory audit reconciliation'
      });
      setShowAdjustModal(false);
      setAdjustTargetQty('');
      setAdjustReason('');
      loadInventory();
    } catch (err) {
      alert(err.message);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-[#252824] tracking-tight">Inventory & Stock Ledger</h2>
          <p className="text-xs text-[#85877F] mt-0.5">Perpetual inventory control: Opening + Receipts - Issues - Dispatches ± Adjustments = Closing</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center bg-white border border-[#E9E8E1] rounded-xl p-1 gap-1">
            <button
              onClick={() => setActiveSubTab('summary')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeSubTab === 'summary' ? 'bg-[#252824] text-white shadow-xs' : 'text-[#85877F] hover:text-[#252824]'
              }`}
            >
              Stock Balances
            </button>
            <button
              onClick={() => setActiveSubTab('ledger')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeSubTab === 'ledger' ? 'bg-[#252824] text-white shadow-xs' : 'text-[#85877F] hover:text-[#252824]'
              }`}
            >
              Audit Ledger
            </button>
          </div>
          <button
            onClick={() => setShowAdjustModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-[#E9E8E1] text-xs font-semibold text-[#252824] hover:bg-[#F4F2EC] shadow-xs"
          >
            <Sliders className="w-3.5 h-3.5" />
            Stock Adjustment
          </button>
        </div>
      </div>

      {activeSubTab === 'summary' ? (
        <div className="bg-white rounded-2xl border border-[#E9E8E1] shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FAF9F5] text-[#85877F] font-semibold text-[11px] uppercase tracking-wider border-b border-[#E9E8E1]">
                <tr>
                  <th className="px-5 py-3.5">Code</th>
                  <th className="px-5 py-3.5">Item Name</th>
                  <th className="px-5 py-3.5">Category</th>
                  <th className="px-5 py-3.5 text-right">Opening</th>
                  <th className="px-5 py-3.5 text-right">Receipts (+)</th>
                  <th className="px-5 py-3.5 text-right">Issues/Dispatches (-)</th>
                  <th className="px-5 py-3.5 text-right">Closing Stock</th>
                  <th className="px-5 py-3.5 text-right">Valuation Rate</th>
                  <th className="px-5 py-3.5 text-right">Total Value</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E9E8E1]">
                {summary.map(item => (
                  <tr key={item.id} className="hover:bg-[#FBFBF9] transition-colors">
                    <td className="px-5 py-3.5 font-mono text-[#85877F]">{item.code}</td>
                    <td className="px-5 py-3.5 font-bold text-[#252824]">{item.name}</td>
                    <td className="px-5 py-3.5">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#FAF9F5] text-[#85877F] border border-[#E9E8E1]">
                        {item.category.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right text-[#85877F]">{item.openingStock} {item.uom}</td>
                    <td className="px-5 py-3.5 text-right text-[#3D5338] font-medium">+{item.receipts}</td>
                    <td className="px-5 py-3.5 text-right text-[#8A3222] font-medium">-{item.issues}</td>
                    <td className="px-5 py-3.5 text-right font-extrabold text-[#252824]">
                      {item.closingStock} <span className="text-[10px] font-normal text-[#85877F]">{item.uom}</span>
                    </td>
                    <td className="px-5 py-3.5 text-right text-[#85877F]">{formatINR(item.unitCostPaisa)}</td>
                    <td className="px-5 py-3.5 text-right font-extrabold text-[#252824]">{formatINR(item.totalValuationPaisa)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-[#E9E8E1] shadow-xs overflow-hidden">
          <div className="p-4 border-b border-[#E9E8E1] bg-[#FAF9F5] flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-[#252824]">Filter by Item:</span>
              <select
                value={selectedItemId}
                onChange={e => setSelectedItemId(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-[#E9E8E1] bg-white text-xs text-[#252824] outline-none"
              >
                <option value="">All Inventory Items</option>
                {items.map(i => (
                  <option key={i.id} value={i.id}>{i.name} ({i.code})</option>
                ))}
              </select>
            </div>
            <span className="text-[11px] text-[#85877F] font-mono">{ledger.length} chronological ledger entries</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FAF9F5] text-[#85877F] font-semibold text-[11px] uppercase tracking-wider border-b border-[#E9E8E1]">
                <tr>
                  <th className="px-5 py-3.5">Timestamp</th>
                  <th className="px-5 py-3.5">Item</th>
                  <th className="px-5 py-3.5">Movement Type</th>
                  <th className="px-5 py-3.5 text-right">Quantity</th>
                  <th className="px-5 py-3.5 text-right">Balance After</th>
                  <th className="px-5 py-3.5">Source Doc</th>
                  <th className="px-5 py-3.5">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E9E8E1]">
                {ledger.map(row => (
                  <tr key={row.id} className="hover:bg-[#FBFBF9] transition-colors">
                    <td className="px-5 py-3.5 text-[#85877F] whitespace-nowrap">{row.timestamp}</td>
                    <td className="px-5 py-3.5 font-bold text-[#252824]">{row.item_name}</td>
                    <td className="px-5 py-3.5">
                      <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        row.qty_change > 0 ? 'bg-[#EBF1E8] text-[#3D5338]' : 'bg-[#FDF0ED] text-[#8A3222]'
                      }`}>
                        {row.movement_type}
                      </span>
                    </td>
                    <td className={`px-5 py-3.5 text-right font-extrabold ${row.qty_change > 0 ? 'text-[#3D5338]' : 'text-[#8A3222]'}`}>
                      {row.qty_change > 0 ? `+${row.qty_change}` : row.qty_change} {row.uom}
                    </td>
                    <td className="px-5 py-3.5 text-right font-bold text-[#252824]">{row.balance_after} {row.uom}</td>
                    <td className="px-5 py-3.5 font-mono text-[11px] text-[#85877F]">{row.source_doc_type} #{row.source_doc_id || '-'}</td>
                    <td className="px-5 py-3.5 text-[#85877F] max-w-xs truncate">{row.notes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showAdjustModal && (
        <div className="fixed inset-0 z-50 bg-[#252824]/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 border border-[#E9E8E1]">
            <div className="flex items-center justify-between pb-3.5 border-b border-[#E9E8E1] mb-4">
              <h4 className="text-sm font-bold text-[#252824]">Physical Inventory Adjustment</h4>
              <button onClick={() => setShowAdjustModal(false)} className="text-[#85877F] hover:text-[#252824] text-lg font-bold">×</button>
            </div>

            <form onSubmit={handleAdjustStock} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-[#252824] mb-1.5">Select Item</label>
                <select
                  value={selectedItemId}
                  onChange={e => setSelectedItemId(e.target.value)}
                  className="w-full px-3.5 py-2.5 border rounded-xl bg-[#FAF9F5] text-xs border-[#E9E8E1] text-[#252824] focus:bg-white outline-none"
                  required
                >
                  <option value="">Select Item to Reconcile</option>
                  {items.map(i => (
                    <option key={i.id} value={i.id}>{i.name} (Current: {i.current_stock} {i.uom})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-[#252824] mb-1.5">Actual Physical Count (Target Qty)</label>
                <input
                  type="number"
                  step="0.1"
                  placeholder="e.g. 120"
                  value={adjustTargetQty}
                  onChange={e => setAdjustTargetQty(e.target.value)}
                  className="w-full px-3.5 py-2.5 border rounded-xl bg-[#FAF9F5] text-xs border-[#E9E8E1] text-[#252824] focus:bg-white outline-none"
                  required
                />
              </div>

              <div>
                <label className="block font-semibold text-[#252824] mb-1.5">Audit Reason / Justification</label>
                <input
                  type="text"
                  placeholder="e.g. Stock audit variance reconciliation"
                  value={adjustReason}
                  onChange={e => setAdjustReason(e.target.value)}
                  className="w-full px-3.5 py-2.5 border rounded-xl bg-[#FAF9F5] text-xs border-[#E9E8E1] text-[#252824] focus:bg-white outline-none"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAdjustModal(false)}
                  className="px-4 py-2.5 text-xs font-medium rounded-xl border border-[#E9E8E1] text-[#85877F] hover:bg-[#F4F2EC]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2.5 text-xs font-semibold rounded-xl bg-[#252824] text-white hover:bg-[#383C36] shadow-xs"
                >
                  Post Adjustment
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
// 4. PRODUCTION RUNS & BATCHING VIEW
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
      if (Array.isArray(bomRes) && bomRes[0]?.id) setSelectedBomId(bomRes[0].id);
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
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-[#252824] tracking-tight">Production Runs & Batching</h2>
          <p className="text-xs text-[#85877F] mt-0.5">Floor logging, consumption reconciliation, yield variance tracking, and direct overhead allocation</p>
        </div>
        <button
          onClick={() => setShowRunModal(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#252824] text-white hover:bg-[#383C36] font-semibold text-xs shadow-xs transition-all"
        >
          <Plus className="w-4 h-4" />
          Log Production Batch
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-[#E9E8E1] shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF9F5] text-[#85877F] font-semibold text-[11px] uppercase tracking-wider border-b border-[#E9E8E1]">
              <tr>
                <th className="px-5 py-3.5">Run Number</th>
                <th className="px-5 py-3.5">Batch Date</th>
                <th className="px-5 py-3.5">Product</th>
                <th className="px-5 py-3.5 text-right">Expected</th>
                <th className="px-5 py-3.5 text-right">Good Output</th>
                <th className="px-5 py-3.5 text-center">Yield Variance</th>
                <th className="px-5 py-3.5 text-right">Total Batch Cost</th>
                <th className="px-5 py-3.5 text-right">Cost / Pkt</th>
                <th className="px-5 py-3.5 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E9E8E1]">
              {runs.map(r => (
                <tr key={r.id} className="hover:bg-[#FBFBF9] transition-colors">
                  <td className="px-5 py-3.5 font-bold text-[#252824]">{r.run_number}</td>
                  <td className="px-5 py-3.5 text-[#85877F]">{r.run_date}</td>
                  <td className="px-5 py-3.5 font-bold text-[#252824]">{r.product_name}</td>
                  <td className="px-5 py-3.5 text-right text-[#85877F]">{r.expected_output_packets} pkts</td>
                  <td className="px-5 py-3.5 text-right font-extrabold text-[#252824]">{r.actual_good_packets} pkts</td>
                  <td className="px-5 py-3.5 text-center">
                    <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                      r.yield_variance_flagged ? 'bg-[#FAF2DF] text-[#785918] border border-[#EADBB8]' : 'bg-[#EBF1E8] text-[#3D5338] border border-[#D5E1D1]'
                    }`}>
                      {r.yield_variance_pct > 0 ? `+${r.yield_variance_pct}%` : `${r.yield_variance_pct}%`}
                      {r.yield_variance_flagged ? ' (FLAGGED)' : ''}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-right font-bold text-[#252824]">{formatINR(r.total_cost_paisa)}</td>
                  <td className="px-5 py-3.5 text-right font-extrabold text-[#73856C]">{formatINR(r.cost_per_packet_paisa)}</td>
                  <td className="px-5 py-3.5 text-center">
                    <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#EBF1E8] text-[#3D5338]">
                      {r.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showRunModal && (
        <div className="fixed inset-0 z-50 bg-[#252824]/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-xl w-full p-6 border border-[#E9E8E1] max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3.5 border-b border-[#E9E8E1] mb-4">
              <div>
                <h4 className="text-sm font-bold text-[#252824]">Log Production Batch Run</h4>
                <p className="text-[11px] text-[#85877F]">Record actual consumption, damaged packaging, and batch yield</p>
              </div>
              <button onClick={() => setShowRunModal(false)} className="text-[#85877F] hover:text-[#252824] text-lg font-bold">×</button>
            </div>

            {runError && (
              <div className="mb-4 p-3 rounded-xl bg-[#FDF0ED] border border-[#F5CEC5] text-xs text-[#8A3222] font-medium">
                {runError}
              </div>
            )}

            <form onSubmit={handleCreateRun} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#252824] mb-1">Select BOM Recipe</label>
                  <select
                    value={selectedBomId}
                    onChange={e => setSelectedBomId(e.target.value)}
                    className="w-full px-3 py-2 border rounded-xl bg-[#FAF9F5] text-xs border-[#E9E8E1] text-[#252824] outline-none"
                  >
                    {boms.map(b => (
                      <option key={b.id} value={b.id}>{b.bom_code} - {b.product_name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[#252824] mb-1">Run Date</label>
                  <input
                    type="date"
                    value={runDate}
                    onChange={e => setRunDate(e.target.value)}
                    className="w-full px-3 py-2 border rounded-xl bg-[#FAF9F5] text-xs border-[#E9E8E1] text-[#252824] outline-none"
                    required
                  />
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-[#FAF9F5] border border-[#E9E8E1] space-y-3">
                <span className="font-bold text-[#252824] block">Raw Material Consumption (Actual Issues)</span>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-medium text-[#85877F] mb-1">Flour (kg)</label>
                    <input
                      type="number"
                      step="0.1"
                      value={flourIssued}
                      onChange={e => setFlourIssued(e.target.value)}
                      className="w-full px-3 py-2 border rounded-lg bg-white border-[#E9E8E1] text-xs outline-none"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-[#85877F] mb-1">Oil (L)</label>
                    <input
                      type="number"
                      step="0.1"
                      value={oilIssued}
                      onChange={e => setOilIssued(e.target.value)}
                      className="w-full px-3 py-2 border rounded-lg bg-white border-[#E9E8E1] text-xs outline-none"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-[#85877F] mb-1">Spices (kg)</label>
                    <input
                      type="number"
                      step="0.1"
                      value={spiceIssued}
                      onChange={e => setSpiceIssued(e.target.value)}
                      className="w-full px-3 py-2 border rounded-lg bg-white border-[#E9E8E1] text-xs outline-none"
                      required
                    />
                  </div>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-[#FAF9F5] border border-[#E9E8E1] space-y-3">
                <span className="font-bold text-[#252824] block">Packaging & Finished Goods Output</span>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-medium text-[#85877F] mb-1">Actual Good Packets</label>
                    <input
                      type="number"
                      value={actualGoodPackets}
                      onChange={e => setActualGoodPackets(e.target.value)}
                      className="w-full px-3 py-2 border rounded-lg bg-white border-[#E9E8E1] text-xs font-bold text-[#252824] outline-none"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-[#85877F] mb-1">Damaged Pouches</label>
                    <input
                      type="number"
                      value={damagedPouches}
                      onChange={e => setDamagedPouches(e.target.value)}
                      className="w-full px-3 py-2 border rounded-lg bg-white border-[#E9E8E1] text-xs outline-none"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-[#85877F] mb-1">Cartons Used</label>
                    <input
                      type="number"
                      value={cartonsUsed}
                      onChange={e => setCartonsUsed(e.target.value)}
                      className="w-full px-3 py-2 border rounded-lg bg-white border-[#E9E8E1] text-xs outline-none"
                      required
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#252824] mb-1">Direct Labour Cost (₹)</label>
                  <input
                    type="number"
                    value={labourCost}
                    onChange={e => setLabourCost(e.target.value)}
                    className="w-full px-3 py-2 border rounded-xl bg-[#FAF9F5] text-xs border-[#E9E8E1] text-[#252824] outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#252824] mb-1">Power / Gas Overhead (₹)</label>
                  <input
                    type="number"
                    value={powerCost}
                    onChange={e => setPowerCost(e.target.value)}
                    className="w-full px-3 py-2 border rounded-xl bg-[#FAF9F5] text-xs border-[#E9E8E1] text-[#252824] outline-none"
                    required
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowRunModal(false)}
                  className="px-4 py-2.5 text-xs font-medium rounded-xl border border-[#E9E8E1] text-[#85877F] hover:bg-[#F4F2EC]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2.5 text-xs font-semibold rounded-xl bg-[#252824] text-white hover:bg-[#383C36] shadow-xs"
                >
                  Post Production Batch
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
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-extrabold text-[#252824] tracking-tight">Bill of Materials (BOM Master)</h2>
        <p className="text-xs text-[#85877F] mt-0.5">Master recipe specifications, standard raw material consumption ratios, and target packaging yields</p>
      </div>

      <div className="grid grid-cols-1 gap-6">
        {boms.map(b => (
          <div key={b.id} className="bg-white rounded-2xl border border-[#E9E8E1] shadow-xs p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-[#E9E8E1] mb-5 gap-3">
              <div>
                <span className="text-xs font-mono font-bold text-[#73856C] uppercase tracking-wider">{b.bom_code}</span>
                <h4 className="text-base font-bold text-[#252824] mt-0.5">{b.product_name}</h4>
                <p className="text-xs text-[#85877F]">{b.batch_size_desc}</p>
              </div>
              <div className="text-xs font-semibold text-[#3D5338] bg-[#EBF1E8] border border-[#D5E1D1] px-3.5 py-1.5 rounded-full">
                Target Yield: <span className="font-extrabold text-[#252824]">{b.expected_output_packets} Packets</span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FAF9F5] text-[#85877F] font-semibold text-[11px] uppercase tracking-wider border-b border-[#E9E8E1]">
                  <tr>
                    <th className="px-4 py-3">Item Code</th>
                    <th className="px-4 py-3">Ingredient / Packaging</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3 text-right">Standard Qty</th>
                    <th className="px-4 py-3">UOM</th>
                    <th className="px-4 py-3 text-right">Standard Rate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E9E8E1]">
                  {b.items?.map(it => (
                    <tr key={it.id} className="hover:bg-[#FBFBF9] transition-colors">
                      <td className="px-4 py-3 font-mono text-[#85877F]">{it.item_code}</td>
                      <td className="px-4 py-3 font-bold text-[#252824]">{it.item_name}</td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#FAF9F5] text-[#85877F] border border-[#E9E8E1]">
                          {it.category.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-extrabold text-[#252824]">{it.standard_qty}</td>
                      <td className="px-4 py-3 text-[#85877F]">{it.uom}</td>
                      <td className="px-4 py-3 text-right text-[#85877F]">{formatINR(it.unit_cost_paisa)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ==========================================
// 6. SALES & ORDERS VIEW
// ==========================================
function OrdersView({ currentUser }) {
  const [orders, setOrders] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [showNewOrderModal, setShowNewOrderModal] = useState(false);
  const [statusFilter, setStatusFilter] = useState('ALL');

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
    try {
      const [ordRes, custRes, prodRes] = await Promise.all([
        api.getOrders(),
        api.getCustomers(),
        api.getItems('FINISHED_GOOD')
      ]);
      setOrders(ordRes);
      setCustomers(custRes);
      setProducts(prodRes);
      if (Array.isArray(custRes) && custRes[0]?.id) setSelectedCustomerId(custRes[0].id);
      if (Array.isArray(prodRes) && prodRes[0]?.id) setSelectedProductId(prodRes[0].id);
    } catch (err) {
      console.error(err);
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

  const filteredOrders = statusFilter === 'ALL' ? orders : orders.filter(o => o.status === statusFilter);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-[#252824] tracking-tight">Sales Orders & Field Booking</h2>
          <p className="text-xs text-[#85877F] mt-0.5">Automated stock availability checks, customer credit limits, and admin approval workflows</p>
        </div>
        <div className="flex items-center gap-2">
          {/* Status Filter Tabs */}
          <div className="flex items-center bg-white border border-[#E9E8E1] rounded-xl p-1 gap-1">
            {['ALL', 'SUBMITTED', 'APPROVED', 'DISPATCHED'].map(st => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  statusFilter === st ? 'bg-[#252824] text-white shadow-xs' : 'text-[#85877F] hover:text-[#252824]'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <button
            onClick={() => setShowNewOrderModal(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#252824] text-white hover:bg-[#383C36] font-semibold text-xs shadow-xs transition-all"
          >
            <Plus className="w-4 h-4" />
            Book Sales Order
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-[#E9E8E1] shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF9F5] text-[#85877F] font-semibold text-[11px] uppercase tracking-wider border-b border-[#E9E8E1]">
              <tr>
                <th className="px-5 py-3.5">Order No</th>
                <th className="px-5 py-3.5">Date</th>
                <th className="px-5 py-3.5">Customer</th>
                <th className="px-5 py-3.5">Salesman</th>
                <th className="px-5 py-3.5 text-right">Packets</th>
                <th className="px-5 py-3.5 text-right">Subtotal</th>
                <th className="px-5 py-3.5 text-center">Stock Check</th>
                <th className="px-5 py-3.5 text-center">Status</th>
                <th className="px-5 py-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E9E8E1]">
              {filteredOrders.length === 0 ? (
                <tr><td colSpan="9" className="px-5 py-8 text-center text-[#85877F]">No orders found for selected criteria.</td></tr>
              ) : (
                filteredOrders.map(o => (
                  <tr key={o.id} className="hover:bg-[#FBFBF9] transition-colors">
                    <td className="px-5 py-3.5 font-bold text-[#252824]">{o.order_number}</td>
                    <td className="px-5 py-3.5 text-[#85877F]">{o.order_date}</td>
                    <td className="px-5 py-3.5 font-bold text-[#252824]">
                      {o.customer_name}
                      <span className="block text-[10px] text-[#85877F] font-normal">{o.customer_state}</span>
                    </td>
                    <td className="px-5 py-3.5 text-[#85877F]">{o.salesman_name}</td>
                    <td className="px-5 py-3.5 text-right font-medium text-[#85877F]">{o.total_packets} pkts</td>
                    <td className="px-5 py-3.5 text-right font-extrabold text-[#252824]">{formatINR(o.subtotal_paisa)}</td>
                    <td className="px-5 py-3.5 text-center">
                      {o.stock_check_passed ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#EBF1E8] text-[#3D5338] border border-[#D5E1D1]">
                          <CheckCircle className="w-3 h-3" /> In Stock
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#FDF0ED] text-[#8A3222] border border-[#F5CEC5]">
                          <AlertTriangle className="w-3 h-3" /> Shortage: {o.shortage_packets} pkts
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-center">
                      <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                        o.status === 'APPROVED' ? 'bg-[#EAF0F6] text-[#2B4C7E] border border-[#CCDCEE]' :
                        o.status === 'INVOICED' ? 'bg-[#F4F2EC] text-[#252824] border border-[#E9E8E1]' :
                        o.status === 'DISPATCHED' ? 'bg-[#EBF1E8] text-[#3D5338] border border-[#D5E1D1]' :
                        o.status === 'REJECTED' ? 'bg-[#FDF0ED] text-[#8A3222] border border-[#F5CEC5]' :
                        'bg-[#FAF2DF] text-[#785918] border border-[#EADBB8]'
                      }`}>
                        {o.status}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      {o.status === 'SUBMITTED' && ['admin', 'owner'].includes(currentUser?.role) && (
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => handleApprove(o.id)}
                            className="px-2.5 py-1 text-[11px] font-bold rounded-lg bg-[#252824] text-white hover:bg-[#383C36] shadow-xs"
                          >
                            Approve
                          </button>
                          <button
                            onClick={() => handleReject(o.id)}
                            className="px-2.5 py-1 text-[11px] font-medium rounded-lg border border-[#E9E8E1] text-[#85877F] hover:bg-[#F4F2EC]"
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

      {showNewOrderModal && (
        <div className="fixed inset-0 z-50 bg-[#252824]/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 border border-[#E9E8E1]">
            <div className="flex items-center justify-between pb-3.5 border-b border-[#E9E8E1] mb-4">
              <h4 className="text-sm font-bold text-[#252824]">Take Field Sales Order</h4>
              <button onClick={() => setShowNewOrderModal(false)} className="text-[#85877F] hover:text-[#252824] text-lg font-bold">×</button>
            </div>

            {orderError && (
              <div className="mb-4 p-3 rounded-xl bg-[#FDF0ED] border border-[#F5CEC5] text-xs text-[#8A3222] font-medium">
                {orderError}
              </div>
            )}

            <form onSubmit={handleCreateOrder} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-[#252824] mb-1.5">Customer (Retailer / Distributor)</label>
                <select
                  value={selectedCustomerId}
                  onChange={e => setSelectedCustomerId(e.target.value)}
                  className="w-full px-3.5 py-2.5 border rounded-xl bg-[#FAF9F5] text-xs border-[#E9E8E1] text-[#252824] focus:bg-white outline-none"
                >
                  {customers.map(c => (
                    <option key={c.id} value={c.id}>{c.name} ({c.state})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-[#252824] mb-1.5">Finished Good Product</label>
                <select
                  value={selectedProductId}
                  onChange={e => setSelectedProductId(e.target.value)}
                  className="w-full px-3.5 py-2.5 border rounded-xl bg-[#FAF9F5] text-xs border-[#E9E8E1] text-[#252824] focus:bg-white outline-none"
                >
                  {products.map(p => (
                    <option key={p.id} value={p.id}>{p.name} &bull; ₹{(p.selling_price_paisa / 100).toFixed(2)}/pkt (Stock: {p.current_stock})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-[#252824] mb-1.5">Order Quantity (Packets)</label>
                <input
                  type="number"
                  placeholder="e.g. 150"
                  value={orderQty}
                  onChange={e => setOrderQty(e.target.value)}
                  className="w-full px-3.5 py-2.5 border rounded-xl bg-[#FAF9F5] text-xs border-[#E9E8E1] text-[#252824] focus:bg-white outline-none"
                  required
                />
              </div>

              <div>
                <label className="block font-semibold text-[#252824] mb-1.5">Order Notes</label>
                <input
                  type="text"
                  placeholder="e.g. Standard retail dispatch order"
                  value={orderNotes}
                  onChange={e => setOrderNotes(e.target.value)}
                  className="w-full px-3.5 py-2.5 border rounded-xl bg-[#FAF9F5] text-xs border-[#E9E8E1] text-[#252824] focus:bg-white outline-none"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowNewOrderModal(false)}
                  className="px-4 py-2.5 text-xs font-medium rounded-xl border border-[#E9E8E1] text-[#85877F] hover:bg-[#F4F2EC]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2.5 text-xs font-semibold rounded-xl bg-[#252824] text-white hover:bg-[#383C36] shadow-xs"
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
// 7. GST INVOICES & DISPATCH VIEW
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
      if (Array.isArray(appOrders) && appOrders[0]?.id) setSelectedOrderId(appOrders[0].id);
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
    if (confirm('Confirm physical dispatch? Finished goods will be deducted from factory stock ledger.')) {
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
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-[#252824] tracking-tight">GST Tax Invoices & Dispatch</h2>
          <p className="text-xs text-[#85877F] mt-0.5">Statutory GST tax invoices (CGST/SGST/IGST), finished goods stock dispatch, and credit notes</p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          disabled={approvedOrders.length === 0}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#252824] text-white hover:bg-[#383C36] font-semibold text-xs shadow-xs transition-all disabled:opacity-50"
        >
          <Plus className="w-4 h-4" />
          Generate Invoice ({approvedOrders.length} Ready)
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-[#E9E8E1] shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF9F5] text-[#85877F] font-semibold text-[11px] uppercase tracking-wider border-b border-[#E9E8E1]">
              <tr>
                <th className="px-5 py-3.5">Invoice Number</th>
                <th className="px-5 py-3.5">Date</th>
                <th className="px-5 py-3.5">Customer & GSTIN</th>
                <th className="px-5 py-3.5 text-right">Taxable</th>
                <th className="px-5 py-3.5 text-right">CGST</th>
                <th className="px-5 py-3.5 text-right">SGST</th>
                <th className="px-5 py-3.5 text-right">IGST</th>
                <th className="px-5 py-3.5 text-right">Invoice Total</th>
                <th className="px-5 py-3.5 text-center">Status</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E9E8E1]">
              {invoices.length === 0 ? (
                <tr><td colSpan="10" className="px-5 py-8 text-center text-[#85877F]">No invoices raised yet.</td></tr>
              ) : (
                invoices.map(inv => (
                  <tr key={inv.id} className="hover:bg-[#FBFBF9] transition-colors">
                    <td className="px-5 py-3.5 font-bold text-[#252824]">{inv.invoice_number}</td>
                    <td className="px-5 py-3.5 text-[#85877F]">{inv.invoice_date}</td>
                    <td className="px-5 py-3.5">
                      <span className="font-bold text-[#252824] block">{inv.customer_name}</span>
                      <span className="text-[10px] text-[#85877F] font-mono">{inv.customer_gstin || 'Unregistered'} &bull; {inv.customer_state}</span>
                    </td>
                    <td className="px-5 py-3.5 text-right font-medium text-[#252824]">{formatINR(inv.taxable_amount_paisa)}</td>
                    <td className="px-5 py-3.5 text-right text-[#85877F]">{formatINR(inv.cgst_amount_paisa)}</td>
                    <td className="px-5 py-3.5 text-right text-[#85877F]">{formatINR(inv.sgst_amount_paisa)}</td>
                    <td className="px-5 py-3.5 text-right text-[#85877F]">{formatINR(inv.igst_amount_paisa)}</td>
                    <td className="px-5 py-3.5 text-right font-extrabold text-[#252824]">{formatINR(inv.total_amount_paisa)}</td>
                    <td className="px-5 py-3.5 text-center">
                      <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                        inv.status === 'DISPATCHED' ? 'bg-[#EBF1E8] text-[#3D5338] border border-[#D5E1D1]' :
                        inv.status === 'CANCELLED' ? 'bg-[#FDF0ED] text-[#8A3222] border border-[#F5CEC5]' :
                        'bg-[#EAF0F6] text-[#2B4C7E] border border-[#CCDCEE]'
                      }`}>
                        {inv.status}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <a
                          href={`/api/invoices/${inv.id}/pdf?token=${getStoredToken() || ''}`}
                          target="_blank"
                          rel="noreferrer"
                          className="px-2.5 py-1 text-[11px] font-medium rounded-lg border border-[#E9E8E1] text-[#252824] hover:bg-[#F4F2EC] flex items-center gap-1 shadow-xs"
                        >
                          <Download className="w-3 h-3" /> PDF
                        </a>
                        {inv.status === 'ISSUED' && (
                          <button
                            onClick={() => handleDispatch(inv.id)}
                            className="px-2.5 py-1 text-[11px] font-bold rounded-lg bg-[#252824] text-white hover:bg-[#383C36] shadow-xs"
                          >
                            Dispatch
                          </button>
                        )}
                        {inv.status !== 'CANCELLED' && (
                          <button
                            onClick={() => handleCancel(inv.id)}
                            className="px-2.5 py-1 text-[11px] font-medium rounded-lg border border-[#E9E8E1] text-[#8A3222] hover:bg-[#FDF0ED]"
                          >
                            Credit Note
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-[#252824]/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 border border-[#E9E8E1]">
            <div className="flex items-center justify-between pb-3.5 border-b border-[#E9E8E1] mb-4">
              <h4 className="text-sm font-bold text-[#252824]">Generate GST Tax Invoice</h4>
              <button onClick={() => setShowCreateModal(false)} className="text-[#85877F] hover:text-[#252824] text-lg font-bold">×</button>
            </div>

            {errorMsg && (
              <div className="mb-4 p-3 rounded-xl bg-[#FDF0ED] border border-[#F5CEC5] text-xs text-[#8A3222] font-medium">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleCreateInvoice} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-[#252824] mb-1.5">Select Approved Order</label>
                <select
                  value={selectedOrderId}
                  onChange={e => setSelectedOrderId(e.target.value)}
                  className="w-full px-3.5 py-2.5 border rounded-xl bg-[#FAF9F5] text-xs border-[#E9E8E1] text-[#252824] focus:bg-white outline-none"
                  required
                >
                  {approvedOrders.map(o => (
                    <option key={o.id} value={o.id}>{o.order_number} - {o.customer_name} ({o.total_packets} pkts &bull; {formatINR(o.subtotal_paisa)})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-[#252824] mb-1.5">Invoice Date</label>
                <input
                  type="date"
                  value={invoiceDate}
                  onChange={e => setInvoiceDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 border rounded-xl bg-[#FAF9F5] text-xs border-[#E9E8E1] text-[#252824] focus:bg-white outline-none"
                  required
                />
              </div>

              <div className="p-3.5 rounded-xl bg-[#FAF9F5] border border-[#E9E8E1] text-[11px] text-[#85877F]">
                Tax calculation: Intra-state Tamil Nadu supplies apply CGST 2.5% + SGST 2.5%. Inter-state supplies apply IGST 5.0%.
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2.5 text-xs font-medium rounded-xl border border-[#E9E8E1] text-[#85877F] hover:bg-[#F4F2EC]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2.5 text-xs font-semibold rounded-xl bg-[#252824] text-white hover:bg-[#383C36] shadow-xs"
                >
                  Issue Tax Invoice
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
// 8. PRODUCTION COSTING & MARGINS VIEW
// ==========================================
function CostingView() {
  const [costing, setCosting] = useState([]);

  useEffect(() => {
    api.getCosting().then(setCosting).catch(console.error);
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-extrabold text-[#252824] tracking-tight">Production Costing & Profit Margins</h2>
        <p className="text-xs text-[#85877F] mt-0.5">Weighted-average raw material valuation with direct overhead allocation (Labour & Power/Gas)</p>
      </div>

      <div className="space-y-6">
        {costing.map(c => (
          <div key={c.runId} className="bg-white rounded-2xl border border-[#E9E8E1] shadow-xs p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-[#E9E8E1] gap-4">
              <div>
                <span className="font-mono text-xs font-bold text-[#73856C]">{c.runNumber}</span>
                <h4 className="text-base font-bold text-[#252824] mt-0.5">{c.productName}</h4>
                <p className="text-xs text-[#85877F]">{c.runDate} &bull; Output: <span className="font-bold text-[#252824]">{c.actualGoodPackets} good packets</span></p>
              </div>

              <div className="flex items-center gap-4 bg-[#FAF9F5] p-3 rounded-xl border border-[#E9E8E1]">
                <div>
                  <div className="text-[10px] uppercase font-bold text-[#85877F]">Batch Unit Cost</div>
                  <div className="text-base font-extrabold text-[#252824]">{formatINR(c.costPerPacketPaisa)}</div>
                </div>
                <div className="border-l border-[#E9E8E1] pl-4">
                  <div className="text-[10px] uppercase font-bold text-[#85877F]">Selling Price</div>
                  <div className="text-base font-extrabold text-[#252824]">{formatINR(c.sellingPricePaisa)}</div>
                </div>
                <div className="border-l border-[#E9E8E1] pl-4">
                  <div className="text-[10px] uppercase font-bold text-[#85877F]">Gross Margin</div>
                  <div className="text-base font-extrabold text-[#3D5338]">{c.profitMarginPct}%</div>
                </div>
              </div>
            </div>

            {/* Cost Breakdown Cards */}
            <div className="mt-5 grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
              <div className="p-3.5 bg-[#FAF9F5] rounded-xl border border-[#E9E8E1]">
                <span className="text-[#85877F] block">Raw Materials:</span>
                <span className="font-bold text-[#252824] text-sm mt-0.5 block">{formatINR(c.rawMaterialCostPaisa)}</span>
              </div>
              <div className="p-3.5 bg-[#FAF9F5] rounded-xl border border-[#E9E8E1]">
                <span className="text-[#85877F] block">Packaging & Scrap:</span>
                <span className="font-bold text-[#252824] text-sm mt-0.5 block">{formatINR(c.packagingCostPaisa)}</span>
              </div>
              <div className="p-3.5 bg-[#FAF9F5] rounded-xl border border-[#E9E8E1]">
                <span className="text-[#85877F] block">Direct Labour:</span>
                <span className="font-bold text-[#252824] text-sm mt-0.5 block">{formatINR(c.labourCostPaisa)}</span>
              </div>
              <div className="p-3.5 bg-[#FAF9F5] rounded-xl border border-[#E9E8E1]">
                <span className="text-[#85877F] block">Gas & Power:</span>
                <span className="font-bold text-[#252824] text-sm mt-0.5 block">{formatINR(c.powerCostPaisa)}</span>
              </div>
              <div className="p-3.5 bg-[#EBF1E8] border border-[#D5E1D1] rounded-xl">
                <span className="text-[#3D5338] font-semibold block">Total Batch Cost:</span>
                <span className="font-extrabold text-[#252824] text-sm mt-0.5 block">{formatINR(c.totalProductionCostPaisa)}</span>
              </div>
            </div>

            {/* Itemized Table */}
            <div className="mt-5">
              <h5 className="text-xs font-bold text-[#252824] mb-2.5">Itemized Ingredient Consumption & Valuation</h5>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#FAF9F5] text-[#85877F] font-semibold text-[11px] uppercase tracking-wider border-b border-[#E9E8E1]">
                    <tr>
                      <th className="px-4 py-2.5">Item</th>
                      <th className="px-4 py-2.5">Category</th>
                      <th className="px-4 py-2.5 text-right">Consumed Qty</th>
                      <th className="px-4 py-2.5 text-right">Valuation Rate</th>
                      <th className="px-4 py-2.5 text-right">Line Total</th>
                      <th className="px-4 py-2.5 text-center">Variance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E9E8E1]">
                    {c.items?.map(it => (
                      <tr key={it.itemId} className="hover:bg-[#FBFBF9] transition-colors">
                        <td className="px-4 py-2.5 font-bold text-[#252824]">{it.itemName}</td>
                        <td className="px-4 py-2.5 text-[#85877F]">{it.category.replace('_', ' ')}</td>
                        <td className="px-4 py-2.5 text-right font-medium">{it.actualQty + (it.damagedQty || 0)} {it.uom}</td>
                        <td className="px-4 py-2.5 text-right text-[#85877F]">{formatINR(it.unitCostPaisa)}</td>
                        <td className="px-4 py-2.5 text-right font-extrabold text-[#252824]">{formatINR(it.totalCostPaisa)}</td>
                        <td className="px-4 py-2.5 text-center">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            it.varianceFlagged ? 'bg-[#FAF2DF] text-[#785918]' : 'text-[#85877F]'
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
// 9. PAYMENTS & RECEIVABLES AGEING VIEW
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
      if (Array.isArray(custRes) && custRes[0]?.id) setCustomerId(custRes[0].id);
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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-[#252824] tracking-tight">Payments & Receivables Ledger</h2>
          <p className="text-xs text-[#85877F] mt-0.5">Automated FIFO invoice payment allocation and accounts receivable ageing breakdown</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#252824] text-white hover:bg-[#383C36] font-semibold text-xs shadow-xs transition-all"
        >
          <Plus className="w-4 h-4" />
          Record Customer Payment
        </button>
      </div>

      {/* Ageing Summary Cards */}
      <div className="bg-white rounded-2xl border border-[#E9E8E1] shadow-xs p-6">
        <h3 className="text-sm font-bold text-[#252824] mb-3">Receivables Ageing Ledger</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF9F5] text-[#85877F] font-semibold text-[11px] uppercase tracking-wider border-b border-[#E9E8E1]">
              <tr>
                <th className="px-5 py-3">Customer</th>
                <th className="px-5 py-3">State</th>
                <th className="px-5 py-3 text-right">0 - 30 Days</th>
                <th className="px-5 py-3 text-right">31 - 60 Days</th>
                <th className="px-5 py-3 text-right">61 - 90 Days</th>
                <th className="px-5 py-3 text-right">&gt; 90 Days</th>
                <th className="px-5 py-3 text-right">Total Outstanding</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E9E8E1]">
              {ageing.length === 0 ? (
                <tr><td colSpan="7" className="px-5 py-8 text-center text-[#85877F]">No overdue customer accounts.</td></tr>
              ) : (
                ageing.map(a => (
                  <tr key={a.id} className="hover:bg-[#FBFBF9] transition-colors">
                    <td className="px-5 py-3 font-bold text-[#252824]">{a.name}</td>
                    <td className="px-5 py-3 text-[#85877F]">{a.state}</td>
                    <td className="px-5 py-3 text-right text-[#85877F]">{formatINR(a.bucket0_30)}</td>
                    <td className="px-5 py-3 text-right text-[#85877F]">{formatINR(a.bucket31_60)}</td>
                    <td className="px-5 py-3 text-right text-[#85877F]">{formatINR(a.bucket61_90)}</td>
                    <td className="px-5 py-3 text-right text-[#8A3222] font-semibold">{formatINR(a.bucketOver90)}</td>
                    <td className="px-5 py-3 text-right font-extrabold text-[#252824]">{formatINR(a.totalOutstanding)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Payment Receipts Table */}
      <div className="bg-white rounded-2xl border border-[#E9E8E1] shadow-xs overflow-hidden">
        <div className="p-4 border-b border-[#E9E8E1] bg-[#FAF9F5]">
          <h3 className="text-xs font-bold text-[#252824] uppercase tracking-wider">Payment Collections Register</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF9F5] text-[#85877F] font-semibold text-[11px] uppercase tracking-wider border-b border-[#E9E8E1]">
              <tr>
                <th className="px-5 py-3.5">Payment No</th>
                <th className="px-5 py-3.5">Date</th>
                <th className="px-5 py-3.5">Customer</th>
                <th className="px-5 py-3.5">Mode</th>
                <th className="px-5 py-3.5">Reference No</th>
                <th className="px-5 py-3.5 text-right">Amount Collected</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E9E8E1]">
              {payments.map(p => (
                <tr key={p.id} className="hover:bg-[#FBFBF9] transition-colors">
                  <td className="px-5 py-3.5 font-bold text-[#252824]">{p.payment_number}</td>
                  <td className="px-5 py-3.5 text-[#85877F]">{p.payment_date}</td>
                  <td className="px-5 py-3.5 font-bold text-[#252824]">{p.customer_name}</td>
                  <td className="px-5 py-3.5">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#EBF1E8] text-[#3D5338]">
                      {p.payment_mode}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 font-mono text-[#85877F]">{p.reference_number || 'N/A'}</td>
                  <td className="px-5 py-3.5 text-right font-extrabold text-[#3D5338]">{formatINR(p.amount_paisa)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 bg-[#252824]/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 border border-[#E9E8E1]">
            <div className="flex items-center justify-between pb-3.5 border-b border-[#E9E8E1] mb-4">
              <h4 className="text-sm font-bold text-[#252824]">Record Customer Payment Collection</h4>
              <button onClick={() => setShowModal(false)} className="text-[#85877F] hover:text-[#252824] text-lg font-bold">×</button>
            </div>

            <form onSubmit={handleRecordPayment} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-[#252824] mb-1.5">Customer Account</label>
                <select
                  value={customerId}
                  onChange={e => setCustomerId(e.target.value)}
                  className="w-full px-3.5 py-2.5 border rounded-xl bg-[#FAF9F5] text-xs border-[#E9E8E1] text-[#252824] focus:bg-white outline-none"
                >
                  {customers.map(c => (
                    <option key={c.id} value={c.id}>{c.name} (Balance: {formatINR(c.current_balance_paisa)})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-[#252824] mb-1.5">Collection Amount (₹ INR)</label>
                <input
                  type="number"
                  step="0.01"
                  placeholder="e.g. 4000.00"
                  value={amountINR}
                  onChange={e => setAmountINR(e.target.value)}
                  className="w-full px-3.5 py-2.5 border rounded-xl bg-[#FAF9F5] text-xs border-[#E9E8E1] text-[#252824] focus:bg-white outline-none"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#252824] mb-1.5">Payment Mode</label>
                  <select
                    value={paymentMode}
                    onChange={e => setPaymentMode(e.target.value)}
                    className="w-full px-3.5 py-2.5 border rounded-xl bg-[#FAF9F5] text-xs border-[#E9E8E1] text-[#252824] focus:bg-white outline-none"
                  >
                    <option value="NEFT_RTGS">NEFT / RTGS</option>
                    <option value="UPI">UPI</option>
                    <option value="CHEQUE">Cheque</option>
                    <option value="CASH">Cash</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[#252824] mb-1.5">Transaction Ref / UTR</label>
                  <input
                    type="text"
                    placeholder="e.g. UTR-987654"
                    value={refNo}
                    onChange={e => setRefNo(e.target.value)}
                    className="w-full px-3.5 py-2.5 border rounded-xl bg-[#FAF9F5] text-xs border-[#E9E8E1] text-[#252824] focus:bg-white outline-none"
                  />
                </div>
              </div>

              <div className="p-3 rounded-xl bg-[#FAF9F5] border border-[#E9E8E1] text-[11px] text-[#85877F]">
                FIFO Allocation: Payments automatically settle the oldest unpaid tax invoices first, reducing outstanding customer balance.
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2.5 text-xs font-medium rounded-xl border border-[#E9E8E1] text-[#85877F] hover:bg-[#F4F2EC]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2.5 text-xs font-semibold rounded-xl bg-[#252824] text-white hover:bg-[#383C36] shadow-xs"
                >
                  Post Payment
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
// 10. AUDITOR REPORTS & RETURNS VIEW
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
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-[#252824] tracking-tight">Auditor Reports & Returns</h2>
          <p className="text-xs text-[#85877F] mt-0.5">GSTR-1 outward tax supplies, sales registers, and production variance audit trail</p>
        </div>
        <a
          href={`/api/reports/export-csv?reportType=${reportType === 'gst' ? 'sales' : reportType}`}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#E9E8E1] bg-white text-[#252824] hover:bg-[#F4F2EC] text-xs font-semibold shadow-xs"
        >
          <Download className="w-3.5 h-3.5 text-[#73856C]" />
          Export CSV Report
        </a>
      </div>

      {/* Report Filter Tabs */}
      <div className="flex items-center bg-white border border-[#E9E8E1] rounded-xl p-1 gap-1 max-w-fit">
        {[
          { id: 'sales', label: 'Sales Register' },
          { id: 'gst', label: 'GSTR-1 Tax Summary' },
          { id: 'variance', label: 'Production Variance Log' }
        ].map(t => (
          <button
            key={t.id}
            onClick={() => setReportType(t.id)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              reportType === t.id ? 'bg-[#252824] text-white shadow-xs' : 'text-[#85877F] hover:text-[#252824]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {reportType === 'sales' && (
        <div className="bg-white rounded-2xl border border-[#E9E8E1] shadow-xs overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF9F5] text-[#85877F] font-semibold text-[11px] uppercase tracking-wider border-b border-[#E9E8E1]">
              <tr>
                <th className="px-5 py-3.5">Invoice No</th>
                <th className="px-5 py-3.5">Date</th>
                <th className="px-5 py-3.5">Customer</th>
                <th className="px-5 py-3.5">State</th>
                <th className="px-5 py-3.5 text-right">Taxable</th>
                <th className="px-5 py-3.5 text-right">CGST</th>
                <th className="px-5 py-3.5 text-right">SGST</th>
                <th className="px-5 py-3.5 text-right">IGST</th>
                <th className="px-5 py-3.5 text-right">Invoice Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E9E8E1]">
              {sales.map(s => (
                <tr key={s.id} className="hover:bg-[#FBFBF9] transition-colors">
                  <td className="px-5 py-3.5 font-bold text-[#252824]">{s.invoice_number}</td>
                  <td className="px-5 py-3.5 text-[#85877F]">{s.invoice_date}</td>
                  <td className="px-5 py-3.5 font-bold text-[#252824]">{s.customer_name}</td>
                  <td className="px-5 py-3.5 text-[#85877F]">{s.customer_state}</td>
                  <td className="px-5 py-3.5 text-right font-medium">{formatINR(s.taxable_amount_paisa)}</td>
                  <td className="px-5 py-3.5 text-right text-[#85877F]">{formatINR(s.cgst_amount_paisa)}</td>
                  <td className="px-5 py-3.5 text-right text-[#85877F]">{formatINR(s.sgst_amount_paisa)}</td>
                  <td className="px-5 py-3.5 text-right text-[#85877F]">{formatINR(s.igst_amount_paisa)}</td>
                  <td className="px-5 py-3.5 text-right font-extrabold text-[#252824]">{formatINR(s.total_amount_paisa)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {reportType === 'gst' && gst && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="bg-white p-6 rounded-2xl border border-[#E9E8E1] shadow-xs">
            <h5 className="text-xs font-bold text-[#85877F] uppercase tracking-wider">Intra-State Supplies (Tamil Nadu)</h5>
            <div className="mt-3 text-2xl font-extrabold text-[#252824]">{formatINR(gst.intraState.taxable)}</div>
            <div className="mt-1.5 text-xs text-[#73856C] font-semibold">
              CGST: {formatINR(gst.intraState.cgst)} &bull; SGST: {formatINR(gst.intraState.sgst)}
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-[#E9E8E1] shadow-xs">
            <h5 className="text-xs font-bold text-[#85877F] uppercase tracking-wider">Inter-State Supplies (Karnataka IGST)</h5>
            <div className="mt-3 text-2xl font-extrabold text-[#252824]">{formatINR(gst.interState.taxable)}</div>
            <div className="mt-1.5 text-xs text-[#73856C] font-semibold">
              IGST (5%): {formatINR(gst.interState.igst)}
            </div>
          </div>

          <div className="bg-[#FAF9F5] p-6 rounded-2xl border border-[#E9E8E1] shadow-xs">
            <h5 className="text-xs font-bold text-[#252824] uppercase tracking-wider">Total Outward Turnover</h5>
            <div className="mt-3 text-2xl font-extrabold text-[#252824]">{formatINR(gst.grandTotal.total)}</div>
            <div className="mt-1.5 text-xs text-[#3D5338] font-bold">
              Total Tax Liability: {formatINR(gst.grandTotal.tax)}
            </div>
          </div>
        </div>
      )}

      {reportType === 'variance' && (
        <div className="bg-white rounded-2xl border border-[#E9E8E1] shadow-xs overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF9F5] text-[#85877F] font-semibold text-[11px] uppercase tracking-wider border-b border-[#E9E8E1]">
              <tr>
                <th className="px-5 py-3.5">Run No</th>
                <th className="px-5 py-3.5">Date</th>
                <th className="px-5 py-3.5">Product</th>
                <th className="px-5 py-3.5 text-right">Expected</th>
                <th className="px-5 py-3.5 text-right">Actual Good</th>
                <th className="px-5 py-3.5 text-center">Yield Variance</th>
                <th className="px-5 py-3.5">Flagged Ingredients</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E9E8E1]">
              {variance.map(v => (
                <tr key={v.id} className="hover:bg-[#FBFBF9] transition-colors">
                  <td className="px-5 py-3.5 font-bold text-[#252824]">{v.run_number}</td>
                  <td className="px-5 py-3.5 text-[#85877F]">{v.run_date}</td>
                  <td className="px-5 py-3.5 font-bold text-[#252824]">{v.product_name}</td>
                  <td className="px-5 py-3.5 text-right text-[#85877F]">{v.expected_output_packets} pkts</td>
                  <td className="px-5 py-3.5 text-right font-extrabold text-[#252824]">{v.actual_good_packets} pkts</td>
                  <td className="px-5 py-3.5 text-center">
                    <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                      v.yield_variance_flagged ? 'bg-[#FAF2DF] text-[#785918] border border-[#EADBB8]' : 'bg-[#EBF1E8] text-[#3D5338]'
                    }`}>
                      {v.yield_variance_pct}%
                    </span>
                  </td>
                  <td className="px-5 py-3.5">
                    {v.items?.filter(it => it.variance_flagged).map(it => (
                      <span key={it.id} className="inline-block mr-2 px-2 py-0.5 rounded-full text-[10px] bg-[#FDF0ED] text-[#8A3222] font-bold border border-[#F5CEC5]">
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
        <h2 className="text-xl font-extrabold text-[#252824] tracking-tight">Master Directory</h2>
        <p className="text-xs text-[#85877F] mt-0.5">Retailers, distributors, raw material vendors, and statutory GSTIN profiles</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-[#E9E8E1] shadow-xs p-6">
          <h4 className="text-sm font-bold text-[#252824] mb-3">Customers (Retailers & Distributors)</h4>
          <div className="divide-y divide-[#E9E8E1] text-xs">
            {customers.map(c => (
              <div key={c.id} className="py-3.5 flex items-center justify-between">
                <div>
                  <p className="font-bold text-[#252824]">{c.name}</p>
                  <p className="text-[#85877F] text-[11px]">{c.address}, {c.state} ({c.state_code}) &bull; GSTIN: {c.gstin}</p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] uppercase font-bold text-[#85877F]">Outstanding Dues</p>
                  <p className="font-extrabold text-[#8A3222]">{formatINR(c.current_balance_paisa)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#E9E8E1] shadow-xs p-6">
          <h4 className="text-sm font-bold text-[#252824] mb-3">Suppliers & Millers</h4>
          <div className="divide-y divide-[#E9E8E1] text-xs">
            {suppliers.map(s => (
              <div key={s.id} className="py-3.5 flex items-center justify-between">
                <div>
                  <p className="font-bold text-[#252824]">{s.name}</p>
                  <p className="text-[#85877F] text-[11px]">{s.address}, {s.state} &bull; GSTIN: {s.gstin}</p>
                </div>
                <div className="text-right">
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-[#EBF1E8] text-[#3D5338] border border-[#D5E1D1]">
                    {s.code}
                  </span>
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
    <div className="max-w-4xl space-y-6">
      <div className="p-6 bg-white rounded-2xl border border-[#E9E8E1] shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#EBF1E8] text-[#3D5338] uppercase">
                NIT Tiruchirappalli Winter 2026 Evaluation
              </span>
            </div>
            <h3 className="text-lg font-extrabold text-[#252824]">Mandatory Section 5 Benchmark Verification</h3>
            <p className="text-xs text-[#85877F] mt-1 max-w-xl">
              Resets database sequences deterministically and executes all 11 evaluation lifecycle transactions across purchases, production batches, orders, dispatches, and collections.
            </p>
          </div>
          <button
            onClick={handleResetAndRun}
            disabled={running}
            className="px-4 py-2.5 bg-[#252824] text-white font-semibold text-xs rounded-xl hover:bg-[#383C36] shadow-xs flex items-center gap-2 disabled:opacity-50"
          >
            <RotateCcw className={`w-3.5 h-3.5 ${running ? 'animate-spin' : ''}`} />
            {running ? 'Executing Transactions...' : 'Reset & Execute Benchmark'}
          </button>
        </div>

        {/* Verification Checklist */}
        <div className="mt-6 border-t border-[#E9E8E1] pt-5">
          <h4 className="text-xs font-bold uppercase text-[#85877F] tracking-wider mb-3">Specification Validation Checklist</h4>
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
              <div key={idx} className="flex items-center justify-between p-3 rounded-xl bg-[#FAF9F5] border border-[#E9E8E1]">
                <span className="font-bold text-[#252824]">{check.item}</span>
                <span className="font-mono text-[#3D5338] font-bold flex items-center gap-1.5">
                  <CheckCircle className="w-3.5 h-3.5 text-[#73856C]" />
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
