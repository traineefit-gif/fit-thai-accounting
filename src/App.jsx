// ============================================================================
// MAIN ENTRY ROUTER (Clean & Modular)
// ตำแหน่งไฟล์ในโปรเจกต์: src/App.jsx
// ============================================================================

import React from 'react';
import { AccountingProvider, useAccounting } from './context/AccountingContext';
import Layout from './components/layout/Layout';
import StaffModule from './components/pages/StaffModule';
import AdminModule from './components/pages/AdminModule';

function WorkspaceRouter() {
  const { activeMenu } = useAccounting();
  const isStaffMenu = ['my-expenses', 'my-settlements', 'my-petty-cash-sale', 'my-petty-cash-buying'].includes(activeMenu);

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