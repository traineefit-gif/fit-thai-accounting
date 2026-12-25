// ============================================================================
// MAIN ENTRY ROUTER (With Google Sign-In Gate — AssetFIT Style)
// ตำแหน่งไฟล์ในโปรเจกต์: src/App.jsx
// ============================================================================

import React, { useEffect, useRef, useState } from 'react';
import { ShieldCheck, AlertCircle, UserCheck } from 'lucide-react';
import { AccountingProvider, useAccounting } from './context/AccountingContext';
import Layout from './components/layout/Layout';
import StaffModule from './components/pages/StaffModule';
import AdminModule from './components/pages/AdminModule';

// ใส่ Google Client ID ที่ได้จาก Google Cloud Console (อันเดียวกับ AssetFIT ได้เลย)
const GOOGLE_CLIENT_ID =
  import.meta.env.VITE_GOOGLE_CLIENT_ID ||
  'YOUR_GOOGLE_CLIENT_ID.apps.googleusercontent.com';

function decodeJwtPayload(token) {
  try {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(jsonPayload);
  } catch (e) {
    return null;
  }
}

function LoginScreen() {
  const { loginWithEmail, authError, loading } = useAccounting();
  const googleBtnRef = useRef(null);
  const [gsiReady, setGsiReady] = useState(false);

  useEffect(() => {
    let timer = null;

    const initGoogleSignIn = () => {
      if (!window.google?.accounts?.id || !googleBtnRef.current) return false;

      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: async (response) => {
          const payload = decodeJwtPayload(response?.credential || '');
          const email = String(payload?.email || '').trim().toLowerCase();
          if (email) {
            await loginWithEmail(email);
          }
        },
        auto_select: false,
        cancel_on_tap_outside: true
      });

      googleBtnRef.current.innerHTML = '';
      window.google.accounts.id.renderButton(googleBtnRef.current, {
        theme: 'filled_blue',
        size: 'large',
        shape: 'pill',
        text: 'signin_with',
        width: 280
      });

      setGsiReady(true);
      return true;
    };

    if (!initGoogleSignIn()) {
      timer = setInterval(() => {
        if (initGoogleSignIn()) clearInterval(timer);
      }, 300);
    }

    return () => {
      if (timer) clearInterval(timer);
    };
  }, [loginWithEmail]);

  return (
    <div className="min-h-screen bg-[#061310] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden border border-slate-100">
        {/* Header โลโก้ */}
        <div className="px-8 pt-9 pb-6 text-center">
          <div className="w-14 h-14 rounded-2xl bg-[#0D3A29] text-emerald-300 font-black text-xl flex items-center justify-center mx-auto mb-4 shadow-md">
            FT
          </div>
          <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">
            เข้าสู่ระบบ FIT THAI Accounting
          </h1>
          <p className="text-xs text-slate-500 mt-1.5">
            ยืนยันตัวตนด้วยบัญชี Google ของพนักงาน (FIT THAI CO., LTD.)
          </p>
        </div>

        {/* กล่องสิทธิ์ + ปุ่ม Google Sign-In */}
        <div className="px-8 pb-7 space-y-5">
          <div className="bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3.5 text-left">
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-800">
              <UserCheck className="w-4 h-4 text-[#0D3A29]" />
              <span>ADMIN / USER</span>
            </div>
            <p className="text-[11px] text-slate-500 mt-1">
              ยืนยันตัวตนด้วยบัญชี Google ของพนักงาน (FIT THAI CO., LTD.)
            </p>
          </div>

          {authError && (
            <div className="flex items-start gap-2 text-xs text-rose-800 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{authError}</span>
            </div>
          )}

          <div className="flex flex-col items-center gap-2.5 py-1">
            <div ref={googleBtnRef} className="min-h-[44px] flex items-center justify-center" />
            {!gsiReady && !loading && (
              <p className="text-[11px] text-slate-400">กำลังโหลดปุ่ม Google Sign-In...</p>
            )}
            {loading && (
              <p className="text-xs font-semibold text-emerald-700">กำลังตรวจสอบสิทธิ์...</p>
            )}
            <p className="text-[11px] text-slate-400">
              แตะเพื่อเลือกบัญชี Google (@fitthai.net) ของคุณ
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="px-8 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
          <span>FIT THAI CO., LTD.</span>
          <span className="inline-flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
            Accounting Platform
          </span>
        </div>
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