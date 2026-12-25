// ============================================================================
// CENTRALIZED STATE & BUSINESS LOGIC (Auto-Sync + Real File Upload + Email Auth)
// ตำแหน่งไฟล์ในโปรเจกต์: src/context/AccountingContext.jsx
// ============================================================================

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  callGAS,
  reExtractSlipForQuickPay,
  createPaidExpenseFromDocument,
  createPaidExpenseFromSlip
} from '../services/gasApi';
import { LABELS } from '../translations';

const AccountingContext = createContext();
const CACHE_KEY = 'fit_thai_acc_bootstrap_v3';
const USER_EMAIL_KEY = 'fit_user_email';

function readCachedBootstrap() {
  try {
    localStorage.removeItem('fit_thai_acc_bootstrap_v1');
    const raw = localStorage.getItem(CACHE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
}

function readStoredEmail() {
  try {
    return String(localStorage.getItem(USER_EMAIL_KEY) || '').trim().toLowerCase();
  } catch (e) {
    return '';
  }
}

export function AccountingProvider({ children }) {
  const cached = readCachedBootstrap();

  const [userEmail, setUserEmail] = useState(() => readStoredEmail());
  const [authError, setAuthError] = useState('');

  const [lang, setLang] = useState('TH');
  const [role, setRole] = useState('admin');
  const [previewRole, setPreviewRole] = useState('admin'); // 'admin' | 'staff-sale' | 'staff-buying' | 'staff-general'
  const [activeMenu, setActiveMenu] = useState('company-expenses');
  const [toast, setToast] = useState(null);
  const [loading, setLoading] = useState(!cached);
  const [uploadingReceipt, setUploadingReceipt] = useState(false);

  const [documents, setDocuments] = useState(cached?.documents || []);
  const [settlements, setSettlements] = useState(cached?.settlements || []);
  const [expenses, setExpenses] = useState(cached?.expenses || []);
  const [slips, setSlips] = useState(cached?.slips || []);
  const [suppliers, setSuppliers] = useState(cached?.suppliers || []);
  const [templates, setTemplates] = useState(cached?.templates || []);
  const [pettyCash, setPettyCash] = useState(cached?.pettyCash || []);
  const [salesPettyCash, setSalesPettyCash] = useState(cached?.salesPettyCash || []);
  const [buyingPettyCash, setBuyingPettyCash] = useState(cached?.buyingPettyCash || []);
  const [userProfile, setUserProfile] = useState(cached?.userProfile || {
    email: '',
    name: 'Trainee Fit',
    department: '',
    authority: 'Admin',
    canAccessSalePettyCash: true,
    canAccessBuyingPettyCash: true
  });

  const t = LABELS[lang] || LABELS.TH;

  const notify = useCallback((msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 4000);
  }, []);

  // --- โหลดข้อมูลจริงจาก Google Apps Script อัตโนมัติ (เช็กอีเมลก่อนยิง API) ---
  const refreshAllData = useCallback(async (silent = false, emailOverride = null) => {
    const activeEmail = String(emailOverride ?? readStoredEmail()).trim().toLowerCase();
    if (!activeEmail) {
      setLoading(false);
      return false;
    }

    if (!silent) setLoading(true);
    setAuthError('');
    try {
      const data = await callGAS('getReactBootstrapData', { userEmail: activeEmail }, 'GET');
      if (data) {
        if (Array.isArray(data.documents)) setDocuments(data.documents);
        if (Array.isArray(data.expenses)) setExpenses(data.expenses);
        if (Array.isArray(data.settlements)) setSettlements(data.settlements);
        if (Array.isArray(data.slips)) setSlips(data.slips);
        if (Array.isArray(data.suppliers)) setSuppliers(data.suppliers);
        if (Array.isArray(data.templates)) setTemplates(data.templates);
        if (Array.isArray(data.pettyCash)) setPettyCash(data.pettyCash);
        if (Array.isArray(data.salesPettyCash)) setSalesPettyCash(data.salesPettyCash);
        if (Array.isArray(data.buyingPettyCash)) setBuyingPettyCash(data.buyingPettyCash);
        if (data.userProfile) setUserProfile(data.userProfile);

        try {
          localStorage.setItem(CACHE_KEY, JSON.stringify({
            userProfile: data.userProfile || userProfile,
            documents: data.documents || [],
            expenses: data.expenses || [],
            settlements: data.settlements || [],
            slips: data.slips || [],
            suppliers: data.suppliers || [],
            templates: data.templates || [],
            pettyCash: data.pettyCash || [],
            salesPettyCash: data.salesPettyCash || [],
            buyingPettyCash: data.buyingPettyCash || [],
            cachedAt: Date.now()
          }));
        } catch (e) {}
      }
      return true;
    } catch (err) {
      console.error('Failed to load GAS data:', err.message);
      if (String(err.message || '').toUpperCase().includes('UNAUTHORIZED')) {
        try {
          localStorage.removeItem(USER_EMAIL_KEY);
          localStorage.removeItem(CACHE_KEY);
        } catch (e) {}
        setUserEmail('');
        setAuthError(err.message);
      } else {
        notify(`โหลดข้อมูลไม่สำเร็จ: ${err.message}`, 'error');
      }
      return false;
    } finally {
      setLoading(false);
    }
  }, [notify]);

  // --- เข้าสู่ระบบด้วยอีเมล ---
  const loginWithEmail = useCallback(async (email) => {
    const cleaned = String(email || '').trim().toLowerCase();
    if (!cleaned) {
      setAuthError('กรุณากรอกอีเมลเพื่อเข้าสู่ระบบ');
      return false;
    }
    try {
      localStorage.setItem(USER_EMAIL_KEY, cleaned);
    } catch (e) {}
    const ok = await refreshAllData(false, cleaned);
    if (ok) {
      setUserEmail(cleaned);
      setAuthError('');
      notify(`เข้าสู่ระบบสำเร็จ: ${cleaned}`);
    }
    return ok;
  }, [refreshAllData, notify]);

  // --- ออกจากระบบ ---
  const logout = useCallback(() => {
    try {
      localStorage.removeItem(USER_EMAIL_KEY);
      localStorage.removeItem(CACHE_KEY);
    } catch (e) {}
    setUserEmail('');
    setAuthError('');
    setDocuments([]);
    setExpenses([]);
    setSettlements([]);
    setSlips([]);
  }, []);

  useEffect(() => {
    if (userEmail) {
      refreshAllData(Boolean(cached), userEmail);
    } else {
      setLoading(false);
    }
  }, []);

  // --- Role Preview Mode (เฉพาะ Admin / Owner เท่านั้น) ---
  const changePreviewRole = (nextMode) => {
    setPreviewRole(nextMode);
    if (nextMode === 'admin') {
      setRole('admin');
      setActiveMenu('company-expenses');
      notify('มุมมอง: Admin (สิทธิ์เต็ม)');
    } else {
      setRole('staff');
      if (nextMode === 'staff-sale') {
        setActiveMenu('my-petty-cash-sale');
        notify('จำลองมุมมอง: พนักงานฝ่ายขาย (Sale)');
      } else if (nextMode === 'staff-buying') {
        setActiveMenu('my-petty-cash-buying');
        notify('จำลองมุมมอง: พนักงานฝ่ายจัดซื้อ (Buying)');
      } else {
        setActiveMenu('my-expenses');
        notify('จำลองมุมมอง: พนักงานทั่วไป (General Staff)');
      }
    }
  };

  const switchRole = () => {
    changePreviewRole(previewRole === 'admin' ? 'staff-general' : 'admin');
  };

  // --- AI Re-extract Document / Slip ---
  const reExtractSlip = async (doc) => {
    if (!doc?.fy || !doc?.row) {
      notify('ไม่พบตำแหน่งแถวเอกสารใน Google Sheets (fy/row)', 'error');
      return null;
    }
    try {
      const res = await reExtractSlipForQuickPay(doc.fy, doc.row, doc.id);
      if (res?.ok) {
        setDocuments(prev => prev.map(d => d.id === doc.id ? {
          ...d,
          docType: res.docType || d.docType,
          supplier: res.payeeName || d.supplier,
          taxId: res.taxId || d.taxId,
          invoiceNo: res.refNo || d.invoiceNo,
          receiptDate: res.paymentDate || d.receiptDate,
          amount: res.amount > 0 ? res.amount : d.amount,
          amountThb: res.amount > 0 ? res.amount : d.amountThb,
          currency: res.currency || d.currency,
          description: res.memo || d.description
        } : d));
        notify(`AI อ่านข้อมูลสำเร็จ: ${res.payeeName || '—'} · ฿${Number(res.amount || 0).toLocaleString()}`);
      }
      return res;
    } catch (err) {
      notify(err.message || 'AI อ่านข้อมูลไม่สำเร็จ', 'error');
      return null;
    }
  };

  // --- 1-Click Quick Expense & Paid จากหน้า Document Detail ---
  const createPaidExpenseFromDoc = async (doc, formData) => {
    const payload = {
      fy: doc.fy,
      row: doc.row,
      docId: doc.id,
      templateId: formData.templateId || '',
      title: formData.title,
      paidDate: formData.paidDate,
      amount: Number(formData.amount),
      currency: formData.currency || 'THB',
      partnerId: formData.partnerId || '',
      partnerName: formData.partnerName || doc.supplier || '',
      accountCode: formData.accountCode || '',
      departmentId: formData.departmentId || '',
      paymentType: formData.paymentType || '',
      whtTHB: Number(formData.whtTHB || 0),
      remarkMemo: formData.remarkMemo || ''
    };

    const res = await createPaidExpenseFromDocument(payload);
    if (res?.ok) {
      const newExpId = res.expenseId || `EXP-${Date.now()}`;
      const netPayable = Number(formData.amount) - Number(formData.whtTHB || 0);

      setDocuments(prev => prev.map(d => d.id === doc.id ? {
        ...d,
        docType: 'PAYMENTSLIP',
        status: 'Confirmed',
        expenseId: newExpId,
        receiptDate: formData.paidDate,
        amount: Number(formData.amount),
        amountThb: Number(formData.amount),
        supplier: formData.partnerName || d.supplier,
        description: formData.title
      } : d));

      setExpenses(prev => [{
        id: newExpId,
        originType: 'COMPANY_DIRECT',
        bucket: 'SENT_PAID',
        docDate: formData.paidDate,
        title: formData.title,
        supplier: formData.partnerName || doc.supplier || 'Supplier',
        department: formData.departmentId || 'General',
        category: formData.accountCode || doc.category || 'Other',
        paymentMethod: formData.paymentType || 'Bank_Transfer',
        grossAmount: Number(formData.amount),
        vatAmount: 0,
        whtAmount: Number(formData.whtTHB || 0),
        netPayable,
        status: 'Paid',
        paymentDate: formData.paidDate,
        primaryDocId: doc.id,
        relatedDocIds: [doc.id],
        bundleBadges: [{ code: 'PAY', source: 'SHEET', url: doc.fileUrl || '', label: doc.id }],
        bundleCount: 1,
        settlementId: null,
        accountingMonth: formData.paidDate.slice(0, 7).replace('-', '/')
      }, ...prev]);

      notify(`บันทึกค่าใช้จ่าย (${newExpId}) และปิดยอด Paid เรียบร้อยแล้ว!`);
      refreshAllData(true);
    }
    return res;
  };

  // --- 1-Click Quick Expense & Paid จากหน้า Payments ---
  const createPaidExpenseFromPendingSlip = async (slip, formData) => {
    const payload = {
      evidenceKey: slip.evidenceKey || slip.id,
      templateId: formData.templateId || '',
      title: formData.title,
      paidDate: formData.paidDate,
      amount: Number(formData.amount),
      currency: formData.currency || 'THB',
      partnerId: formData.partnerId || '',
      partnerName: formData.partnerName || slip.payeeName || '',
      accountCode: formData.accountCode || '',
      departmentId: formData.departmentId || '',
      paymentType: formData.paymentType || '',
      whtTHB: Number(formData.whtTHB || 0),
      remarkMemo: formData.remarkMemo || ''
    };

    const res = await createPaidExpenseFromSlip(payload);
    if (res?.ok) {
      setSlips(prev => prev.map(s => s.id === slip.id ? { ...s, status: 'Confirmed' } : s));
      notify(`สร้างค่าใช้จ่าย (${res.expenseId}) และปิดยอดสลิปเรียบร้อยแล้ว!`);
      refreshAllData(true);
    }
    return res;
  };

  // --- Business Logic: Petty Cash (Admin / Sale / Buying) ---
  const savePettyCashEntry = async (entryData) => {
    const res = await callGAS('savePettyCashEntry', entryData);
    if (res?.ok) {
      notify(entryData.entryType === 'IN'
        ? `บันทึกเติมเงินสดย่อย +฿${Number(entryData.amount || 0).toLocaleString()} เรียบร้อย!`
        : `บันทึกจ่ายเงินสดย่อย -฿${Number(entryData.amount || 0).toLocaleString()} เรียบร้อย!`);
      await refreshAllData(true);
    }
    return res;
  };

  const uploadPettyCashReceipt = async (file, metaData = {}) => {
    if (!file) return null;
    const base64 = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || '').split(',')[1] || '');
      reader.onerror = () => reject(new Error(`อ่านไฟล์ ${file.name} ไม่สำเร็จ`));
      reader.readAsDataURL(file);
    });

    const res = await callGAS('uploadPettyCashReceipt', {
      fileName: file.name,
      mimeType: file.type || 'image/jpeg',
      base64,
      ...metaData
    });

    if (res?.ok) {
      notify(`อัปโหลดบิลและบันทึกข้อมูลเรียบร้อย (${res.fileName})`);
      await refreshAllData(true);
    }
    return res;
  };

  // --- Business Logic: Staff (อัปโหลดไฟล์จริง + บันทึกข้อมูลครบตาม TD_Accounting_Document) ---
  const uploadStaffReceipt = async (fileList) => {
    const files = Array.from(fileList || []);
    if (!files.length) return;

    setUploadingReceipt(true);
    notify(`กำลังอัปโหลด ${files.length} ไฟล์ให้ AI อ่านข้อมูล...`, 'success');

    let successCount = 0;
    try {
      for (const file of files) {
        const base64 = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || '').split(',')[1] || '');
          reader.onerror = () => reject(new Error(`อ่านไฟล์ ${file.name} ไม่สำเร็จ`));
          reader.readAsDataURL(file);
        });

        const res = await callGAS('uploadAndProcessStaffReceipt', {
          fileName: file.name,
          mimeType: file.type || 'image/jpeg',
          base64
        });

        if (res?.ok) successCount++;
      }

      if (successCount > 0) {
        notify(`อัปโหลดและสกัดข้อมูลสำเร็จ ${successCount} ใบเสร็จ!`);
        await refreshAllData(true);
      }
    } catch (err) {
      notify(`อัปโหลดไม่สำเร็จ: ${err.message}`, 'error');
    } finally {
      setUploadingReceipt(false);
    }
  };

  const confirmStaffReceipt = async (editedDoc) => {
    setDocuments(prev => prev.map(d => d.id === editedDoc.id ? { ...editedDoc, status: 'Confirmed' } : d));
    try {
      if (editedDoc.fy && editedDoc.row) {
        await callGAS('confirmDocument', {
          fy: editedDoc.fy,
          row: editedDoc.row,
          formData: {
            DocType: editedDoc.docType || 'RECEIPT',
            DocDate: editedDoc.receiptDate,
            PartnerName: editedDoc.supplier,
            TaxID: editedDoc.taxId || '',
            RefNo: editedDoc.invoiceNo || '',
            PaymentType: editedDoc.paymentType || '',
            ExpenseCategory: editedDoc.category || '',
            Currency: editedDoc.currency || 'THB',
            Amount: Number(editedDoc.amountThb || editedDoc.amount || 0),
            VAT: Number(editedDoc.vat || 0),
            WHT: Number(editedDoc.wht || 0),
            ItemSummary: editedDoc.description || '',
            Reason: editedDoc.reason || ''
          },
          itemsData: []
        });
      }
      notify(`ยืนยันใบเสร็จ ${editedDoc.supplier} เรียบร้อย`);
      refreshAllData(true);
    } catch (err) {
      notify(`ยืนยันบนหน้าจอแล้ว (${err.message})`, 'warning');
    }
  };

  const submitSettlement = async (receiptIds, customTitle = '') => {
    const selected = documents.filter(d => receiptIds.includes(d.id));
    if (!selected.length) return;
    const total = selected.reduce((s, d) => s + Number(d.amountThb || 0), 0);
    const todayStr = new Date().toISOString().slice(0, 10);
    const tempSetId = `SET-${todayStr.replace(/-/g, '')}-${String(settlements.length + 1).padStart(3, '0')}`;

    setSettlements(prev => [{
      id: tempSetId,
      title: customTitle.trim() || tempSetId,
      staff: 'Trainee Fit',
      expensePeriod: customTitle.trim() || todayStr.slice(0, 7),
      submittedOn: todayStr,
      receiptIds,
      totalAmount: total,
      status: 'Submitted',
      returnReason: '',
      expenseId: null,
      history: [{ date: todayStr, text: 'Submitted by Trainee Fit' }]
    }, ...prev]);

    setDocuments(prev => prev.map(d => receiptIds.includes(d.id) ? { ...d, status: 'Submitted', settlementId: tempSetId } : d));
    setActiveMenu('my-settlements');

    try {
      const res = await callGAS('createExpenseSettlement', {
        receiptIds,
        title: customTitle.trim()
      });
      const realId = res?.settlementId || tempSetId;
      notify(`บันทึกใบเบิก ${realId} ลงฐานข้อมูล (ยอดรวม ฿${total.toFixed(2)}) เรียบร้อย!`);
      await refreshAllData(true);
    } catch (err) {
      notify(`สร้างใบเบิกบนหน้าจอแล้ว แต่บันทึกชีตไม่สำเร็จ: ${err.message}`, 'error');
    }
  };

  // --- Business Logic: Admin ---
  const approveSettlement = async (settlement) => {
    const todayStr = new Date().toISOString().slice(0, 10);
    const expId = `EXP-${todayStr.replace(/-/g, '')}-${String(expenses.length + 1).padStart(3, '0')}`;
    setExpenses(prev => [{
      id: expId, originType: 'STAFF_REIMBURSEMENT', bucket: 'SENT_PAID', docDate: todayStr,
      title: `Expense Settlement ${settlement.submittedOn} - ${settlement.staff}`,
      supplier: `${settlement.staff} (Staff Reimbursement)`, department: 'Operations',
      category: 'Staff Reimbursement', paymentMethod: 'Bank_Transfer',
      grossAmount: settlement.totalAmount, vatAmount: 0, whtAmount: 0,
      netPayable: settlement.totalAmount, status: 'Waiting Payment',
      paymentDate: null, primaryDocId: settlement.receiptIds[0] || null,
      relatedDocIds: [...settlement.receiptIds],
      bundleBadges: [{ code: `REC (${(settlement.receiptIds || []).length})`, source: 'STAFF', url: '', label: settlement.id }],
      bundleCount: (settlement.receiptIds || []).length || 1,
      settlementId: settlement.id, accountingMonth: todayStr.slice(0, 7).replace('-', '/')
    }, ...prev]);

    setSettlements(prev => prev.map(s => s.id === settlement.id ? {
      ...s, status: 'Approved (Waiting Payment)', expenseId: expId
    } : s));
    setDocuments(prev => prev.map(d => settlement.receiptIds.includes(d.id) ? { ...d, status: 'Approved', expenseId: expId } : d));

    try {
      await callGAS('approveExpenseSettlement', { settlementId: settlement.id, itemDecisions: {} });
      notify(`อนุมัติใบเบิก ${settlement.id} และส่งไปหน้าชำระเงินเรียบร้อย`);
      refreshAllData(true);
    } catch (err) {
      notify(`อนุมัติบนหน้าจอแล้ว (GAS: ${err.message})`, 'warning');
    }
  };

  const returnSettlement = async (settlement, reason) => {
    if (!reason.trim()) return notify('กรุณาระบุเหตุผลในการส่งคืน', 'error');
    setSettlements(prev => prev.map(s => s.id === settlement.id ? { ...s, status: 'Returned', returnReason: reason } : s));
    setDocuments(prev => prev.map(d => settlement.receiptIds.includes(d.id) ? { ...d, status: 'Confirmed', settlementId: null } : d));

    try {
      await callGAS('rejectExpenseSettlement', { settlementId: settlement.id, reason });
      notify(`ส่งคืนใบเบิก ${settlement.id} เรียบร้อย`, 'warning');
      refreshAllData(true);
    } catch (err) {
      notify(`ส่งคืนบนหน้าจอแล้ว (GAS: ${err.message})`, 'warning');
    }
  };

  const saveCompanyExpense = async (formData, sourceDoc = null) => {
    const tempExpId = `EXP-${formData.docDate.replace(/-/g, '')}-${String(expenses.length + 1).padStart(3, '0')}`;
    const netPayable = Number(formData.grossAmount) - Number(formData.whtAmount || 0);
    const isSlip = sourceDoc?.docType === 'SLIP' || sourceDoc?.docType === 'PAYMENTSLIP';
    const status = sourceDoc ? (isSlip ? 'Paid' : 'Waiting Payment') : 'Pending';

    setExpenses(prev => [{
      id: tempExpId, originType: 'COMPANY_DIRECT', docDate: formData.docDate,
      title: formData.title, supplier: formData.supplier,
      department: formData.department || 'General', category: formData.category || 'Other',
      paymentMethod: formData.paymentMethod || 'Bank_Transfer',
      grossAmount: Number(formData.grossAmount), vatAmount: Number(formData.vatAmount || 0),
      whtAmount: Number(formData.whtAmount || 0), netPayable, status,
      paymentDate: isSlip ? formData.docDate : null,
      primaryDocId: sourceDoc?.id || null,
      relatedDocIds: sourceDoc ? [sourceDoc.id, ...(sourceDoc.linkedDocIds || [])] : [],
      bundleBadges: sourceDoc ? [{ code: String(sourceDoc.docType || 'DOC').toUpperCase(), source: 'AI', url: sourceDoc.fileUrl || '', label: sourceDoc.id }] : [],
      bundleCount: sourceDoc ? 1 : 0,
      settlementId: null, accountingMonth: formData.docDate.slice(0, 7).replace('-', '/')
    }, ...prev]);

    setActiveMenu('company-expenses');

    try {
      const created = await callGAS('createCompanyExpense', {
        docDate: formData.docDate,
        title: formData.title,
        supplier: formData.supplier,
        department: formData.department || 'General',
        category: formData.category || 'Other',
        paymentMethod: formData.paymentMethod || 'Bank_Transfer',
        grossAmount: Number(formData.grossAmount),
        vatAmount: Number(formData.vatAmount || 0),
        whtAmount: Number(formData.whtAmount || 0),
        status
      });
      const realExpId = created?.expenseId || tempExpId;

      if (sourceDoc && sourceDoc.fy && sourceDoc.row) {
        setDocuments(prev => prev.map(d => d.id === sourceDoc.id ? { ...d, status: 'Confirmed', expenseId: realExpId } : d));
        await callGAS('fitLinkDocumentToCompanyExpense', {
          fy: sourceDoc.fy,
          row: sourceDoc.row,
          docId: sourceDoc.id,
          expenseId: realExpId
        });
      }

      notify(sourceDoc ? `บันทึกค่าใช้จ่าย ${realExpId} และเชื่อมเอกสารลงชีตเรียบร้อย` : `บันทึกค่าใช้จ่าย ${realExpId} ลง TD_Expense เรียบร้อย!`);
      await refreshAllData(true);
    } catch (err) {
      notify(`บันทึกบนหน้าจอแล้ว แต่เขียนลงชีตไม่สำเร็จ: ${err.message}`, 'error');
    }
  };

  // --- จับคู่เอกสารเข้ากับค่าใช้จ่ายบริษัท ---
  const linkDocToExpense = async (doc, targetExpense) => {
    const docTypeUpper = String(doc.docType || 'DOC').toUpperCase();
    const isSlip = docTypeUpper === 'SLIP' || docTypeUpper === 'PAYMENTSLIP';

    setDocuments(prev => prev.map(d =>
      d.id === doc.id ? { ...d, status: 'Confirmed', expenseId: targetExpense.id } : d
    ));

    setExpenses(prev => prev.map(e => {
      if (e.id !== targetExpense.id) return e;
      const nextRelIds = Array.from(new Set([...(e.relatedDocIds || []), doc.id]));
      const existingBadges = Array.isArray(e.bundleBadges) ? e.bundleBadges : [];
      const alreadyHasBadge = existingBadges.some(b => b.label === doc.id || (doc.fileUrl && b.url === doc.fileUrl));
      const nextBadges = alreadyHasBadge
        ? existingBadges
        : [...existingBadges, { code: docTypeUpper, source: 'AI', url: doc.fileUrl || '', label: doc.id }];
      const nextStatus = isSlip ? 'Paid' : (e.status === 'Pending' ? 'Confirmed' : e.status);
      const nextBucket = (isSlip || nextStatus === 'Paid' || nextStatus === 'Waiting Payment') ? 'SENT_PAID' : 'CONFIRMED';

      return {
        ...e,
        primaryDocId: e.primaryDocId || doc.id,
        relatedDocIds: nextRelIds,
        bundleBadges: nextBadges,
        bundleCount: nextBadges.length,
        status: nextStatus,
        bucket: nextBucket,
        paymentDate: isSlip ? (doc.receiptDate || e.paymentDate) : e.paymentDate
      };
    }));

    try {
      if (doc.fy && doc.row) {
        await callGAS('fitLinkDocumentToCompanyExpense', {
          fy: doc.fy,
          row: doc.row,
          docId: doc.id,
          expenseId: targetExpense.id
        });
      }
      notify(`จับคู่เอกสาร ${doc.id} เข้ากับ ${targetExpense.shortId || targetExpense.id} เรียบร้อยแล้ว!`);
      refreshAllData(true);
    } catch (err) {
      notify(`เชื่อมบนหน้าจอแล้ว แต่บันทึกชีตไม่สำเร็จ: ${err.message}`, 'error');
    }
  };

  return (
    <AccountingContext.Provider value={{
      userEmail, authError, loginWithEmail, logout,
      lang, setLang, role, setRole, previewRole, changePreviewRole, switchRole, activeMenu, setActiveMenu, toast, notify, t, loading, uploadingReceipt,
      userProfile, documents, setDocuments, settlements, expenses, setExpenses, slips, setSlips, suppliers, templates,
      pettyCash, setPettyCash, salesPettyCash, buyingPettyCash,
      refreshAllData, reExtractSlip, createPaidExpenseFromDoc, createPaidExpenseFromPendingSlip,
      uploadStaffReceipt, confirmStaffReceipt, submitSettlement,
      approveSettlement, returnSettlement, saveCompanyExpense, linkDocToExpense, savePettyCashEntry, uploadPettyCashReceipt
    }}>
      {children}
    </AccountingContext.Provider>
  );
}

export const useAccounting = () => useContext(AccountingContext);