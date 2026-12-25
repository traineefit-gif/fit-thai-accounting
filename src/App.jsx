// ============================================================================
// MAIN ENTRY ROUTER (With Email Login Gate)
// ตำแหน่งไฟล์ในโปรเจกต์: src/App.jsx
// ============================================================================

import React, { useState } from 'react';
import { Mail, ArrowRight, ShieldCheck, AlertCircle } from 'lucide-react';
import { AccountingProvider, useAccounting } from './context/AccountingContext';
import Layout from './components/layout/Layout';
import StaffModule from './components/pages/StaffModule';
import AdminModule from './components/pages/AdminModule';

function LoginScreen() {
  const { loginWithEmail, authError, loading } = useAccounting();
  const [emailInput, setEmailInput] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleaned = emailInput.trim().toLowerCase();
    if (!cleaned) return;
    await loginWithEmail(cleaned);
  };

  return (
    <div className="min-h-screen bg-[#062419] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden">
        <div className="bg-[#0D3A29] px-6 py-7 text-white text-center">
          <div className="w-12 h-12 rounded-xl bg-emerald-400 text-[#062419] font-black text-lg flex items-center justify-center mx-auto mb-3">
            FT
          </div>
          <h1 className="text-xl font-extrabold tracking-tight">FIT THAI Accounting</h1>
          <p className="text-xs text-emerald-200/80 mt-1">
            Expense & Settlement Management System
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="flex items-center gap-2 text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5">
            <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>กรุณากรอกอีเมลพนักงานที่ลงทะเบียนไว้ในระบบเพื่อเข้าสู่ระบบ</span>
          </div>

          {authError && (
            <div className="flex items-start gap-2 text-xs text-rose-800 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2.5">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{authError}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              อีเมลพนักงาน (Company Email)
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                autoFocus
                placeholder="name@fitthai.net"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#0D3A29] focus:ring-2 focus:ring-emerald-900/10"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-xl bg-[#0D3A29] hover:bg-[#15523B] text-white text-sm font-bold flex items-center justify-center gap-2 transition disabled:opacity-50"
          >
            <span>{loading ? 'กำลังตรวจสอบสิทธิ์...' : 'เข้าสู่ระบบ'}</span>
            {!loading && <ArrowRight className="w-4 h-4" />}
          </button>
        </form>
      </div>
    </div>
  );
}

function WorkspaceRouter() {
  const { activeMenu, userEmail } = useAccounting();
  const isStaffMenu = [
    'my-expenses',
    'my-settlements',
    'my-petty-cash-sale',
    'my-petty-cash-buying'
  ].includes(activeMenu);

  if (!userEmail) {
    return <LoginScreen />;
  }

  return (
    <Layout>
      {isStaffMenu ? <StaffModule /> : <AdminModule />}
    </Layout>
  );
}

export default function App() {
  return (
    <AccountingProvider>
      <WorkspaceRouter />
    </AccountingProvider>
  );
}