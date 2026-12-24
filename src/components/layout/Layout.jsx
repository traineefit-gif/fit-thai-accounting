// ============================================================================
// MAIN APPLICATION LAYOUT (Responsive Mobile Drawer + Full-Height Sidebar)
// ตำแหน่งไฟล์ในโปรเจกต์: src/components/layout/Layout.jsx
// ============================================================================

import React, { useState } from 'react';
import {
  Receipt, FileText, Users, Building2, Layers, CreditCard, Wallet,
  BarChart3, Settings, RefreshCw, UserCheck, ShieldCheck, FolderOpen,
  Menu, X
} from 'lucide-react';
import { useAccounting } from '../../context/AccountingContext';

const LANG_OPTIONS = [
  { code: 'EN', label: 'EN', flagUrl: 'https://flagcdn.com/w20/gb.png' },
  { code: 'TH', label: 'TH', flagUrl: 'https://flagcdn.com/w20/th.png' },
  { code: 'JP', label: 'JP', flagUrl: 'https://flagcdn.com/w20/jp.png' }
];

export default function Layout({ children }) {
  const {
    role, previewRole, changePreviewRole, lang, setLang, activeMenu, setActiveMenu, userProfile,
    t, toast, refreshAllData, loading, settlements, expenses, documents
  } = useAccounting();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const realIsAdmin = ['Owner', 'Admin', 'Accounting', 'Manager'].includes(userProfile?.authority);
  const userDeptNorm = String(userProfile?.department || '').toLowerCase();

  // แสดงเมนูตามโหมดจำลอง (ถ้าเป็น Admin) หรือตามแผนกจริง (ถ้าเป็น Staff)
  const showSalePcMenu = realIsAdmin
    ? (previewRole === 'admin' || previewRole === 'staff-sale')
    : userDeptNorm.includes('sale');

  const showBuyingPcMenu = realIsAdmin
    ? (previewRole === 'admin' || previewRole === 'staff-buying')
    : userDeptNorm.includes('buy');

  const staffMenus = [
    { id: 'my-expenses', label: t.myExpenses || 'เอกสาร', icon: Receipt },
    { id: 'my-settlements', label: t.mySettlements || 'เบิกจ่าย (Apply)', icon: FileText, badge: settlements.length, badgeColor: 'bg-emerald-500 text-slate-950' },
    ...(showSalePcMenu
      ? [{ id: 'my-petty-cash-sale', label: t.myPettyCashSale || 'เงินสดย่อย (Sale)', icon: Wallet }]
      : []),
    ...(showBuyingPcMenu
      ? [{ id: 'my-petty-cash-buying', label: t.myPettyCashBuying || 'เงินสดย่อย (Buying)', icon: Wallet }]
      : []),
  ];

  const pendingCompanyDocsCount = (documents || []).filter(d => d.status === 'Pending' && d.track !== 'STAFF').length;
  const pendingStaffDocsCount = (documents || []).filter(d => d.status === 'Pending' && d.track === 'STAFF').length;
  const submittedSetsCount = settlements.filter(s => s.status === 'Submitted').length;
  const waitingPayCount = expenses.filter(e => e.status === 'Waiting Payment').length;

  const adminMenus = [
    { id: 'company-documents', label: t.companyDocuments || 'Company Documents', icon: FolderOpen, badge: pendingCompanyDocsCount, badgeColor: 'bg-amber-400 text-slate-950' },
    { id: 'staff-documents', label: t.staffDocuments || 'Staff Documents', icon: Users, badge: pendingStaffDocsCount, badgeColor: 'bg-amber-400 text-slate-950' },
    { id: 'settlements', label: t.settlements || 'Settlements', icon: Layers, badge: submittedSetsCount, badgeColor: 'bg-amber-400 text-slate-950' },
    { id: 'company-expenses', label: t.companyExpenses || 'Company Expenses', icon: Building2 },
    { id: 'payments', label: t.payments || 'Payments', icon: CreditCard, badge: waitingPayCount, badgeColor: 'bg-amber-400 text-slate-950' },
    { id: 'petty-cash', label: t.pettyCash || 'Petty Cash', icon: Wallet },
    { id: 'summary', label: t.summary || 'Summary', icon: BarChart3 },
    { id: 'settings', label: t.settings || 'Settings & Master', icon: Settings },
  ];

  const allMenus = [...staffMenus, ...adminMenus];
  const currentTitle = allMenus.find(m => m.id === activeMenu)?.label || (t.companyExpenses || 'ค่าใช้จ่ายบริษัท');

  const renderMenuBtn = (item, sectionPrefix = '') => {
    const Icon = item.icon;
    const isActive = activeMenu === item.id;
    return (
      <button
        key={`${sectionPrefix}${item.id}`}
        onClick={() => {
          setActiveMenu(item.id);
          setMobileMenuOpen(false);
        }}
        className={`w-full flex items-center justify-between px-3 py-2.5 lg:py-2 rounded-xl text-[13px] font-medium transition-all ${
          isActive
            ? 'bg-[#10B981] text-slate-950 font-bold shadow-sm'
            : 'text-emerald-100/80 hover:bg-white/10 hover:text-white'
        }`}
      >
        <div className="flex items-center gap-2.5 truncate">
          <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-slate-950' : 'text-emerald-400'}`} />
          <span className="truncate">{item.label}</span>
        </div>
        {item.badge > 0 && (
          <span className={`px-2 py-0.5 text-[11px] font-bold rounded-full ${isActive ? 'bg-slate-950 text-white' : item.badgeColor}`}>
            {item.badge}
          </span>
        )}
      </button>
    );
  };

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden flex bg-[#F4F6F5] text-slate-800 font-sans">
      {/* ฉากหลังมืดเมื่อเปิดเมนูบนมือถือ */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden backdrop-blur-[1px]"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar: สไลด์ออกบนมือถือ, แสดงค้างบนคอมพิวเตอร์ */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 h-screen bg-[#07261C] text-white flex flex-col justify-between shrink-0 select-none transform transition-transform duration-200 ease-in-out lg:static lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
        }`}
      >
        <div className="p-4 pb-2 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#10B981] flex items-center justify-center font-extrabold text-slate-950 text-base shadow">
              FT
            </div>
            <div>
              <div className="font-extrabold tracking-wide text-sm leading-tight">FIT THAI</div>
              <div className="text-[11px] text-emerald-400 font-medium">Expense Management</div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white"
            aria-label="Close menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 px-3 py-2 space-y-4 overflow-y-auto">
          <div className="space-y-1">
            <div className="px-3 text-[10px] font-bold uppercase tracking-wider text-emerald-400/80 mb-1.5">
              {t.staffSection || 'พนักงาน'}
            </div>
            {staffMenus.map(m => renderMenuBtn(m, 'staff-'))}
          </div>

          {role === 'admin' && (
            <div className="space-y-1 pt-3 border-t border-white/10">
              <div className="px-3 text-[10px] font-bold uppercase tracking-wider text-emerald-400/80 mb-1.5">
                {t.adminSection || 'ผู้ดูแลระบบ'}
              </div>
              {adminMenus.map(m => renderMenuBtn(m, 'admin-'))}
            </div>
          )}
        </div>

        <div className="p-2.5 m-3 rounded-xl bg-black/30 border border-white/10 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-full bg-emerald-600 flex items-center justify-center font-bold text-xs shrink-0 uppercase">
              {(userProfile?.nickName || userProfile?.name || 'TF').slice(0, 2)}
            </div>
            <div className="truncate">
              <div className="text-xs font-bold truncate">{userProfile?.nickName || userProfile?.name || 'Trainee Fit'}</div>
              <div className="text-[10px] text-emerald-400 flex items-center gap-1 truncate">
                {role === 'admin' ? <ShieldCheck className="w-3 h-3 shrink-0" /> : <UserCheck className="w-3 h-3 shrink-0" />}
                <span className="truncate">
                  {role === 'admin'
                    ? 'Admin'
                    : (previewRole === 'staff-sale'
                        ? 'Preview: Sale'
                        : previewRole === 'staff-buying'
                        ? 'Preview: Buying'
                        : previewRole === 'staff-general'
                        ? 'Preview: General'
                        : (userProfile?.department ? `Staff · ${userProfile.department}` : 'Staff'))}
                </span>
              </div>
            </div>
          </div>

          {realIsAdmin && (
            <select
              value={previewRole}
              onChange={(e) => {
                changePreviewRole(e.target.value);
                setMobileMenuOpen(false);
              }}
              className="px-2 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-200 border border-emerald-500/40 text-[11px] font-bold outline-none cursor-pointer max-w-[115px] shrink-0"
              title="จำลองมุมมองผู้ใช้งานตามแผนก"
            >
              <option value="admin" className="text-slate-900 bg-white">Admin (Full)</option>
              <option value="staff-sale" className="text-slate-900 bg-white">Staff: Sale</option>
              <option value="staff-buying" className="text-slate-900 bg-white">Staff: Buying</option>
              <option value="staff-general" className="text-slate-900 bg-white">Staff: General</option>
            </select>
          )}
        </div>
      </aside>

      {/* Main Content Area: กว้างเต็ม 100% บนมือถือ */}
      <div className="flex-1 min-h-screen lg:h-screen flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-14 sm:h-16 bg-white border-b border-slate-200 px-3 sm:px-6 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-1 rounded-lg hover:bg-slate-100 text-slate-700 shrink-0"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-base sm:text-xl font-bold text-slate-900 truncate">{currentTitle}</h1>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            {/* Language Switcher: Clean White Pill + ธงชาติ */}
            <div className="inline-flex items-center p-0.5 sm:p-1 rounded-xl bg-slate-100/90 border border-slate-200/80 shadow-inner">
              {LANG_OPTIONS.map((item) => {
                const active = lang === item.code;
                return (
                  <button
                    key={item.code}
                    type="button"
                    onClick={() => setLang(item.code)}
                    className={`inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1 sm:py-1.5 rounded-lg text-[11px] sm:text-xs font-bold transition-all duration-200 ${
                      active
                        ? 'bg-white text-[#0D3A29] shadow-sm ring-1 ring-slate-200/70'
                        : 'text-slate-500 hover:text-slate-800 hover:bg-white/60'
                    }`}
                  >
                    <img
                      src={item.flagUrl}
                      alt={item.code}
                      className="w-3.5 h-2.5 sm:w-4 sm:h-3 rounded-[2px] object-cover shadow-[0_0_0_1px_rgba(0,0,0,0.08)]"
                    />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>

            <button
              onClick={() => refreshAllData && refreshAllData(false)}
              disabled={loading}
              className="inline-flex items-center justify-center gap-1.5 p-2 sm:px-3.5 sm:py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 disabled:opacity-50"
              aria-label={t.refresh || 'อัปเดต'}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">{t.refresh || 'อัปเดต'}</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-3 sm:p-6 lg:overflow-y-auto overflow-x-hidden">
          {children}
        </main>
      </div>

      {toast && (
        <div className={`fixed bottom-4 left-4 right-4 sm:left-auto sm:right-5 sm:bottom-5 z-50 px-4 py-3 rounded-xl shadow-lg text-xs font-bold text-white text-center sm:text-left transition-all ${
          toast.type === 'error' ? 'bg-rose-600' : toast.type === 'warning' ? 'bg-amber-600' : 'bg-[#0F4C3A]'
        }`}>
          {toast.msg}
        </div>
      )}
    </div>
  );
}