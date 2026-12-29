import React, { useState, useMemo, useEffect } from 'react';
import {
  Search, ArrowRight, Link2, PlusCircle, Wallet, ArrowDownCircle, ArrowUpCircle,
  Inbox, Zap, RefreshCw, Send, CheckCircle2, Sparkles,
  FileCheck2, Upload, CreditCard, ExternalLink, ChevronDown
} from 'lucide-react';
import { useAccounting } from '../../context/AccountingContext';
import { callGAS } from '../../services/gasApi';
import { DataTable, StatusBadge, KpiCard, Modal, DateInputYMD, formatDateYMD } from '../common/SharedUI';
import { QuickPaidExpenseModal } from '../common/QuickPaidExpenseModal';

const BADGE_COLORS = {
  INV: 'bg-blue-50 text-blue-700 border-blue-200',
  TAX: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  TAXINV: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  REC: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  PAY: 'bg-amber-50 text-amber-700 border-amber-200',
  PO: 'bg-purple-50 text-purple-700 border-purple-200',
  CN: 'bg-rose-50 text-rose-700 border-rose-200',
  PETTYCASH: 'bg-teal-50 text-teal-700 border-teal-200'
};

const getPcTypeBadgeClass = (typeDetail, inAmount = 0) => {
  const txt = String(typeDetail || '').toLowerCase();
  if (inAmount > 0 || txt.includes('get money')) {
    return 'bg-emerald-100 text-emerald-900 border-emerald-300'; // เขียวอ่อน
  }
  if (txt.includes('flash') || txt.includes('dhl') || txt.includes('thai post') || txt.includes('delivery')) {
    return 'bg-amber-100 text-amber-900 border-amber-300'; // เหลืองอ่อน (ค่าขนส่ง)
  }
  if (txt.includes('rider')) {
    return 'bg-sky-100 text-sky-900 border-sky-300'; // ฟ้าอ่อน
  }
  if (txt.includes('transport') || txt.includes('เดินทาง')) {
    return 'bg-indigo-100 text-indigo-900 border-indigo-300'; // ม่วงน้ำเงิน
  }
  if (txt.includes('office') || txt.includes('อุปกรณ์')) {
    return 'bg-purple-100 text-purple-900 border-purple-300'; // ม่วงอ่อน
  }
  if (txt.includes('maid') || txt.includes('clean') || txt.includes('แม่บ้าน')) {
    return 'bg-teal-100 text-teal-900 border-teal-300'; // เขียวอมฟ้า
  }
  if (txt.includes('give to') || txt.includes('selling') || txt.includes('advance')) {
    return 'bg-orange-100 text-orange-900 border-orange-300'; // ส้มอ่อน
  }
  return 'bg-slate-100 text-slate-800 border-slate-200';
};

function DrivePreviewBox({ url, label, date, memo, typeDetail, amount }) {
  const [loading, setLoading] = useState(false);
  const [previewData, setPreviewData] = useState(null);
  const [errMsg, setErrMsg] = useState('');

  useEffect(() => {
    const raw = String(url || '').trim();
    if (!raw || !/^https?:\/\//i.test(raw)) {
      setPreviewData(null);
      setErrMsg(raw ? `ค่าที่เก็บในชีตปัจจุบัน: "${raw}" (ไม่ใช่ URL รูปภาพ)` : 'รายการนี้ยังไม่ได้แนบไฟล์ใน Google Drive');
      return;
    }

    let cancelled = false;
    setLoading(true);
    setErrMsg('');
    setPreviewData(null);

    callGAS('getDriveFilePreview', {
      fileUrl: raw,
      date: date || '',
      memo: memo || '',
      typeDetail: typeDetail || '',
      amount: amount || ''
    })
      .then((res) => {
        if (cancelled) return;
        if (res?.dataUrl) {
          setPreviewData(res);
        } else {
          setErrMsg('ไม่สามารถโหลดไฟล์ได้');
        }
      })
      .catch((err) => {
        if (cancelled) return;
        setErrMsg(err?.message || 'โหลดไฟล์ไม่สำเร็จ');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => { cancelled = true; };
  }, [url, date, memo, typeDetail, amount]);

  if (loading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-slate-400 p-6 gap-2">
        <RefreshCw className="w-7 h-7 animate-spin text-emerald-600" />
        <span className="text-xs font-semibold text-slate-500">กำลังดึงรูปภาพบิลจาก Google Drive...</span>
      </div>
    );
  }

  if (previewData?.dataUrl) {
    if (previewData.isPdf) {
      return (
        <iframe
          src={previewData.dataUrl}
          title={label || previewData.fileName || 'PDF Preview'}
          className="w-full flex-1 min-h-[420px] border-0 bg-white"
        />
      );
    }
    return (
      <div className="flex-1 overflow-auto bg-white flex items-center justify-center p-2">
        <img
          src={previewData.dataUrl}
          alt={label || previewData.fileName || 'Receipt Preview'}
          className="max-w-full max-h-[520px] object-contain rounded"
        />
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col items-center justify-center text-slate-400 p-6 gap-2 text-center">
      <Wallet className="w-10 h-10 opacity-30" />
      <div className="font-bold text-slate-500">ไม่พบลิงก์รูปภาพบิล</div>
      {errMsg && <div className="text-[11px] text-slate-400">{errMsg}</div>}
    </div>
  );
}

const UI_TXT = {
  TH: {
    syncBtn: 'ซิงก์ข้อมูล',
    syncing: 'กำลังซิงก์...',
    pendingDocsNav: 'เอกสารรอตรวจ',
    pendingClaimsNav: 'ใบเบิกพนักงานรออนุมัติ',
    waitingPayNav: 'รอชำระ & จับคู่สลิป',
    step1Title: 'เอกสารที่ยืนยันแล้ว (Confirmed)',
    step1Sub: 'PO, Quotation, Invoice, Slip, Receipt',
    step2Title: 'จับคู่รวบชุดเอกสารอัตโนมัติ',
    step2Sub: 'เทียบคู่ค้า ยอดเงิน วันที่ และเลขอ้างอิง',
    step3Title: 'รวบชุดเอกสารเป็นรายการจ่ายเดียว',
    step3Sub: 'พร้อมตรวจสอบและส่งชำระเงิน',
    tabPending: '⏳ รอตรวจสอบ (Pending)',
    tabConfirmed: '✅ ยืนยันแล้ว (Confirmed)',
    filterAll: 'ทุกประเภท',
    filterCompany: 'บิลบริษัท',
    filterStaff: 'ใบเสร็จพนักงาน',
    filterPetty: 'เงินสดย่อย',
    searchDocPlaceholder: '🔍 ค้นหารหัส, คู่ค้า, ชื่อไฟล์...',
    colType: 'ประเภท',
    colIdDate: 'รหัส & วันที่',
    colPartnerApplicant: 'คู่ค้า / ผู้เบิก',
    colAmount: 'จำนวนเงิน',
    colLinkStatus: 'สถานะเชื่อมโยง',
    colActions: 'จัดการ',
    linkedExpense: '✓ ลงค่าใช้จ่ายบริษัทแล้ว',
    linkedClaim: '✓ ส่งเบิกพนักงานแล้ว',
    closePaidBtn: 'ปิดยอด Paid',
    checkConfirmBtn: 'ตรวจ & ยืนยัน',
    viewDocBtn: 'ดูเอกสาร',
    inspectTitle: '📄 ตรวจสอบเอกสาร',
    openNewTab: 'เปิดแท็บใหม่ ↗',
    noPreview: 'ไม่มีตัวอย่างไฟล์',
    reExtractBtn: 'ให้ AI อ่านข้อมูลใหม่',
    reExtracting: 'AI กำลังอ่าน...',
    docTypeLabel: 'ประเภทเอกสาร',
    docDateLabel: 'วันที่เอกสาร *',
    partnerLabel: 'คู่ค้า / ผู้รับเงิน (Partner Name)',
    refNoLabel: 'เลขที่อ้างอิง (Ref No.)',
    totalAmountLabel: 'จำนวนเงินรวม',
    summaryLabel: 'รายละเอียดรายการ (Item Summary)',
    fxBoxTitle: '💱 แปลงสกุลเงินต่างประเทศเป็นเงินบาท (THB)',
    fxOrigLabel: 'ยอดตามบิลเดิม',
    fxRateLabel: 'อัตราแลกเปลี่ยน (Rate)',
    fxThbLabel: 'ยอดเงินบาทสุทธิ (THB) *',
    fxApplyNote: 'ระบบจะบันทึกยอดเงินบาทสุทธิ (THB) ลงบัญชีและใบเบิกจ่ายให้อัตโนมัติ',
    itemsSecTitle: '📦 รายการสินค้า / บริการย่อย',
    itemsAddBtn: '+ เพิ่มรายการ',
    itemsSumToHeaderBtn: 'รวมยอดเข้าหัวบิล',
    itemsColName: 'ชื่อสินค้า / บริการ',
    itemsColCat: 'หมวดหมู่',
    itemsColQty: 'จำนวน',
    itemsColPrice: 'ราคา/หน่วย',
    itemsColAmt: 'รวมเงิน',
    itemsEmptyHint: 'ยังไม่มีรายการสินค้าย่อย — กด "ให้ AI อ่านข้อมูลใหม่" หรือ "+ เพิ่มรายการ" เพื่อบันทึกรายการย่อย',
    ceCardAll: 'รายการทั้งหมด',
    ceCardInc: 'เอกสารไม่ครบ / รอตรวจ',
    ceCardReady: 'รอโอนชำระ (บิลบริษัท)',
    ceCardPaid: 'จ่ายแล้ว (Paid)',
    cancelBtn: 'ยกเลิก',
    createPaidBtn: 'สร้างค่าใช้จ่าย & ปิดยอด Paid',
    confirmDocBtn: 'ยืนยันเอกสาร (Confirm)',
    saveChangesBtn: 'บันทึกการแก้ไข',
    saving: 'กำลังบันทึก...',
    ceHeader: 'ค่าใช้จ่ายบริษัท (Company Expenses)',
    ceSub: 'รายการค่าใช้จ่ายที่ AI จับคู่ชุดเอกสารจาก List Document (Confirmed) ให้อัตโนมัติ',
    unmatchedBtn: 'เอกสารรอจับคู่จาก List Document',
    backToListBtn: 'กลับหน้ารายการ',
    stdTplBtn: 'ค่าใช้จ่ายมาตรฐาน',
    createCeBtn: '+ สร้างค่าใช้จ่ายบริษัท',
    kpiAllTitle: '📑 รายการค่าใช้จ่ายทั้งหมด',
    kpiAllFoot: 'รายการค่าใช้จ่ายที่รวบชุดเอกสารแล้ว',
    kpiReadyTitle: '⚡ พร้อมส่งชำระเงิน / AI จับคู่ครบ',
    kpiReadyTag: 'อยู่บนสุด',
    kpiReadyFoot: 'เอกสารครบชุด พร้อมส่งเข้าคิวชำระเงิน',
    kpiIncTitle: '⚠️ ชุดเอกสารไม่ครบ / รอตรวจสอบ',
    kpiIncTag: 'ต้องเช็ก',
    kpiIncFoot: 'ยังไม่พบเอกสารแนบหรือรอจับคู่จาก List Document',
    kpiPaidTitle: '✅ ส่งชำระเงิน / จ่ายแล้ว',
    kpiPaidFoot: 'รายการที่เข้าคิวรอจ่ายและชำระเงินเสร็จสิ้น',
    pillAll: 'ทั้งหมด',
    pillCompany: 'ค่าใช้จ่ายบริษัท',
    pillStaff: 'เบิกคืนพนักงาน',
    pillSalesPc: 'เงินสดย่อยฝ่ายขาย',
    pillBuyingPc: 'เงินสดย่อยฝ่ายจัดซื้อ',
    pillAdminPc: 'เงินสดย่อยแอดมิน',
    searchExpPlaceholder: '🔍 ค้นหา Exp ID, คู่ค้า, เลขที่ PO/INV...',
    allMonths: 'ทุกเดือน',
    groupByStatus: 'จัดกลุ่มตามสถานะ',
    listExpHeader: 'รายการค่าใช้จ่ายบริษัท (List Expense',
    listExpTip: '💡 คลิกที่ป้ายเอกสารเพื่อเปิดดูไฟล์ หรือคลิกที่แถวเพื่อดูรายละเอียด',
    colPayee: 'ผู้รับเงิน / คู่ค้า',
    colBundle: 'ชุดเอกสารที่ AI จับคู่ให้ (BUNDLE)',
    colCategory: 'หมวดหมู่',
    colStatus: 'สถานะ',
    aiMatchedNote: '✨ AI จับคู่ชุดเอกสาร',
    noBundleNote: 'ยังไม่มีเอกสารแนบ',
    waitDocNote: '⚠ รอเอกสารจาก List Document',
    statusWaitDoc: 'รอตรวจสอบเอกสาร',
    sendPayBtn: 'ส่งชำระเงิน',
    checkBtn: 'ตรวจสอบ',
    detailBtn: 'ดูรายละเอียด',
    unmatchedSlipsTab: 'สลิปรอจับคู่',
    emptySlips: 'ไม่มีสลิปที่รอจับคู่ในขณะนี้',
    unitItems: 'รายการ',
    unitSheets: 'ใบ',
    paySec1Title: '1. รายการที่ต้องชำระ (PAYABLE DETAILS)',
    paySec2Title: '2. หลักฐานการโอนเงิน (SLIP & VERIFICATION)',
    payModeDrive: 'เลือกสลิปจาก AI Drive',
    payModeUpload: 'อัปโหลดสลิปใหม่',
    payModeDirect: 'บันทึกจ่ายตรง',
    paySelectSlipLabel: 'เลือกสลิปโอนเงินที่ AI อ่านข้อมูลเข้ามาแล้ว:',
    payNoSlipInDrive: 'ไม่พบสลิป (PAYMENTSLIP) ที่รอจับคู่ใน AI Drive',
    payUploadPrompt: 'คลิกเพื่อเลือกไฟล์สลิปโอนเงิน (JPG, PNG, PDF)',
    payDirectTitle: 'บันทึกการชำระเงินโดยตรง (ไม่แนบไฟล์สลิป)',
    payDirectSub: 'ระบบจะบันทึกวันที่โอนและเปลี่ยนสถานะเป็น Paid ทันที',
    payDateLabel: 'วันที่โอนเงินจริง *',
    payMethodLabel: 'ช่องทางการชำระเงิน',
    payActualAmtLabel: 'ยอดโอนจริง (THB) *',
    payConfirmBtn: '✓ ยืนยันการชำระเงิน & บันทึกหลักฐาน (Mark as Paid)',
    payProcessing: 'กำลังบันทึกการชำระเงิน...',
    payExactBadge: '✅ ยอดเงินตรงกัน 100%',
    payDiffBadge: '⚠️ ยอดเงินไม่ตรงกับรายการจ่าย',
    saveAsTplLabel: '📌 บันทึกรายการนี้เป็นค่าใช้จ่ายมาตรฐานใหม่ (RD_Expense_Template)',
    tplSavedToast: '📌 บันทึก "{title}" ลง RD_Expense_Template เรียบร้อย',
    tplConditionToast: '📌 เงื่อนไขเทมเพลต: {remark}',
    pcTitle: 'เงินสดย่อย (Petty Cash)',
    pcSub: 'จดรับ-จ่ายเงินสดย่อยและเช็กยอดเงินคงเหลือในมือได้ทันที',
    pcBtnIn: '+ เติมเงินสดย่อย (In)',
    pcBtnOut: '+ จดจ่ายเงินสดย่อย (Out)',
    pcBalTitle: '💰 เงินสดย่อยคงเหลือในมือตอนนี้',
    pcBalTag: 'คงเหลือล่าสุด',
    pcBalSub: 'ยอดเงินจริงที่เหลืออยู่ (จากแถวล่าสุดในชีต)',
    pcOutTitle: '📤 จ่ายออกไป',
    pcOutTag: 'Out',
    pcOutSub: 'รวมจ่าย {count} รายการ',
    pcQuickLabel: '⚡ บันทึกด่วน:',
    pcQuickMaid: '🧹 ค่าแม่บ้าน',
    pcQuickOffice: '🛒 อุปกรณ์ออฟฟิศ',
    pcQuickTravel: '🚕 ค่าเดินทาง',
    pcQuickDhl: '📦 ค่าส่ง DHL',
    pcQuickSales: '💸 ให้ฝ่ายขาย',
    pcQuickOther: '📝 อื่นๆ',
    pcInboxTitle: '📥 บิลจากโฟลเดอร์ _INBOX_Petty_Cash ที่รอลงสมุด',
    pcRecordBtn: 'ลงสมุด →',
    pcAllPeriods: 'ดูทั้งหมด',
    pcSearchPlaceholder: '🔍 ค้นหาประเภท, หมายเหตุ, วันที่...',
    pcLedgerTitle: 'รายการเคลื่อนไหว',
    pcSortTip: 'เรียงจากรายการล่าสุดลงไป',
    pcColDate: 'วันที่',
    pcColDetail: 'รายการ & หมายเหตุ',
    pcColOut: 'จ่ายออก (Out)',
    pcColIn: 'รับเข้า (In)',
    pcColBal: 'คงเหลือ (Total)',
    pcColFile: 'ไฟล์',
    pcViewBill: 'ดูบิล',
    pcEmptyText: 'ไม่พบรายการเงินสดย่อยในช่วงนี้',
    pcModalInTitle: '📥 เติมเงินสดย่อยเข้ากอง (In)',
    pcModalOutTitle: '📤 จดจ่ายเงินสดย่อย (Out)',
    pcToggleOut: '📤 จ่ายเงินออก (Out)',
    pcToggleIn: '📥 เติมเงินเข้า (In)',
    pcFieldDate: 'วันที่ *',
    pcFieldAmt: 'จำนวนเงิน (บาท) *',
    pcFieldType: 'ประเภทรายการ (Type Detail) *',
    pcFieldMemo: 'รายละเอียด / หมายเหตุ (Memo)',
    pcMemoPlaceholder: 'เช่น ซื้อกระดาษ A4, ค่าแม่บ้าน, ค่าส่งเอกสาร...',
    pcFieldLink: 'ลิงก์ใบเสร็จ (ถ้ามี)',
    pcPreviewBalLabel: 'ยอดคงเหลือหลังบันทึก (Total):',
    pcSubmitBtn: '✓ บันทึกลงชีตทันที'
  },
  EN: {
    syncBtn: 'Sync Data',
    syncing: 'Syncing...',
    pendingDocsNav: 'Pending Docs',
    pendingClaimsNav: 'Pending Claims',
    waitingPayNav: 'Waiting Payment & Slips',
    step1Title: 'Confirmed Documents',
    step1Sub: 'PO, Quotation, Invoice, Slip, Receipt',
    step2Title: 'Auto Bundle Matching',
    step2Sub: 'Matches supplier, amount, date & reference',
    step3Title: 'Grouped Single Payable',
    step3Sub: 'Ready for review and payment queue',
    tabPending: '⏳ Pending Review',
    tabConfirmed: '✅ Confirmed',
    filterAll: 'All Tracks',
    filterCompany: 'Company Bills',
    filterStaff: 'Staff Receipts',
    filterPetty: 'Petty Cash',
    searchDocPlaceholder: '🔍 Search ID, supplier, filename...',
    colType: 'Type',
    colIdDate: 'ID & Date',
    colPartnerApplicant: 'Supplier / Applicant',
    colAmount: 'Amount',
    colLinkStatus: 'Link Status',
    colActions: 'Actions',
    linkedExpense: '✓ Linked to Company Exp',
    linkedClaim: '✓ Linked to Staff Claim',
    closePaidBtn: 'Quick Paid',
    checkConfirmBtn: 'Check & Confirm',
    viewDocBtn: 'View Doc',
    inspectTitle: '📄 Document Inspection',
    openNewTab: 'Open New Tab ↗',
    noPreview: 'No file preview available',
    reExtractBtn: 'AI Re-Extract',
    reExtracting: 'AI Reading...',
    docTypeLabel: 'Document Type',
    docDateLabel: 'Document Date *',
    partnerLabel: 'Supplier / Payee (Partner Name)',
    refNoLabel: 'Reference No.',
    totalAmountLabel: 'Total Amount',
    summaryLabel: 'Item Summary',
    fxBoxTitle: '💱 Foreign Currency to THB Conversion',
    fxOrigLabel: 'Original Bill Amount',
    fxRateLabel: 'Exchange Rate',
    fxThbLabel: 'Net THB Amount *',
    fxApplyNote: 'Confirmed THB amount will be used for claims & company expenses',
    itemsSecTitle: '📦 Line Items',
    itemsAddBtn: '+ Add Item',
    itemsSumToHeaderBtn: 'Sum to Total',
    itemsColName: 'Item / Service Name',
    itemsColCat: 'Category',
    itemsColQty: 'Qty',
    itemsColPrice: 'Unit Price',
    itemsColAmt: 'Amount',
    itemsEmptyHint: 'No line items yet — click "AI Re-Extract" or "+ Add Item" to add line items',
    ceCardAll: 'All Expenses',
    ceCardInc: 'Incomplete / Review',
    ceCardReady: 'Ready to Pay (Bills)',
    ceCardPaid: 'Paid',
    cancelBtn: 'Cancel',
    createPaidBtn: 'Create Expense & Mark Paid',
    confirmDocBtn: 'Confirm Document',
    saveChangesBtn: 'Save Changes',
    saving: 'Saving...',
    ceHeader: 'Company Expenses',
    ceSub: 'Expenses automatically bundled with Confirmed documents from List Document by AI',
    unmatchedBtn: 'Unmatched Docs from List Document',
    backToListBtn: 'Back to Expenses',
    stdTplBtn: 'Standard Templates',
    createCeBtn: '+ Create Company Expense',
    kpiAllTitle: '📑 All Expenses',
    kpiAllFoot: 'Total bundled expense records',
    kpiReadyTitle: '⚡ Ready to Pay / AI Matched',
    kpiReadyTag: 'Top Priority',
    kpiReadyFoot: 'Complete bundle, ready for payment queue',
    kpiIncTitle: '⚠️ Incomplete Bundle / Check',
    kpiIncTag: 'Action Needed',
    kpiIncFoot: 'Missing attachment or awaiting document match',
    kpiPaidTitle: '✅ Sent to Payment / Paid',
    kpiPaidFoot: 'Queued for payment or completed',
    pillAll: 'All',
    pillCompany: 'Company Direct',
    pillStaff: 'Staff Reimbursement',
    pillSalesPc: 'Petty Cash Sale',
    pillBuyingPc: 'Buying',
    pillAdminPc: 'Admin',
    searchExpPlaceholder: '🔍 Search Exp ID, supplier, PO/INV...',
    allMonths: 'All Months',
    groupByStatus: 'Group by Status',
    listExpHeader: 'Company Expense List (List Expense',
    listExpTip: '💡 Click a document badge to open file, or click a row for details',
    colPayee: 'Payee / Supplier',
    colBundle: 'AI Matched Bundle (BUNDLE)',
    colCategory: 'Category',
    colStatus: 'Status',
    aiMatchedNote: '✨ AI Matched Bundle',
    noBundleNote: 'No docs attached',
    waitDocNote: '⚠ Awaiting doc from List Document',
    statusWaitDoc: 'Pending Docs',
    sendPayBtn: 'Send to Pay',
    checkBtn: 'Review',
    detailBtn: 'Details',
    unmatchedSlipsTab: 'Unmatched Slips',
    emptySlips: 'No unmatched transfer slips',
    unitItems: 'items',
    unitSheets: 'docs',
    paySec1Title: '1. PAYABLE DETAILS',
    paySec2Title: '2. SLIP & VERIFICATION',
    payModeDrive: 'Select from AI Drive',
    payModeUpload: 'Upload New Slip',
    payModeDirect: 'Direct Mark Paid',
    paySelectSlipLabel: 'Select an unmatched transfer slip from AI Drive:',
    payNoSlipInDrive: 'No unmatched PAYMENTSLIP found in AI Drive',
    payUploadPrompt: 'Click to upload transfer slip (JPG, PNG, PDF)',
    payDirectTitle: 'Record Payment Directly (No Slip File)',
    payDirectSub: 'Records transfer date and marks status as Paid immediately',
    payDateLabel: 'Actual Transfer Date *',
    payMethodLabel: 'Payment Method',
    payActualAmtLabel: 'Actual Paid Amount (THB) *',
    payConfirmBtn: '✓ Confirm Payment & Save Evidence (Mark as Paid)',
    payProcessing: 'Processing payment...',
    payExactBadge: '✅ 100% Amount Match',
    payDiffBadge: '⚠️ Amount differs from payable',
    saveAsTplLabel: '📌 Save as a new Standard Expense Template (RD_Expense_Template)',
    tplSavedToast: '📌 Saved "{title}" to RD_Expense_Template',
    tplConditionToast: '📌 Template Note: {remark}',
    pcTitle: 'Petty Cash',
    pcSub: 'Record petty cash inflows/outflows and track real-time cash on hand',
    pcBtnIn: '+ Top Up Cash (In)',
    pcBtnOut: '+ Record Expense (Out)',
    pcBalTitle: '💰 Current Cash on Hand',
    pcBalTag: 'Latest Balance',
    pcBalSub: 'Actual cash remaining (from latest sheet entry)',
    pcOutTitle: '📤 Total Outflow',
    pcOutTag: 'Out',
    pcOutSub: '{count} expense entries',
    pcQuickLabel: '⚡ Quick Entry:',
    pcQuickMaid: '🧹 Cleaning / Maid',
    pcQuickOffice: '🛒 Office Supplies',
    pcQuickTravel: '🚕 Transportation',
    pcQuickDhl: '📦 DHL / Delivery',
    pcQuickSales: '💸 Advance to Sales',
    pcQuickOther: '📝 Other',
    pcInboxTitle: '📥 Pending Receipts in _INBOX_Petty_Cash',
    pcRecordBtn: 'Record →',
    pcAllPeriods: 'All Periods',
    pcSearchPlaceholder: '🔍 Search category, memo, date...',
    pcLedgerTitle: 'Cash Ledger',
    pcSortTip: 'Sorted newest first',
    pcColDate: 'Date',
    pcColDetail: 'Category & Memo',
    pcColOut: 'Outflow (Out)',
    pcColIn: 'Inflow (In)',
    pcColBal: 'Balance (Total)',
    pcColFile: 'File',
    pcViewBill: 'View',
    pcEmptyText: 'No petty cash entries found for this period',
    pcModalInTitle: '📥 Top Up Petty Cash (In)',
    pcModalOutTitle: '📤 Record Petty Cash Expense (Out)',
    pcToggleOut: '📤 Cash Out (Expense)',
    pcToggleIn: '📥 Cash In (Top Up)',
    pcFieldDate: 'Date *',
    pcFieldAmt: 'Amount (THB) *',
    pcFieldType: 'Category (Type Detail) *',
    pcFieldMemo: 'Description / Memo',
    pcMemoPlaceholder: 'e.g., A4 paper, cleaning service, courier fee...',
    pcFieldLink: 'Receipt URL (Optional)',
    pcPreviewBalLabel: 'Projected Balance After Entry:',
    pcSubmitBtn: '✓ Save to Sheet'
  },
  JP: {
    syncBtn: 'データ同期',
    syncing: '同期中...',
    pendingDocsNav: '確認待ち書類',
    pendingClaimsNav: '承認待ち精算',
    waitingPayNav: '支払待ち・明細照合',
    step1Title: '確定済み書類 (Confirmed)',
    step1Sub: 'PO・見積書・請求書・振込明細・領収書',
    step2Title: 'AI 自動書類バンドル照合',
    step2Sub: '取引先・金額・日付・参照番号を自動照合',
    step3Title: '単一の支払データへ統合',
    step3Sub: '確認後すぐに支払いキューへ送信可能',
    tabPending: '⏳ 確認待ち (Pending)',
    tabConfirmed: '✅ 確定済み (Confirmed)',
    filterAll: 'すべて',
    filterCompany: '会社請求書',
    filterStaff: 'スタッフ領収書',
    filterPetty: '小口現金',
    searchDocPlaceholder: '🔍 ID・取引先・ファイル名で検索...',
    colType: '区分',
    colIdDate: 'ID & 日付',
    colPartnerApplicant: '取引先 / 申請者',
    colAmount: '金額',
    colLinkStatus: '紐付け状況',
    colActions: '操作',
    linkedExpense: '✓ 会社経費に紐付け済',
    linkedClaim: '✓ 経費精算に紐付け済',
    closePaidBtn: '即時支払完了',
    checkConfirmBtn: '確認・確定',
    viewDocBtn: '書類を表示',
    inspectTitle: '📄 書類内容の確認',
    openNewTab: '新しいタブで開く ↗',
    noPreview: 'プレビューを表示できません',
    reExtractBtn: 'AI 再読み取り',
    reExtracting: 'AI 読み取り中...',
    docTypeLabel: '書類種別',
    docDateLabel: '書類日付 *',
    partnerLabel: '取引先 / 支払先 (Partner Name)',
    refNoLabel: '参照番号 (Ref No.)',
    totalAmountLabel: '合計金額',
    summaryLabel: '内容・明細 (Item Summary)',
    fxBoxTitle: '💱 外貨からタイバーツ（THB）への換算',
    fxOrigLabel: '元の請求金額',
    fxRateLabel: '為替レート (Rate)',
    fxThbLabel: '確定支払金額 (THB) *',
    fxApplyNote: '確定したTHB金額が経費精算および会社経費に反映されます',
    itemsSecTitle: '📦 商品・サービス明細',
    itemsAddBtn: '+ 明細を追加',
    itemsSumToHeaderBtn: '合計に反映',
    itemsColName: '品名・サービス名',
    itemsColCat: 'カテゴリ',
    itemsColQty: '数量',
    itemsColPrice: '単価',
    itemsColAmt: '金額',
    itemsEmptyHint: '明細データがありません。「AI 再読み取り」または「+ 明細を追加」で明細を登録できます',
    ceCardAll: '経費合計',
    ceCardInc: '書類不足・要確認',
    ceCardReady: '振込待ち（会社請求書）',
    ceCardPaid: '支払済 (Paid)',
    cancelBtn: 'キャンセル',
    createPaidBtn: '経費作成＆支払完了 (Paid)',
    confirmDocBtn: '書類を確定する (Confirm)',
    saveChangesBtn: '変更を保存',
    saving: '保存中...',
    ceHeader: '会社経費 (Company Expenses)',
    ceSub: 'List Document（確定済み）から AI が自動的に書類セットを照合した経費一覧',
    unmatchedBtn: 'List Document の未照合書類',
    backToListBtn: '経費一覧に戻る',
    stdTplBtn: '標準経費テンプレート',
    createCeBtn: '+ 会社経費を作成',
    kpiAllTitle: '📑 経費合計',
    kpiAllFoot: '統合済みの経費レコード総数',
    kpiReadyTitle: '⚡ 支払送信可能 / AI照合完了',
    kpiReadyTag: '最上位表示',
    kpiReadyFoot: '書類完備・支払いキューへ送信可能',
    kpiIncTitle: '⚠️ 書類不足 / 要確認',
    kpiIncTag: '要確認',
    kpiIncFoot: '添付書類なし、または書類照合待ち',
    kpiPaidTitle: '✅ 支払送信済み / 支払完了',
    kpiPaidFoot: '支払い待ちキュー・完了済み項目',
    pillAll: 'すべて',
    pillCompany: '会社経費',
    pillStaff: 'スタッフ立替',
    pillSalesPc: '営業小口現金',
    pillBuyingPc: '購買小口現金',
    pillAdminPc: '管理小口現金',
    searchExpPlaceholder: '🔍 Exp ID・取引先・PO/INV番号...',
    allMonths: '全期間',
    groupByStatus: 'ステータス別にグループ化',
    listExpHeader: '会社経費一覧 (List Expense',
    listExpTip: '💡 書類バッジをクリックでファイル表示、行クリックで詳細を表示',
    colPayee: '支払先 / 取引先',
    colBundle: 'AI 照合済み書類セット (BUNDLE)',
    colCategory: '勘定科目',
    colStatus: 'ステータス',
    aiMatchedNote: '✨ AI 書類セット照合済み',
    noBundleNote: '添付書類なし',
    waitDocNote: '⚠ List Document からの書類待ち',
    statusWaitDoc: '書類確認待ち',
    sendPayBtn: '支払いへ送信',
    checkBtn: '確認する',
    detailBtn: '詳細を見る',
    unmatchedSlipsTab: '未照合振込明細',
    emptySlips: '未照合の振込明細はありません',
    unitItems: '件',
    unitSheets: '枚',
    paySec1Title: '1. 支払い対象詳細 (PAYABLE DETAILS)',
    paySec2Title: '2. 振込明細の照合・添付 (SLIP & VERIFICATION)',
    payModeDrive: 'AI Drive から選択',
    payModeUpload: '新規明細アップロード',
    payModeDirect: '直接支払確定',
    paySelectSlipLabel: 'AI Drive の未照合振込明細を選択:',
    payNoSlipInDrive: 'AI Drive に未照合の振込明細がありません',
    payUploadPrompt: 'クリックして振込明細ファイルを選択 (JPG, PNG, PDF)',
    payDirectTitle: '明細ファイルなしで直接支払確定',
    payDirectSub: '振込日を記録し、ステータスを即時に Paid へ更新します',
    payDateLabel: '実際の振込日 *',
    payMethodLabel: '支払い方法',
    payActualAmtLabel: '実支払金額 (THB) *',
    payConfirmBtn: '✓ 支払いを確定して保存 (Mark as Paid)',
    payProcessing: '支払い処理中...',
    payExactBadge: '✅ 金額100%一致',
    payDiffBadge: '⚠️ 請求金額と差異があります',
    saveAsTplLabel: '📌 新しい標準経費テンプレートとして保存 (RD_Expense_Template)',
    tplSavedToast: '📌 「{title}」を標準経費テンプレートに保存しました',
    tplConditionToast: '📌 テンプレート条件: {remark}',
    pcTitle: '小口現金 (Petty Cash)',
    pcSub: '小口現金の入出金を記録し、現在の手元残高をリアルタイムで確認します',
    pcBtnIn: '+ 現金補充 (In)',
    pcBtnOut: '+ 出金記録 (Out)',
    pcBalTitle: '💰 現在の小口現金残高',
    pcBalTag: '最新残高',
    pcBalSub: 'シート最新行の実際の手元残高',
    pcOutTitle: '📤 出金合計',
    pcOutTag: 'Out',
    pcOutSub: '合計 {count} 件の出金',
    pcQuickLabel: '⚡ クイック入力:',
    pcQuickMaid: '🧹 清掃・メイド代',
    pcQuickOffice: '🛒 事務用品',
    pcQuickTravel: '🚕 交通費',
    pcQuickDhl: '📦 DHL・配送費',
    pcQuickSales: '💸 営業仮払金',
    pcQuickOther: '📝 その他',
    pcInboxTitle: '📥 _INBOX_Petty_Cash の未記帳レシート',
    pcRecordBtn: '記帳する →',
    pcAllPeriods: '全期間',
    pcSearchPlaceholder: '🔍 項目・備考・日付で検索...',
    pcLedgerTitle: '出納帳履歴',
    pcSortTip: '新しい順に表示',
    pcColDate: '日付',
    pcColDetail: '項目 & 備考',
    pcColOut: '出金 (Out)',
    pcColIn: '入金 (In)',
    pcColBal: '残高 (Total)',
    pcColFile: '証憑',
    pcViewBill: '表示',
    pcEmptyText: '該当期間の小口現金データはありません',
    pcModalInTitle: '📥 小口現金の補充 (In)',
    pcModalOutTitle: '📤 小口現金の出金記録 (Out)',
    pcToggleOut: '📤 出金記録 (Out)',
    pcToggleIn: '📥 現金補充 (In)',
    pcFieldDate: '日付 *',
    pcFieldAmt: '金額 (THB) *',
    pcFieldType: '項目区分 (Type Detail) *',
    pcFieldMemo: '内容・備考 (Memo)',
    pcMemoPlaceholder: '例：A4用紙購入、清掃代、配送費など...',
    pcFieldLink: '領収書URL（任意）',
    pcPreviewBalLabel: '記帳後の予定残高 (Total):',
    pcSubmitBtn: '✓ シートへ保存する'
  }
};

function renderTrackBadge(track, subType = '') {
  if (track === 'STAFF') {
    return <span className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-purple-100 text-purple-800">STAFF</span>;
  }
  if (track === 'PETTY_CASH') {
    const label = subType ? subType.toUpperCase() : 'PETTY CASH';
    return <span className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-teal-100 text-teal-800">{label}</span>;
  }
  return <span className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-blue-100 text-blue-800">COMPANY</span>;
}

export default function AdminModule() {
  const {
    activeMenu, setActiveMenu, lang, t, notify, loading, refreshAllData,
    documents, setDocuments, settlements, expenses, setExpenses,
    slips, setSlips, suppliers, templates, pettyCash, savePettyCashEntry,
    approveSettlement, returnSettlement, saveCompanyExpense, linkDocToExpense,
    reExtractSlip
  } = useAccounting();

  const L = UI_TXT[lang] || UI_TXT.TH;

  const [docTab, setDocTab] = useState('PENDING');
  const [docTrackFilter, setDocTrackFilter] = useState('ALL');
  const [docSearch, setDocSearch] = useState('');
  const [inspectingDoc, setInspectingDoc] = useState(null);
  const [docEditForm, setDocEditForm] = useState(null);
  const [docItemsList, setDocItemsList] = useState([]);
  const [showLineItems, setShowLineItems] = useState(false);
  const [confirmingDoc, setConfirmingDoc] = useState(false);
  const [reReadingAi, setReReadingAi] = useState(false);

  const [showAiInbox, setShowAiInbox] = useState(false);
  const [activeDocId, setActiveDocId] = useState(null);
  const [creatingFromDoc, setCreatingFromDoc] = useState(null);
  const [quickPaidTarget, setQuickPaidTarget] = useState(null);

  const [viewingSet, setViewingSet] = useState(null);
  const [returnReason, setReturnReason] = useState('');
  const [selectedSetDocIdx, setSelectedSetDocIdx] = useState(0);
  const [settlementDocSearch, setSettlementDocSearch] = useState('');
  const [setSearch, setSetSearch] = useState('');
  const [setStatusFilter, setSetStatusFilter] = useState('ALL');

  const [companyTab, setCompanyTab] = useState('EXPENSES');
  const [bucketFilter, setBucketFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [expSearch, setExpSearch] = useState('');
  const [expMonth, setExpMonth] = useState('');
  const [groupByStatus, setGroupByStatus] = useState(false);
  const [expPage, setExpPage] = useState(1);
  const [pcPage, setPcPage] = useState(1);
  const PAGE_SIZE = 20;

  useEffect(() => {
    setExpPage(1);
  }, [bucketFilter, typeFilter, expSearch, expMonth, groupByStatus]);

  const [selectedExpIds, setSelectedExpIds] = useState([]);
  const [creatingDirect, setCreatingDirect] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [tplSearch, setTplSearch] = useState('');
  const [editingExpId, setEditingExpId] = useState(null);
  const [selectedExpDocIdx, setSelectedExpDocIdx] = useState(0);

  const [payTab, setPayTab] = useState('WAITING');
  const [activePayExpId, setActivePayExpId] = useState(null);
  const [paySlipMode, setPaySlipMode] = useState('drive');
  const [selectedDriveDocId, setSelectedDriveDocId] = useState('');
  const [uploadedSlipFile, setUploadedSlipFile] = useState(null);
  const [payDateInput, setPayDateInput] = useState(() => new Date().toISOString().slice(0, 10));
  const [payMethodInput, setPayMethodInput] = useState('Bank Transfer');
  const [payAmountInput, setPayAmountInput] = useState(0);
  const [processingPay, setProcessingPay] = useState(false);

  const [archiveQuery, setArchiveQuery] = useState('');
  const [staffExpSearch, setStaffExpSearch] = useState('');
  const [staffExpStatusFilter, setStaffExpStatusFilter] = useState('ALL');
  const [supplierQuery, setSupplierQuery] = useState('');
  const [settingsTab, setSettingsTab] = useState('SUPPLIERS');
  const [summaryMonth, setSummaryMonth] = useState('');
  const [summaryTab, setSummaryTab] = useState('WAITING'); // 'WAITING' | 'PAID'
  const [pcSearch, setPcSearch] = useState('');
  const [pcPeriodFilter, setPcPeriodFilter] = useState('INIT');

  useEffect(() => {
    setPcPage(1);
  }, [pcSearch, pcPeriodFilter]);
  const [pcModalOpen, setPcModalOpen] = useState(false);
  const [editingPcRow, setEditingPcRow] = useState(null);
  const [pcEntryType, setPcEntryType] = useState('OUT');
  const [pcForm, setPcForm] = useState({
    date: new Date().toISOString().slice(0, 10),
    amount: '',
    typeDetail: 'Office supplies',
    refNo: new Date().toISOString().slice(0, 7).replace('-', ''),
    linkFile: '',
    memo: '',
    docId: '',
    docFy: '',
    docRow: ''
  });
  const [savingPc, setSavingPc] = useState(false);

  const openDocInspector = (doc) => {
    setInspectingDoc(doc);
    setShowLineItems(false);
    const origCurr = String(doc.currency || 'THB').toUpperCase().trim() || 'THB';
    const origAmt = Number(doc.amount || 0);
    const defaultRate = origCurr === 'THB' ? 1 : (Number(doc.exchangeRate) > 0 ? Number(doc.exchangeRate) : (origCurr === 'USD' ? 34.5 : origCurr === 'JPY' ? 0.23 : 1));
    const initialThb = origCurr === 'THB'
      ? origAmt
      : (Number(doc.amountThb) > 0 && Number(doc.amountThb) !== origAmt
          ? Number(doc.amountThb)
          : Math.round(origAmt * defaultRate * 100) / 100);

    setDocEditForm({
      AccountingDocumentID: doc.id,
      DocType: doc.docType || 'RECEIPT',
      DocDate: String(doc.receiptDate || '').slice(0, 10),
      PartnerName: doc.supplier || '',
      RefNo: doc.invoiceNo || '',
      OriginalCurrency: origCurr,
      OriginalAmount: origAmt,
      ExchangeRateUsed: defaultRate,
      Currency: 'THB',
      Amount: initialThb,
      VAT: Number(doc.vat || 0),
      WHT: Number(doc.wht || 0),
      ItemSummary: doc.description || ''
    });

    const cleanStrField = (v) => {
      const s = String(v || '').trim();
      return s === 'None' ? '' : s;
    };
    const existingItems = Array.isArray(doc.items) && doc.items.length > 0
      ? doc.items.map((it, idx) => ({
          itemId: it.itemId || `${doc.id}-${idx + 1}`,
          productId: cleanStrField(it.productId),
          itemName: cleanStrField(it.itemName),
          category: cleanStrField(it.category) || 'Others',
          accountCode: cleanStrField(it.accountCode),
          quantity: Number(it.quantity) || 1,
          unitPrice: Number(it.unitPrice) || 0,
          documentAmount: Number(it.documentAmount) || 0,
          notes: cleanStrField(it.notes),
          masterItemId: cleanStrField(it.masterItemId)
        }))
      : [];
    setDocItemsList(existingItems);

    if (existingItems.length === 0 && doc.fileUrl && doc.fy && doc.row) {
      setReReadingAi(true);
      reExtractSlip(doc)
        .then(res => {
          if (res?.ok && Array.isArray(res.items) && res.items.length > 0) {
            const autoItems = res.items.map((it, idx) => ({
              ...it,
              itemId: it.itemId || `${doc.id}-${idx + 1}`,
              accountCode: cleanStrField(it.accountCode),
              notes: cleanStrField(it.notes),
              masterItemId: cleanStrField(it.masterItemId)
            }));
            setDocItemsList(autoItems);
            setDocuments(prev => prev.map(d => d.id === doc.id ? { ...d, items: autoItems } : d));
          }
        })
        .catch(() => {})
        .finally(() => setReReadingAi(false));
    }
  };

  const handleConfirmDocument = async () => {
    if (!inspectingDoc || !docEditForm) return;
    if (!docEditForm?.DocDate) {
      notify(L.docDateLabel, 'warning');
      return;
    }

    setConfirmingDoc(true);
    try {
      const cleanedItems = (docItemsList || []).filter(it => String(it.itemName || '').trim() !== '');
      const autoSummary = cleanedItems.length > 0 && !String(docEditForm?.ItemSummary || '').trim()
        ? cleanedItems.map(it => it.itemName).join(', ')
        : (docEditForm?.ItemSummary || '');

      const payloadForm = {
        ...docEditForm,
        Currency: 'THB',
        Amount: Number(docEditForm?.Amount) || 0,
        ItemSummary: autoSummary
      };

      let res = null;
      if (inspectingDoc.fy && inspectingDoc.row) {
        res = await callGAS('confirmDocument', {
          fy: inspectingDoc.fy,
          row: inspectingDoc.row,
          formData: payloadForm,
          itemsData: cleanedItems
        });
      }

      const newFileName = res?.renamedFile || inspectingDoc.fileName;

      setDocuments(prev => prev.map(d =>
        d.id === inspectingDoc.id
          ? {
              ...d,
              docType: payloadForm.DocType,
              receiptDate: payloadForm.DocDate,
              supplier: payloadForm.PartnerName,
              invoiceNo: payloadForm.RefNo,
              currency: 'THB',
              amount: Number(payloadForm.Amount) || 0,
              vat: Number(payloadForm.VAT) || 0,
              wht: Number(payloadForm.WHT) || 0,
              amountThb: Number(payloadForm.Amount) || 0,
              description: payloadForm.ItemSummary,
              items: cleanedItems,
              fileName: newFileName,
              status: 'Confirmed'
            }
          : d
      ));

      const itemsMsg = res?.savedItemsCount > 0 ? ` · บันทึก ${res.savedItemsCount} รายการสินค้าลง TD_AccountingDocument_Items & MD_Item` : '';
      const expMsg = res?.expenseId
        ? (res.autoMatched
            ? ` · 🔗 จับคู่เข้าชุด ${res.expenseId} อัตโนมัติ`
            : ` · ✨ สร้างรายการ ${res.expenseId} ในหน้าค่าใช้จ่ายบริษัทแล้ว`)
        : '';
      notify((res?.renamedFile
        ? `ยืนยันและเปลี่ยนชื่อไฟล์เป็น ${res.renamedFile} เรียบร้อย`
        : `Confirmed: ${inspectingDoc.id}`) + expMsg + itemsMsg
      );
      setInspectingDoc(null);
      setDocEditForm(null);
      setDocItemsList([]);
      refreshAllData(true);
    } catch (err) {
      notify(`Error: ${err.message}`, 'error');
    } finally {
      setConfirmingDoc(false);
    }
  };

  const confirmedCompanyDocs = useMemo(() => documents.filter(
    d => (d.track === 'COMPANY' || d.track === 'PETTY_CASH') && d.status === 'Confirmed' && !['PAYMENTSLIP', 'BANKSTMT'].includes(String(d.docType || '').toUpperCase())
  ), [documents]);

  const unmatchedCompanyDocs = useMemo(() => confirmedCompanyDocs.filter(
    d => !d.expenseId && !d.purchaseId
  ), [confirmedCompanyDocs]);

  const driveSlipDocs = useMemo(() => documents.filter(
    d => d.track === 'COMPANY'
      && ['PAYMENTSLIP', 'SLIP', 'BANKSTMT'].includes(String(d.docType || '').toUpperCase())
      && !d.expenseId
      && !d.purchaseId
  ), [documents]);

  const submittedSets = settlements.filter(s => s.status === 'Submitted');
  const waitingPays = expenses.filter(e => e.status === 'Waiting Payment');

  const formatStandardDate = (val) => formatDateYMD(val);

  const formatStandardExpId = (e) => {
    if (e.originType === 'STAFF_REIMBURSEMENT') {
      return e.settlementId || e.id || '—';
    }
    const raw = String(e.id || '').trim();
    if (!raw) return '—';
    if (/^EXP-/i.test(raw)) return raw.toUpperCase();
    const head = raw.includes('_') ? raw.split('_')[0] : raw.replace(/^#/, '');
    return `EXP-${head.toUpperCase()}`;
  };

  const enrichedExpenses = useMemo(() => {
    return expenses.map(e => {
      const badges = Array.isArray(e.bundleBadges) ? e.bundleBadges : [];
      const docCount = e.bundleCount !== undefined ? e.bundleCount : (badges.length || (e.relatedDocIds || []).length);
      let bucket = e.bucket;
      if (!bucket) {
        if (e.status === 'Paid' || e.status === 'Waiting Payment' || e.originType === 'STAFF_REIMBURSEMENT') {
          bucket = 'SENT_PAID';
        } else if (docCount === 0) {
          bucket = 'INCOMPLETE';
        } else {
          bucket = 'CONFIRMED';
        }
      }
      const shortId = formatStandardExpId(e);
      const docDate = formatStandardDate(e.docDate);
      return { ...e, bucket, bundleBadges: badges, bundleCount: docCount, shortId, docDate };
    });
  }, [expenses]);

  const baseForKpi = useMemo(() => {
    const q = expSearch.trim().toLowerCase();
    return enrichedExpenses.filter(e => {
      if (typeFilter !== 'ALL') {
        if (typeFilter === 'PETTY_CASH_SALE') {
          if (e.originType !== 'PETTY_CASH_SALE' && e.originType !== 'STAFF_PETTY_CASH') return false;
        } else if (e.originType !== typeFilter) {
          return false;
        }
      }
      if (expMonth && !String(e.docDate || '').replace(/\//g, '-').startsWith(expMonth)) return false;
      if (q) {
        const hay = [e.id, e.shortId, e.title, e.supplier, e.category, ...(e.bundleBadges || []).map(b => `${b.code} ${b.label}`)].join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [enrichedExpenses, typeFilter, expMonth, expSearch]);

  const readyList = useMemo(() => baseForKpi.filter(e => e.bucket === 'CONFIRMED'), [baseForKpi]);
  const incompleteList = useMemo(() => baseForKpi.filter(e => e.bucket === 'INCOMPLETE'), [baseForKpi]);
  const sentPaidList = useMemo(() => baseForKpi.filter(e => e.bucket === 'SENT_PAID'), [baseForKpi]);

  const filteredExpenses = useMemo(() => {
    const prio = { CONFIRMED: 1, INCOMPLETE: 2, SENT_PAID: 3 };
    return baseForKpi
      .filter(e => bucketFilter === 'ALL' || e.bucket === bucketFilter)
      .sort((a, b) => {
        if (prio[a.bucket] !== prio[b.bucket]) return prio[a.bucket] - prio[b.bucket];
        return String(b.docDate || '').localeCompare(String(a.docDate || ''));
      });
  }, [baseForKpi, bucketFilter]);

  const totalExpPages = Math.max(1, Math.ceil(filteredExpenses.length / PAGE_SIZE));
  const safeExpPage = Math.min(expPage, totalExpPages);
  const paginatedExpenses = useMemo(() => {
    const start = (safeExpPage - 1) * PAGE_SIZE;
    return filteredExpenses.slice(start, start + PAGE_SIZE);
  }, [filteredExpenses, safeExpPage]);

  const sumGross = (arr) => arr.reduce((s, x) => s + Number(x.grossAmount || 0), 0);

  const openPaymentDetail = (exp) => {
    setActivePayExpId(exp.id);
    const targetAmt = Number(exp.netPayable || exp.grossAmount || 0);
    setPayAmountInput(targetAmt);
    setPayDateInput(new Date().toISOString().slice(0, 10));
    setUploadedSlipFile(null);

    const exactSlip = driveSlipDocs.find(
      d => Math.abs(Number(d.amount || 0) - targetAmt) < 1
    );
    if (exactSlip) {
      setPaySlipMode('drive');
      setSelectedDriveDocId(exactSlip.id);
      if (exactSlip.receiptDate) {
        setPayDateInput(String(exactSlip.receiptDate).replace(/\//g, '-').slice(0, 10));
      }
    } else {
      // ไม่เจอสลิปที่ยอดตรงกัน -> สลับไปโหมดอัปโหลดสลิปใหม่ทันที ไม่หยิบใบอื่นมามั่ว
      setPaySlipMode('upload');
      setSelectedDriveDocId('');
    }
  };

  const handleSlipFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const base64 = String(reader.result || '').split(',')[1] || '';
      setUploadedSlipFile({
        name: file.name,
        mimeType: file.type || 'image/jpeg',
        base64
      });
    };
    reader.readAsDataURL(file);
  };

  const handleConfirmPaymentSubmit = async (exp) => {
    if (!payDateInput) return notify(L.payDateLabel, 'warning');
    if (Number(payAmountInput) <= 0) return notify(L.payActualAmtLabel, 'warning');
    if (paySlipMode === 'upload' && !uploadedSlipFile) {
      return notify(L.payUploadPrompt, 'warning');
    }

    setProcessingPay(true);
    try {
      await callGAS('fitProcessPaymentFromReact', {
        mode: paySlipMode,
        originType: exp.originType,
        settlementId: exp.settlementId || '',
        expenseId: exp.id,
        driveDocId: paySlipMode === 'drive' ? selectedDriveDocId : '',
        fileData: paySlipMode === 'upload' ? uploadedSlipFile : null,
        paidDate: payDateInput,
        paidAmount: Number(payAmountInput),
        paymentMethod: payMethodInput
      });

      setExpenses(prev => prev.map(x =>
        x.id === exp.id ? { ...x, status: 'Paid', bucket: 'SENT_PAID', paymentDate: payDateInput } : x
      ));
      if (exp.settlementId) {
        setSettlements(prev => prev.map(s =>
          s.id === exp.settlementId ? { ...s, status: 'Paid' } : s
        ));
      }
      if (paySlipMode === 'drive' && selectedDriveDocId) {
        setDocuments(prev => prev.map(d =>
          d.id === selectedDriveDocId ? { ...d, status: 'Confirmed', expenseId: exp.id } : d
        ));
      }

      notify(`ชำระเงินสำเร็จ (${exp.shortId}) · ฿${Number(payAmountInput).toLocaleString()}`);
      setActivePayExpId(null);
      refreshAllData(true);
    } catch (err) {
      notify(`เกิดข้อผิดพลาด: ${err.message}`, 'error');
    } finally {
      setProcessingPay(false);
    }
  };

  // 1. DOCUMENTS (Separated into Company Documents & Staff Documents)
  if (['documents', 'company-documents', 'staff-documents', 'all-staff-expenses'].includes(activeMenu)) {
    const isStaffDocMenu = activeMenu === 'staff-documents' || activeMenu === 'all-staff-expenses';
    const trackScopedDocs = isStaffDocMenu
      ? documents.filter(d => d.track === 'STAFF')
      : documents.filter(d => d.track !== 'STAFF');

    const pendingList = trackScopedDocs.filter(d => d.status === 'Pending');
    const confirmedList = trackScopedDocs.filter(d => d.status === 'Confirmed');
    const baseDocs = docTab === 'PENDING' ? pendingList : confirmedList;

    const isPettyCashDoc = (d) =>
      String(d.track || '').toUpperCase().includes('PETTY') ||
      String(d.docType || '').toUpperCase().includes('PETTY') ||
      Boolean(d.pettyCashSubType);

    const filteredDocs = baseDocs.filter(d => {
      if (!isStaffDocMenu && docTrackFilter !== 'ALL') {
        if (docTrackFilter === 'PETTY_CASH' && !isPettyCashDoc(d)) return false;
        if (docTrackFilter === 'COMPANY' && isPettyCashDoc(d)) return false;
      }
      const q = docSearch.trim().toLowerCase();
      if (q) {
        const hay = [d.id, d.supplier, d.description, d.fileName, d.invoiceNo, d.staffName].join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const previewUrl = inspectingDoc?.fileUrl || '';
    const driveEmbedUrl = previewUrl.includes('/file/d/')
      ? previewUrl.replace(/\/view.*$/, '/preview')
      : previewUrl;

    return (
      <div className="space-y-4">

        <div className="bg-white border border-slate-200 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setDocTab('PENDING')}
              className={`px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 ${
                docTab === 'PENDING' ? 'bg-amber-500 text-slate-950 shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <span>{L.tabPending}</span>
              <span className="px-2 py-0.5 rounded-full bg-black/10 text-[11px]">{pendingList.length}</span>
            </button>
            <button
              onClick={() => setDocTab('CONFIRMED')}
              className={`px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 ${
                docTab === 'CONFIRMED' ? 'bg-[#0D3A29] text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <span>{L.tabConfirmed}</span>
              <span className="px-2 py-0.5 rounded-full bg-white/20 text-[11px]">{confirmedList.length}</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            {isStaffDocMenu ? (
              <span className="px-3 py-1.5 rounded-lg bg-purple-100 text-purple-900 font-extrabold">
                ฿ {filteredDocs.reduce((s, d) => s + Number(d.amountThb || d.amount || 0), 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            ) : (
              <select
                value={docTrackFilter}
                onChange={e => setDocTrackFilter(e.target.value)}
                className="px-3 py-2 rounded-lg border border-slate-300 bg-white font-semibold"
              >
                <option value="ALL">{L.filterAll} ({baseDocs.length})</option>
                <option value="COMPANY">{L.filterCompany} ({baseDocs.filter(d => !isPettyCashDoc(d)).length})</option>
                <option value="PETTY_CASH">{L.filterPetty} ({baseDocs.filter(isPettyCashDoc).length})</option>
              </select>
            )}
            <input
              type="search"
              placeholder={L.searchDocPlaceholder}
              value={docSearch}
              onChange={e => setDocSearch(e.target.value)}
              className="px-3 py-2 rounded-lg border border-slate-300 bg-slate-50 focus:bg-white min-w-[210px]"
            />
          </div>
        </div>

        <DataTable
          data={filteredDocs}
          onRowClick={openDocInspector}
          columns={[
            {
              header: L.colType,
              nowrap: true,
              render: d => (
                <div className="flex items-center gap-1.5">
                  {renderTrackBadge(d.track, d.pettyCashSubType)}
                  <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-bold">{d.docType}</span>
                </div>
              )
            },
            {
              header: L.colIdDate,
              nowrap: true,
              render: d => (
                <div>
                  <div className="font-bold text-slate-900">{d.id}</div>
                  <div className="text-[11px] text-slate-400">{formatDateYMD(d.receiptDate)}</div>
                </div>
              )
            },
            {
              header: L.colPartnerApplicant,
              render: d => (
                <div>
                  <div className="font-bold text-slate-900">
                    {d.track === 'STAFF' && d.staffName ? <span className="text-purple-800 mr-1.5">[{d.staffName}]</span> : null}
                    {d.supplier || '—'}
                  </div>
                  <div className="text-[11px] text-slate-500 truncate max-w-[240px]">{d.description || d.fileName}</div>
                </div>
              )
            },
            {
              header: L.colAmount,
              align: 'right',
              nowrap: true,
              render: d => {
                const curr = String(d.currency || 'THB').toUpperCase().trim() || 'THB';
                const amt = Number(d.amount || 0);
                const amtThb = Number(d.amountThb || amt || 0);
                return (
                  <div>
                    <div className="font-extrabold text-slate-900">
                      {curr} {amt.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </div>
                    {curr !== 'THB' && amtThb > 0 && (
                      <div className="text-[10.5px] font-bold text-emerald-700">
                        ≈ ฿ {amtThb.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </div>
                    )}
                    {Array.isArray(d.items) && d.items.length > 0 && (
                      <div className="text-[10px] font-bold text-teal-700">{d.items.length} {d.items.length === 1 ? 'item' : 'items'}</div>
                    )}
                  </div>
                );
              }
            },
            {
              header: L.colLinkStatus,
              nowrap: true,
              render: d => d.expenseId
                ? <span title={d.expenseId} className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold">{L.linkedExpense}</span>
                : d.purchaseId
                ? <span title={d.purchaseId} className="px-2.5 py-1 rounded-full bg-purple-100 text-purple-800 text-[11px] font-bold">{L.linkedClaim}</span>
                : <StatusBadge status={d.status} />
            },
            {
              header: L.colActions,
              align: 'right',
              nowrap: true,
              render: d => (
                <div className="flex justify-end gap-1.5" onClick={ev => ev.stopPropagation()}>
                  {d.status === 'Confirmed' && (d.track === 'COMPANY' || d.track === 'PETTY_CASH') && !d.expenseId && !d.purchaseId && (
                    <button
                      onClick={() => {
                        setActiveMenu('company-expenses');
                        setShowAiInbox(true);
                        setActiveDocId(d.id);
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-[#0D3A29] hover:bg-[#15523B] text-white text-xs font-bold inline-flex items-center gap-1"
                    >
                      <Link2 className="w-3 h-3 text-emerald-300" />
                      <span>จับคู่ / สร้าง EXP</span>
                    </button>
                  )}
                  <button
                    onClick={() => openDocInspector(d)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                      d.status === 'Pending'
                        ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                        : 'border border-slate-300 bg-white hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    {d.status === 'Pending' ? L.checkConfirmBtn : L.viewDocBtn}
                  </button>
                </div>
              )
            }
          ]}
        />

        {inspectingDoc && docEditForm && (
          <Modal
            title={`${L.inspectTitle} · ${inspectingDoc.id}`}
            onClose={() => { setInspectingDoc(null); setDocEditForm(null); }}
            maxWidth="max-w-5xl"
          >
            <div className="grid grid-cols-1 md:grid-cols-12 gap-5 max-h-[80vh] overflow-y-auto">
              <div className="md:col-span-6 bg-slate-50 border rounded-xl overflow-hidden min-h-[420px] flex flex-col">
                <div className="px-3 py-2 bg-slate-100 border-b flex items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-slate-700 truncate">{inspectingDoc.fileName || inspectingDoc.id}</span>
                  {inspectingDoc.fileUrl && (
                    <a
                      href={inspectingDoc.fileUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-emerald-700 font-bold hover:underline shrink-0"
                    >
                      {L.openNewTab}
                    </a>
                  )}
                </div>
                {driveEmbedUrl ? (
                  <iframe src={driveEmbedUrl} title="Document Preview" className="w-full flex-1 min-h-[420px] border-0" />
                ) : (
                  <div className="flex-1 flex items-center justify-center text-xs text-slate-400">{L.noPreview}</div>
                )}
              </div>

              <div className="md:col-span-6 space-y-3.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 border">
                  {renderTrackBadge(inspectingDoc.track, inspectingDoc.pettyCashSubType)}
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={reReadingAi}
                      onClick={async () => {
                        setReReadingAi(true);
                        const res = await reExtractSlip(inspectingDoc);
                        if (res?.ok) {
                          const newCurr = String(res.currency || docEditForm?.OriginalCurrency || 'THB').toUpperCase().trim();
                          const rawAmt = res.amount > 0 ? Number(res.amount) : Number(docEditForm?.OriginalAmount || 0);
                          const rate = newCurr === 'THB' ? 1 : (Number(docEditForm?.ExchangeRateUsed) > 1 ? Number(docEditForm?.ExchangeRateUsed) : (newCurr === 'USD' ? 34.5 : 1));
                          const thbAmt = newCurr === 'THB' ? rawAmt : Math.round(rawAmt * rate * 100) / 100;

                          setDocEditForm(prev => (prev ? {
                            ...prev,
                            DocType: res.docType || prev.DocType,
                            DocDate: res.paymentDate || prev.DocDate,
                            PartnerName: res.payeeName || prev.PartnerName,
                            RefNo: res.refNo || prev.RefNo,
                            OriginalCurrency: newCurr,
                            OriginalAmount: rawAmt,
                            ExchangeRateUsed: rate,
                            Currency: 'THB',
                            Amount: thbAmt,
                            VAT: res.vat !== undefined ? res.vat : prev.VAT,
                            WHT: res.wht !== undefined ? res.wht : prev.WHT,
                            ItemSummary: res.memo || prev.ItemSummary
                          } : prev));
                          if (Array.isArray(res.items) && res.items.length > 0) {
                            setDocItemsList(res.items.map((it, idx) => ({
                              ...it,
                              itemId: it.itemId || `${inspectingDoc.id}-${idx + 1}`,
                              accountCode: it.accountCode && it.accountCode !== 'None' ? it.accountCode : '',
                              notes: it.notes && it.notes !== 'None' ? it.notes : '',
                              masterItemId: it.masterItemId && it.masterItemId !== 'None' ? it.masterItemId : ''
                            })));
                          }
                          if (res.templateRemark) {
                            notify(`📌 เงื่อนไขเทมเพลต: ${res.templateRemark}`, 'warning');
                          }
                        }
                        setReReadingAi(false);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 font-bold inline-flex items-center gap-1 disabled:opacity-50"
                    >
                      <Sparkles className={`w-3.5 h-3.5 ${reReadingAi ? 'animate-spin' : ''}`} />
                      <span>{reReadingAi ? L.reExtracting : L.reExtractBtn}</span>
                    </button>
                    <StatusBadge status={inspectingDoc.status} />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-bold text-slate-600">{L.docTypeLabel}</label>
                    <select
                      value={docEditForm?.DocType || 'RECEIPT'}
                      onChange={e => setDocEditForm(prev => (prev ? { ...prev, DocType: e.target.value } : prev))}
                      className="w-full mt-1 px-3 py-2 border rounded-lg bg-white font-semibold"
                    >
                      <option value="RECEIPT">RECEIPT</option>
                      <option value="TAXINV">TAXINV</option>
                      <option value="INVOICE">INVOICE</option>
                      <option value="QUOTATION">QUOTATION</option>
                      <option value="PAYMENTSLIP">PAYMENTSLIP</option>
                      <option value="PETTYCASH">PETTYCASH</option>
                      <option value="OTHER">OTHER</option>
                    </select>
                  </div>
                  <div>
                    <label className="font-bold text-slate-600">{L.docDateLabel}</label>
                    <DateInputYMD
                      value={docEditForm?.DocDate || ''}
                      onChange={val => setDocEditForm(prev => (prev ? { ...prev, DocDate: val } : prev))}
                      className="mt-1 px-3 py-2 border rounded-lg font-semibold"
                    />
                  </div>
                </div>

                <div>
                  <label className="font-bold text-slate-600">{L.partnerLabel}</label>
                  <input
                    type="text"
                    list="doc-sup-list"
                    value={docEditForm?.PartnerName || ''}
                    onChange={e => setDocEditForm(prev => (prev ? { ...prev, PartnerName: e.target.value } : prev))}
                    className="w-full mt-1 px-3 py-2 border rounded-lg bg-white font-semibold"
                  />
                  <datalist id="doc-sup-list">
                    {suppliers.map(s => <option key={s.id} value={s.name} />)}
                  </datalist>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-bold text-slate-600">{L.refNoLabel}</label>
                    <input
                      type="text"
                      value={docEditForm?.RefNo || ''}
                      onChange={e => setDocEditForm(prev => (prev ? { ...prev, RefNo: e.target.value } : prev))}
                      className="w-full mt-1 px-3 py-2 border rounded-lg bg-white"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-600">สกุลเงินตามบิล (Currency)</label>
                    <select
                      value={docEditForm?.OriginalCurrency || 'THB'}
                      onChange={e => {
                        const newCurr = e.target.value;
                        const defaultRate = newCurr === 'THB' ? 1 : newCurr === 'USD' ? 34.5 : newCurr === 'JPY' ? 0.23 : newCurr === 'EUR' ? 37.0 : 1;
                        setDocEditForm(prev => {
                          if (!prev) return prev;
                          const origAmt = Number(prev.OriginalAmount || prev.Amount || 0);
                          const thbAmt = newCurr === 'THB' ? origAmt : Math.round(origAmt * defaultRate * 100) / 100;
                          return {
                            ...prev,
                            OriginalCurrency: newCurr,
                            OriginalAmount: origAmt,
                            ExchangeRateUsed: defaultRate,
                            Currency: 'THB',
                            Amount: thbAmt
                          };
                        });
                      }}
                      className="w-full mt-1 px-3 py-2 border rounded-lg bg-white font-bold text-slate-800"
                    >
                      <option value="THB">THB (฿ บาท)</option>
                      <option value="USD">USD ($ ดอลลาร์สหรัฐ)</option>
                      <option value="JPY">JPY (¥ เยนญี่ปุ่น)</option>
                      <option value="EUR">EUR (€ ยูโร)</option>
                      <option value="SGD">SGD (S$ สิงคโปร์)</option>
                      <option value="CNY">CNY (¥ หยวนจีน)</option>
                      <option value="GBP">GBP (£ ปอนด์)</option>
                      {docEditForm?.OriginalCurrency && !['THB', 'USD', 'JPY', 'EUR', 'SGD', 'CNY', 'GBP'].includes(docEditForm.OriginalCurrency) && (
                        <option value={docEditForm.OriginalCurrency}>{docEditForm.OriginalCurrency}</option>
                      )}
                    </select>
                  </div>
                </div>

                {docEditForm?.OriginalCurrency && docEditForm.OriginalCurrency !== 'THB' ? (
                  <div className="p-3 rounded-xl bg-sky-50/90 border border-sky-200 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-extrabold text-sky-900">{L.fxBoxTitle}</span>
                      <span className="px-2 py-0.5 rounded bg-sky-200/80 text-sky-950 font-mono font-bold text-[10px]">
                        {docEditForm?.OriginalCurrency} {Number(docEditForm?.OriginalAmount || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ➔ ฿ {Number(docEditForm?.Amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="text-[11px] font-bold text-sky-800">{L.fxOrigLabel} ({docEditForm?.OriginalCurrency})</label>
                        <input
                          type="number"
                          step="0.01"
                          value={docEditForm?.OriginalAmount ?? 0}
                          onChange={e => {
                            const orig = Number(e.target.value);
                            setDocEditForm(prev => {
                              if (!prev) return prev;
                              const thb = Math.round(orig * (Number(prev.ExchangeRateUsed) || 1) * 100) / 100;
                              return { ...prev, OriginalAmount: orig, Amount: thb };
                            });
                          }}
                          className="w-full mt-1 px-2.5 py-1.5 border border-sky-300 rounded-lg bg-white font-bold text-slate-800"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-sky-800">{L.fxRateLabel}</label>
                        <input
                          type="number"
                          step="0.0001"
                          value={docEditForm?.ExchangeRateUsed ?? 1}
                          onChange={e => {
                            const rate = Number(e.target.value);
                            setDocEditForm(prev => {
                              if (!prev) return prev;
                              const thb = Math.round((Number(prev.OriginalAmount) || 0) * rate * 100) / 100;
                              return { ...prev, ExchangeRateUsed: rate, Amount: thb };
                            });
                          }}
                          className="w-full mt-1 px-2.5 py-1.5 border border-sky-300 rounded-lg bg-white font-bold text-sky-900"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-emerald-800">{L.fxThbLabel}</label>
                        <input
                          type="number"
                          step="0.01"
                          value={docEditForm?.Amount ?? 0}
                          onChange={e => setDocEditForm(prev => (prev ? { ...prev, Amount: Number(e.target.value) } : prev))}
                          className="w-full mt-1 px-2.5 py-1.5 border-2 border-emerald-500 rounded-lg bg-white font-black text-emerald-800"
                        />
                      </div>
                    </div>
                    <div className="text-[10.5px] text-sky-800/80">{L.fxApplyNote}</div>
                  </div>
                ) : (
                  <div>
                    <div className="flex items-center justify-between">
                      <label className="font-bold text-slate-600">{L.totalAmountLabel} (THB)</label>
                      <span className="text-[11px] font-extrabold text-emerald-700">
                        ฿ {Number(docEditForm?.Amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                    </div>
                    <input
                      type="number"
                      step="0.01"
                      value={docEditForm?.Amount ?? 0}
                      onChange={e => setDocEditForm(prev => (prev ? { ...prev, Amount: Number(e.target.value), OriginalAmount: Number(e.target.value) } : prev))}
                      className="w-full mt-1 px-3 py-2 border rounded-lg bg-white font-extrabold text-emerald-800"
                    />
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-bold text-slate-600">VAT (THB)</label>
                    <input
                      type="number"
                      step="0.01"
                      value={docEditForm?.VAT ?? 0}
                      onChange={e => setDocEditForm(prev => (prev ? { ...prev, VAT: Number(e.target.value) } : prev))}
                      className="w-full mt-1 px-3 py-2 border rounded-lg bg-white"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-600">WHT (THB)</label>
                    <input
                      type="number"
                      step="0.01"
                      value={docEditForm?.WHT ?? 0}
                      onChange={e => setDocEditForm(prev => (prev ? { ...prev, WHT: Number(e.target.value) } : prev))}
                      className="w-full mt-1 px-3 py-2 border rounded-lg bg-white"
                    />
                  </div>
                </div>

                <div className="rounded-xl bg-slate-50 border border-slate-200 overflow-hidden">
                  <div
                    onClick={() => setShowLineItems(prev => !prev)}
                    className="p-3 flex flex-wrap items-center justify-between gap-2 cursor-pointer hover:bg-slate-100/80 transition select-none"
                  >
                    <div className="flex items-center gap-2">
                      <ChevronDown className={`w-4 h-4 text-slate-600 transition-transform duration-200 ${showLineItems ? 'rotate-180' : ''}`} />
                      <span className="font-extrabold text-slate-800">
                        {L.itemsSecTitle} ({docItemsList.length})
                      </span>
                      {reReadingAi && (
                        <span className="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800 font-bold text-[10px] inline-flex items-center gap-1">
                          <Sparkles className="w-3 h-3 animate-spin" />
                          <span>AI...</span>
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5" onClick={e => e.stopPropagation()}>
                      {showLineItems && docItemsList.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            const sumItems = Math.round(docItemsList.reduce((s, x) => s + (Number(x.documentAmount) || 0), 0) * 100) / 100;
                            setDocEditForm(prev => (prev ? {
                              ...prev,
                              Amount: sumItems,
                              ItemSummary: docItemsList.map(x => x.itemName).filter(Boolean).join(', ')
                            } : prev));
                          }}
                          className="px-2 py-1 rounded bg-emerald-100 hover:bg-emerald-200 text-emerald-900 font-bold text-[10.5px]"
                        >
                          {L.itemsSumToHeaderBtn}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setShowLineItems(true);
                          setDocItemsList(prev => [
                            ...prev,
                            {
                              itemId: `${inspectingDoc.id}-${prev.length + 1}`,
                              productId: '',
                              itemName: '',
                              category: 'Office Supplies',
                              accountCode: '',
                              quantity: 1,
                              unitPrice: 0,
                              documentAmount: 0,
                              notes: '',
                              masterItemId: ''
                            }
                          ]);
                        }}
                        className="px-2.5 py-1 rounded bg-[#0D3A29] hover:bg-[#15523B] text-white font-bold text-[10.5px]"
                      >
                        {L.itemsAddBtn}
                      </button>
                    </div>
                  </div>

                  {showLineItems && (
                    <div className="p-3 pt-0 border-t border-slate-200/80 space-y-2 mt-1">
                      {docItemsList.length === 0 ? (
                        <div className="p-3 rounded-lg bg-white border border-dashed border-slate-300 text-[11px] text-slate-500 text-center">
                          {reReadingAi ? (
                            <span className="inline-flex items-center gap-1.5 font-bold text-indigo-700">
                              <Sparkles className="w-3.5 h-3.5 animate-spin" />
                              <span>🤖 AI กำลังดึงรายการสินค้าย่อยจากบิลให้อัตโนมัติ...</span>
                            </span>
                          ) : L.itemsEmptyHint}
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {docItemsList.map((it, idx) => (
                            <div key={idx} className="p-2.5 bg-white rounded-xl border border-slate-200 space-y-2 shadow-xs">
                              <div className="flex items-center gap-1.5">
                                <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-mono font-bold text-[10px] shrink-0">
                                  #{idx + 1}
                                </span>
                                <input
                                  type="text"
                                  value={it.itemName}
                                  placeholder="ชื่อสินค้าหลัก (สำหรับ MD_Item)..."
                                  onChange={e => setDocItemsList(prev => prev.map((rowItem, i) => i === idx ? { ...rowItem, itemName: e.target.value, masterItemId: '' } : rowItem))}
                                  className="flex-1 px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white font-bold text-slate-900 text-xs"
                                />
                                {it.masterItemId && it.masterItemId !== 'None' && (
                                  <span className="px-2 py-0.5 rounded bg-teal-50 text-teal-800 border border-teal-200 font-mono text-[10px] font-bold shrink-0">
                                    ✓ {it.masterItemId}
                                  </span>
                                )}
                                <button
                                  type="button"
                                  onClick={() => setDocItemsList(prev => prev.filter((_, i) => i !== idx))}
                                  className="p-1 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg font-bold shrink-0"
                                  title="ลบรายการ"
                                >
                                  ✕
                                </button>
                              </div>

                              <div className="grid grid-cols-12 gap-1.5 text-[11px]">
                                <div className="col-span-6">
                                  <input
                                    type="text"
                                    value={it.notes && it.notes !== 'None' ? it.notes : ''}
                                    placeholder="Notes / รุ่น / สเปก (เช่น 5 รีม/กล่อง)..."
                                    onChange={e => setDocItemsList(prev => prev.map((rowItem, i) => i === idx ? { ...rowItem, notes: e.target.value } : rowItem))}
                                    className="w-full px-2 py-1 border border-slate-200 rounded-lg bg-slate-50 text-slate-700"
                                  />
                                </div>
                                <div className="col-span-4">
                                  <input
                                    type="text"
                                    value={it.category && it.category !== 'None' ? it.category : ''}
                                    placeholder={L.itemsColCat}
                                    onChange={e => setDocItemsList(prev => prev.map((rowItem, i) => i === idx ? { ...rowItem, category: e.target.value } : rowItem))}
                                    className="w-full px-2 py-1 border border-slate-200 rounded-lg bg-white text-slate-700"
                                  />
                                </div>
                                <div className="col-span-2">
                                  <input
                                    type="text"
                                    value={it.accountCode && it.accountCode !== 'None' ? it.accountCode : ''}
                                    placeholder="Code"
                                    onChange={e => setDocItemsList(prev => prev.map((rowItem, i) => i === idx ? { ...rowItem, accountCode: e.target.value } : rowItem))}
                                    className="w-full px-1.5 py-1 border border-slate-200 rounded-lg bg-slate-50 text-slate-600 text-center"
                                  />
                                </div>
                              </div>

                              <div className="grid grid-cols-3 gap-2 pt-1 border-t border-slate-100 text-[11px]">
                                <div>
                                  <label className="text-[10px] font-bold text-slate-500 block">{L.itemsColQty}</label>
                                  <input
                                    type="number"
                                    step="1"
                                    value={it.quantity}
                                    onChange={e => {
                                      const q = Number(e.target.value) || 0;
                                      setDocItemsList(prev => prev.map((rowItem, i) => i === idx ? { ...rowItem, quantity: q, documentAmount: Math.round(q * (Number(rowItem.unitPrice) || 0) * 100) / 100 } : rowItem));
                                    }}
                                    className="w-full mt-0.5 px-2 py-1 border border-slate-200 rounded-lg text-right bg-white font-semibold"
                                  />
                                </div>
                                <div>
                                  <label className="text-[10px] font-bold text-slate-500 block">{L.itemsColPrice}</label>
                                  <input
                                    type="number"
                                    step="0.01"
                                    value={it.unitPrice}
                                    onChange={e => {
                                      const up = Number(e.target.value) || 0;
                                      setDocItemsList(prev => prev.map((rowItem, i) => i === idx ? { ...rowItem, unitPrice: up, documentAmount: Math.round((Number(rowItem.quantity) || 1) * up * 100) / 100 } : rowItem));
                                    }}
                                    className="w-full mt-0.5 px-2 py-1 border border-slate-200 rounded-lg text-right bg-white font-semibold"
                                  />
                                </div>
                                <div>
                                  <label className="text-[10px] font-bold text-emerald-800 block">{L.itemsColAmt} (THB)</label>
                                  <input
                                    type="number"
                                    step="0.01"
                                    value={it.documentAmount}
                                    onChange={e => {
                                      const da = Number(e.target.value) || 0;
                                      setDocItemsList(prev => prev.map((rowItem, i) => i === idx ? { ...rowItem, documentAmount: da } : rowItem));
                                    }}
                                    className="w-full mt-0.5 px-2 py-1 border border-emerald-300 rounded-lg text-right font-extrabold text-emerald-800 bg-emerald-50/40"
                                  />
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div>
                  <label className="font-bold text-slate-600">{L.summaryLabel}</label>
                  <textarea
                    rows={2}
                    value={docEditForm?.ItemSummary || ''}
                    onChange={e => setDocEditForm(prev => (prev ? { ...prev, ItemSummary: e.target.value } : prev))}
                    className="w-full mt-1 px-3 py-2 border rounded-lg bg-white"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t">
                  <button
                    type="button"
                    onClick={() => { setInspectingDoc(null); setDocEditForm(null); }}
                    className="px-3.5 py-2 rounded-xl border border-slate-300 font-bold hover:bg-slate-50"
                  >
                    {L.cancelBtn}
                  </button>

                  <div className="flex flex-wrap gap-2">
                    {(inspectingDoc.track === 'COMPANY' || inspectingDoc.track === 'PETTY_CASH') && !inspectingDoc.expenseId && (
                      <button
                        type="button"
                        onClick={() => {
                          const target = inspectingDoc;
                          setInspectingDoc(null);
                          setDocEditForm(null);
                          setQuickPaidTarget({ item: target, mode: 'document' });
                        }}
                        className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold inline-flex items-center gap-1"
                      >
                        <Zap className="w-3.5 h-3.5 text-emerald-300" />
                        <span>{L.createPaidBtn}</span>
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={confirmingDoc}
                      onClick={handleConfirmDocument}
                      className="px-5 py-2 rounded-xl bg-[#0D3A29] hover:bg-[#15523B] text-white font-extrabold inline-flex items-center gap-1.5 shadow-sm disabled:opacity-50"
                    >
                      <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                      <span>{confirmingDoc ? L.saving : (inspectingDoc.status === 'Pending' ? L.confirmDocBtn : L.saveChangesBtn)}</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </Modal>
        )}

        {quickPaidTarget && (
          <QuickPaidExpenseModal
            sourceItem={quickPaidTarget.item}
            mode={quickPaidTarget.mode}
            onClose={() => setQuickPaidTarget(null)}
          />
        )}
      </div>
    );
  }

  // 2. ADMIN SETTLEMENTS
  if (activeMenu === 'settlements') {
    const isApprovedStatus = (st) => String(st || '').toLowerCase().includes('approved');
    const isPaidStatus = (st) => String(st || '').toLowerCase() === 'paid';
    const isSubmittedStatus = (st) => String(st || '').toLowerCase() === 'submitted';

    const submittedList = settlements.filter(s => isSubmittedStatus(s.status));
    const approvedList = settlements.filter(s => isApprovedStatus(s.status));
    const paidList = settlements.filter(s => isPaidStatus(s.status));

    const sumSet = (arr) => arr.reduce((sum, x) => sum + Number(x.totalAmount || 0), 0);

    const summaryCards = [
      {
        key: 'ALL',
        label: lang === 'EN' ? 'All Claims' : lang === 'JP' ? '全申請' : 'ใบเบิกทั้งหมด',
        amount: `THB ${sumSet(settlements).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
        subText: `${settlements.length} ${L.unitItems}`,
        amountClass: 'text-[#0D3A29]',
        iconBg: 'bg-[#0D3A29] text-white',
        Icon: Wallet
      },
      {
        key: 'SUBMITTED',
        label: lang === 'EN' ? 'Submitted' : lang === 'JP' ? '承認待ち' : 'รออนุมัติ',
        amount: `THB ${sumSet(submittedList).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
        subText: `Submitted (${submittedList.length})`,
        amountClass: 'text-amber-700',
        iconBg: 'bg-amber-100 text-amber-800',
        Icon: Inbox
      },
      {
        key: 'APPROVED',
        label: lang === 'EN' ? 'Waiting Payment' : lang === 'JP' ? '振込待ち' : 'รอโอนเงิน',
        amount: `THB ${sumSet(approvedList).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
        subText: `Approved (${approvedList.length})`,
        amountClass: 'text-sky-700',
        iconBg: 'bg-sky-100 text-sky-800',
        Icon: CreditCard
      },
      {
        key: 'PAID',
        label: lang === 'EN' ? 'Paid' : lang === 'JP' ? '支払済' : 'โอนเงินแล้ว',
        amount: `THB ${sumSet(paidList).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
        subText: `Paid (${paidList.length})`,
        amountClass: 'text-emerald-700',
        iconBg: 'bg-emerald-100 text-emerald-800',
        Icon: CheckCircle2
      }
    ];

    const filteredSettlements = settlements.filter(s => {
      if (setStatusFilter === 'SUBMITTED' && !isSubmittedStatus(s.status)) return false;
      if (setStatusFilter === 'APPROVED' && !isApprovedStatus(s.status)) return false;
      if (setStatusFilter === 'PAID' && !isPaidStatus(s.status)) return false;
      const q = setSearch.trim().toLowerCase();
      if (q) {
        const hay = [s.id, s.staff, s.submittedOn, s.status].join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return (
      <div className="space-y-3.5">
        {/* Compact Summary Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {summaryCards.map((card) => {
            const active = setStatusFilter === card.key;
            return (
              <button
                key={card.key}
                type="button"
                onClick={() => setSetStatusFilter(active && card.key !== 'ALL' ? 'ALL' : card.key)}
                className={`text-left rounded-xl bg-white px-3.5 py-2.5 border transition-all flex items-center justify-between gap-2 ${
                  active
                    ? 'border-[#0D3A29] ring-1 ring-[#0D3A29] shadow-sm'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-[11px] font-medium text-slate-500 truncate">{card.label}</div>
                  <div className={`text-lg font-bold leading-tight mt-0.5 truncate ${card.amountClass}`}>{card.amount}</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">{card.subText}</div>
                </div>
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${card.iconBg}`}>
                  <card.Icon className="w-4 h-4" />
                </div>
              </button>
            );
          })}
        </div>

        {/* Filter & Search Toolbar */}
        <div className="bg-white border border-slate-200 rounded-xl px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { key: 'ALL', label: `All (${settlements.length})` },
              { key: 'SUBMITTED', label: `Submitted (${submittedList.length})` },
              { key: 'APPROVED', label: `Approved (${approvedList.length})` },
              { key: 'PAID', label: `Paid (${paidList.length})` }
            ].map(pill => (
              <button
                key={pill.key}
                type="button"
                onClick={() => setSetStatusFilter(pill.key)}
                className={`px-3 py-1 rounded-lg font-bold transition ${
                  setStatusFilter === pill.key
                    ? 'bg-[#0D3A29] text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {pill.label}
              </button>
            ))}
          </div>

          <input
            type="search"
            placeholder="🔍 ค้นหาเลข SET-..., ชื่อพนักงาน..."
            value={setSearch}
            onChange={e => setSetSearch(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-slate-300 bg-slate-50 focus:bg-white focus:border-[#0D3A29] focus:outline-none min-w-[220px]"
          />
        </div>

        <DataTable
          data={filteredSettlements}
          columns={[
            {
              header: t.colSettlementNo,
              nowrap: true,
              render: s => (
                <div>
                  <div className="font-bold text-[#0D3A29] font-mono">{s.id}</div>
                  <div className="text-[10.5px] text-slate-400">
                    {(s.receiptIds || []).length} {lang === 'EN' ? 'receipts' : lang === 'JP' ? '件' : 'ใบเสร็จ'}
                  </div>
                </div>
              )
            },
            {
              header: lang === 'EN' ? 'APPLICANT / STAFF' : lang === 'JP' ? '申請者' : 'ผู้ขอเบิก / พนักงาน',
              nowrap: true,
              render: s => {
                const name = String(s.staff || '—');
                const initial = name.replace(/[^a-zA-Zก-๙]/g, '').slice(0, 2).toUpperCase() || 'ST';
                return (
                  <div className="flex items-center gap-2">
                    <span className="w-7 h-7 rounded-full bg-emerald-100 text-emerald-900 font-extrabold text-[10px] flex items-center justify-center shrink-0">
                      {initial}
                    </span>
                    <span className="font-semibold text-slate-800">{name}</span>
                  </div>
                );
              }
            },
            { header: t.colSubmittedOn, nowrap: true, render: s => formatDateYMD(s.submittedOn) },
            {
              header: t.colTotalReimburse,
              align: 'right',
              nowrap: true,
              render: s => (
                <span className="font-extrabold text-slate-900">
                  THB {Number(s.totalAmount || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              )
            },
            { header: t.colStatus, nowrap: true, render: s => <StatusBadge status={s.status} /> },
            {
              header: t.colActions,
              align: 'right',
              nowrap: true,
              render: s => (
                <div className="flex justify-end gap-1.5">
                  {s.paymentSlipUrl && (
                    <a
                      href={s.paymentSlipUrl}
                      target="_blank"
                      rel="noreferrer"
                      onClick={ev => ev.stopPropagation()}
                      className="px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold inline-flex items-center gap-1"
                    >
                      <span>{lang === 'EN' ? 'Slip' : 'สลิป'}</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                  {isSubmittedStatus(s.status) ? (
                    <button
                      onClick={() => { setViewingSet(s); setSelectedSetDocIdx(0); setSettlementDocSearch(''); }}
                      className="px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold"
                    >
                      {t.approve} →
                    </button>
                  ) : (
                    <button
                      onClick={() => { setViewingSet(s); setSelectedSetDocIdx(0); setSettlementDocSearch(''); }}
                      className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold"
                    >
                      {t.btnView}
                    </button>
                  )}
                </div>
              )
            }
          ]}
        />

        {viewingSet && (() => {
          const allSetDocs = documents.filter(d => (viewingSet.receiptIds || []).includes(d.id));
          const qSet = settlementDocSearch.trim().toLowerCase();
          const filteredSetDocs = qSet
            ? allSetDocs.filter(d => [d.id, d.supplier, d.description, d.receiptDate, d.fileName].join(' ').toLowerCase().includes(qSet))
            : allSetDocs;
          const safeIdx = Math.min(Math.max(selectedSetDocIdx, 0), Math.max(filteredSetDocs.length - 1, 0));
          const activeSetDoc = filteredSetDocs[safeIdx] || null;
          const setDocUrl = activeSetDoc?.fileUrl || '';
          const setDocEmbedUrl = setDocUrl.includes('/file/d/') ? setDocUrl.replace(/\/view.*$/, '/preview') : setDocUrl;

          return (
            <Modal title={`${t.settlements}: ${viewingSet.id}`} onClose={() => setViewingSet(null)} maxWidth="max-w-5xl">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 text-xs">
                {/* ฝั่งซ้าย: สรุป + ค้นหา + รายการบิลแบบกระชับ */}
                <div className="md:col-span-5 flex flex-col gap-2.5 max-h-[75vh]">
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between gap-2 shrink-0">
                    <div className="min-w-0">
                      <div className="font-extrabold text-slate-900 truncate">{viewingSet.staff}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1.5 flex-wrap">
                        <span>{allSetDocs.length} รายการ</span>
                        <span>·</span>
                        <StatusBadge status={viewingSet.status} />
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-[10px] text-slate-500">ยอดเบิกรวม</div>
                      <div className="font-black text-sm text-[#0D3A29]">
                        ฿ {Number(viewingSet.totalAmount || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </div>
                    </div>
                  </div>

                  {viewingSet.paymentSlipUrl && (
                    <a
                      href={viewingSet.paymentSlipUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-900 font-bold flex items-center justify-between shrink-0"
                    >
                      <span>✓ สลิปโอนเงินคืน ({viewingSet.paidDate ? formatDateYMD(viewingSet.paidDate) : 'Paid'})</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}

                  <input
                    type="search"
                    placeholder="🔍 ค้นหาร้านค้า, รายละเอียด, วันที่..."
                    value={settlementDocSearch}
                    onChange={e => { setSettlementDocSearch(e.target.value); setSelectedSetDocIdx(0); }}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white focus:border-[#0D3A29] focus:outline-none shrink-0"
                  />

                  <div className="flex-1 overflow-y-auto space-y-1.5 pr-1 min-h-[260px]">
                    {filteredSetDocs.length === 0 ? (
                      <div className="p-6 text-center text-slate-400 border border-dashed rounded-xl">ไม่พบรายการที่ค้นหา</div>
                    ) : filteredSetDocs.map((d, idx) => {
                      const isActive = activeSetDoc && activeSetDoc.id === d.id;
                      return (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() => setSelectedSetDocIdx(idx)}
                          className={`w-full text-left p-2.5 rounded-xl border transition flex items-center justify-between gap-2 ${
                            isActive
                              ? 'bg-emerald-50 border-emerald-500 shadow-xs'
                              : 'bg-white border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          <div className="min-w-0 flex items-start gap-2">
                            <span className={`px-1.5 py-0.5 rounded font-mono text-[10px] font-bold shrink-0 ${
                              isActive ? 'bg-[#0D3A29] text-white' : 'bg-slate-100 text-slate-600'
                            }`}>
                              #{idx + 1}
                            </span>
                            <div className="min-w-0">
                              <div className="font-bold text-slate-900 truncate">{d.supplier || '—'}</div>
                              <div className="text-[11px] text-slate-500 truncate">
                                {formatDateYMD(d.receiptDate)}{d.description ? ` · ${d.description}` : ''}
                              </div>
                            </div>
                          </div>
                          <div className="font-extrabold text-slate-900 shrink-0 whitespace-nowrap">
                            ฿ {Number(d.amountThb || d.amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {viewingSet.status === 'Submitted' ? (
                    <div className="space-y-2 pt-2.5 border-t border-slate-200 shrink-0">
                      <div className="flex gap-2">
                        <input
                          type="text"
                          placeholder="เหตุผลที่ส่งกลับ (ถ้ามี)..."
                          value={returnReason}
                          onChange={e => setReturnReason(e.target.value)}
                          className="flex-1 px-3 py-1.5 border rounded-lg"
                        />
                        <button
                          onClick={() => { returnSettlement(viewingSet, returnReason); setViewingSet(null); }}
                          className="px-3 py-1.5 bg-rose-100 text-rose-800 rounded-lg font-bold shrink-0"
                        >
                          {t.returnBtn}
                        </button>
                      </div>
                      <button
                        onClick={() => { approveSettlement(viewingSet); setViewingSet(null); }}
                        className="w-full py-2.5 bg-[#0F4C3A] hover:bg-[#15604A] text-white rounded-xl font-bold"
                      >
                        ✓ {t.approve}
                      </button>
                    </div>
                  ) : (
                    <div className="pt-2 border-t border-slate-200 flex justify-end shrink-0">
                      <button
                        onClick={() => setViewingSet(null)}
                        className="px-4 py-2 rounded-xl border border-slate-300 font-bold hover:bg-slate-50"
                      >
                        ปิด
                      </button>
                    </div>
                  )}
                </div>

                {/* ฝั่งขวา: พรีวิวรูปบิล + ปุ่มก่อนหน้า/ถัดไป */}
                <div className="md:col-span-7 bg-slate-50 border border-slate-200 rounded-xl overflow-hidden flex flex-col min-h-[460px] max-h-[75vh]">
                  <div className="px-3.5 py-2.5 bg-slate-100 border-b border-slate-200 flex items-center justify-between gap-2 shrink-0">
                    <div className="min-w-0">
                      <div className="font-bold text-slate-800 truncate">
                        {activeSetDoc ? `#${safeIdx + 1} · ${activeSetDoc.supplier || activeSetDoc.fileName}` : 'ไม่มีเอกสาร'}
                      </div>
                      {activeSetDoc && (
                        <div className="text-[11px] text-slate-500 truncate">
                          {formatDateYMD(activeSetDoc.receiptDate)} · ยอด ฿ {Number(activeSetDoc.amountThb || activeSetDoc.amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {setDocUrl && (
                        <a
                          href={setDocUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="px-2.5 py-1 rounded-lg bg-white border border-slate-300 hover:bg-slate-50 text-emerald-700 font-bold inline-flex items-center gap-1"
                        >
                          <span>เปิดแท็บใหม่</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </div>

                  {setDocEmbedUrl ? (
                    <iframe
                      key={activeSetDoc?.id}
                      src={setDocEmbedUrl}
                      title={activeSetDoc?.fileName || 'Receipt Preview'}
                      className="w-full flex-1 min-h-[360px] border-0 bg-white"
                    />
                  ) : (
                    <div className="flex-1 flex flex-col items-center justify-center text-slate-400 p-6 gap-2">
                      <Wallet className="w-10 h-10 opacity-30" />
                      <div className="font-bold text-slate-500">รายการนี้ไม่มีลิงก์รูปภาพบิล</div>
                    </div>
                  )}

                  {filteredSetDocs.length > 1 && (
                    <div className="px-3.5 py-2 bg-white border-t border-slate-200 flex items-center justify-between shrink-0">
                      <button
                        type="button"
                        disabled={safeIdx <= 0}
                        onClick={() => setSelectedSetDocIdx(Math.max(safeIdx - 1, 0))}
                        className="px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-50 font-bold disabled:opacity-40"
                      >
                        ← ก่อนหน้า
                      </button>
                      <span className="font-bold text-slate-600">
                        ใบที่ {safeIdx + 1} / {filteredSetDocs.length}
                      </span>
                      <button
                        type="button"
                        disabled={safeIdx >= filteredSetDocs.length - 1}
                        onClick={() => setSelectedSetDocIdx(Math.min(safeIdx + 1, filteredSetDocs.length - 1))}
                        className="px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-50 font-bold disabled:opacity-40"
                      >
                        ถัดไป →
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </Modal>
          );
        })()}
      </div>
    );
  }

  // 2.5 ALL STAFF EXPENSES (ค่าใช้จ่ายพนักงานทั้งหมด)
  if (activeMenu === 'all-staff-expenses') {
    const allStaffDocs = documents.filter(d => d.track === 'STAFF');
    const filteredStaffDocs = allStaffDocs.filter(d => {
      if (staffExpStatusFilter !== 'ALL' && d.status !== staffExpStatusFilter) return false;
      const q = staffExpSearch.trim().toLowerCase();
      if (q) {
        const hay = [d.id, d.staffName, d.supplier, d.description, d.receiptDate, d.expenseId].join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const totalStaffAmt = filteredStaffDocs.reduce((s, d) => s + Number(d.amountThb || d.amount || 0), 0);

    return (
      <div className="space-y-4">

        <div className="bg-white border border-slate-200 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-extrabold text-sm text-slate-900">
              {t.allStaffExpenses || 'ค่าใช้จ่ายพนักงานทั้งหมด'} ({filteredStaffDocs.length} {L.unitItems})
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-purple-100 text-purple-800 font-extrabold">
              ฿ {totalStaffAmt.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={staffExpStatusFilter}
              onChange={e => setStaffExpStatusFilter(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white font-semibold"
            >
              <option value="ALL">ทุกสถานะ ({allStaffDocs.length})</option>
              <option value="Pending">Pending ({allStaffDocs.filter(d => d.status === 'Pending').length})</option>
              <option value="Confirmed">Confirmed ({allStaffDocs.filter(d => d.status === 'Confirmed').length})</option>
              <option value="Submitted">Submitted ({allStaffDocs.filter(d => d.status === 'Submitted').length})</option>
              <option value="Approved">Approved ({allStaffDocs.filter(d => d.status === 'Approved').length})</option>
            </select>
            <input
              type="search"
              placeholder="🔍 ค้นหาชื่อพนักงาน, ร้านค้า, รายละเอียด..."
              value={staffExpSearch}
              onChange={e => setStaffExpSearch(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-slate-300 bg-slate-50 focus:bg-white min-w-[230px]"
            />
          </div>
        </div>

        <DataTable
          data={filteredStaffDocs}
          columns={[
            { header: t.staffSection || 'พนักงาน', render: d => <span className="font-bold text-slate-900">{d.staffName || '—'}</span>, nowrap: true },
            { header: t.colReceiptDate || 'วันที่ใบเสร็จ', nowrap: true, render: d => formatDateYMD(d.receiptDate) },
            { header: t.colSupplier || 'คู่ค้า', accessor: 'supplier' },
            { header: t.colDescription || 'รายละเอียด', accessor: 'description' },
            { header: t.colAmountThb || 'จำนวนเงิน (THB)', align: 'right', nowrap: true, render: d => <span className="font-extrabold">THB {Number(d.amountThb || d.amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}</span> },
            { header: t.colStatus || 'สถานะ', nowrap: true, render: d => <StatusBadge status={d.status} /> },
            {
              header: 'หลักฐาน',
              align: 'center',
              nowrap: true,
              render: d => d.fileUrl ? (
                <a href={d.fileUrl} target="_blank" rel="noreferrer" className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold inline-flex items-center gap-1">
                  <span>ดูไฟล์</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              ) : '—'
            }
          ]}
        />
      </div>
    );
  }

  // 3. COMPANY EXPENSES
  if (activeMenu === 'company-expenses') {
    const editingExp = enrichedExpenses.find(e => e.id === editingExpId);
    const activeDoc = documents.find(d => d.id === activeDocId);

    if (creatingFromDoc || creatingDirect) {
      return (
        <CompanyExpenseForm
          t={t}
          L={L}
          sourceDoc={creatingFromDoc}
          initialTemplate={selectedTemplate}
          suppliers={suppliers}
          templates={templates}
          onCancel={() => { setCreatingFromDoc(null); setCreatingDirect(false); setSelectedTemplate(null); }}
          onSave={data => {
            saveCompanyExpense(data, creatingFromDoc);
            setCreatingFromDoc(null);
            setCreatingDirect(false);
            setSelectedTemplate(null);
            setActiveDocId(null);
            setShowAiInbox(false);
          }}
        />
      );
    }

    if (activeDoc) {
      const rankedExpenses = enrichedExpenses.filter(e => e.originType === 'COMPANY_DIRECT').map(exp => {
        const firstWord = String(activeDoc.supplier || '').split(' ')[0].toLowerCase();
        const matchSupplier = firstWord.length >= 2 && exp.supplier.toLowerCase().includes(firstWord);
        const matchTax = Boolean(activeDoc.taxId && exp.taxId && activeDoc.taxId === exp.taxId);
        const matchAmount = Math.abs(Number(exp.grossAmount || 0) - Number(activeDoc.amountThb || 0)) < 1;
        return { ...exp, isExactMatch: (matchTax || matchSupplier) && matchAmount };
      }).sort((a, b) => (b.isExactMatch ? 1 : 0) - (a.isExactMatch ? 1 : 0));

      const hasExactMatch = rankedExpenses.some(e => e.isExactMatch);

      return (
        <div className="space-y-4">
          <div className="bg-white p-4 rounded-xl border flex flex-wrap items-center justify-between gap-2">
            <button onClick={() => setActiveDocId(null)} className="px-3 py-1.5 rounded-lg border text-xs font-semibold">← {t.companyExpenses}</button>
            <div className="flex items-center gap-2">
              <span className="font-bold font-mono">{activeDoc.id}</span>
              <StatusBadge status={activeDoc.status} />
              <button
                type="button"
                onClick={() => setQuickPaidTarget({ item: activeDoc, mode: 'document' })}
                className="px-3.5 py-1.5 rounded-lg bg-[#0D3A29] hover:bg-[#14523B] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm"
              >
                <Zap className="w-3.5 h-3.5 text-emerald-300" />
                <span>{L.createPaidBtn}</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 bg-white rounded-xl border p-5 space-y-3 h-fit">
              <div className="flex justify-between items-center">
                <span className="font-bold text-sm">AI Drive ({activeDoc.docType})</span>
                <span className="text-xs px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded-full font-bold">Confirmed</span>
              </div>
              <div className="p-5 bg-slate-50 border-2 border-dashed rounded-xl space-y-2 text-xs">
                <div className="font-bold text-base text-slate-900">{activeDoc.supplier || '—'}</div>
                <div className="text-slate-500">{activeDoc.invoiceNo || activeDoc.id} · {formatDateYMD(activeDoc.receiptDate)}</div>
                <div className="p-2.5 bg-white rounded border text-slate-700">{activeDoc.description || '—'}</div>
                <div className="font-bold text-emerald-700 text-lg pt-2 border-t flex justify-between">
                  <span>{t.colNetAmount}</span>
                  <span>THB {Number(activeDoc.amountThb || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 bg-white rounded-xl border p-5 space-y-4">
              <div className="text-sm font-bold text-slate-900">Many-to-One (∞:1) Matching & Quick Close</div>

              <div className={`p-4 rounded-xl border-2 space-y-3 ${hasExactMatch ? 'border-emerald-500 bg-emerald-50/30' : 'border-slate-200'}`}>
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs text-slate-900 flex items-center gap-1.5">
                    <Link2 className="w-4 h-4 text-emerald-700" />
                    <span>1. TD_Expense Matching</span>
                  </span>
                  {hasExactMatch && <span className="px-2 py-0.5 bg-emerald-600 text-white text-[10px] font-bold rounded-full">100% Match</span>}
                </div>
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {rankedExpenses.map(exp => (
                    <div key={exp.id} className="p-3 bg-white border rounded-lg flex justify-between items-center text-xs">
                      <div>
                        <div className="font-bold">{exp.title}</div>
                        <div className="text-slate-500">{exp.shortId} · {exp.supplier} · THB {Number(exp.grossAmount || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
                      </div>
                      <button
                        onClick={() => {
                          linkDocToExpense(activeDoc, exp);
                          setActiveDocId(null);
                          setShowAiInbox(false);
                        }}
                        className="px-3 py-1.5 bg-[#0F4C3A] hover:bg-[#14634C] text-white rounded-lg font-bold shrink-0"
                      >
                        Link →
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-4 rounded-xl border-2 border-slate-200 flex items-center justify-between gap-3">
                <div className="font-bold text-xs text-slate-900 flex items-center gap-1.5">
                  <PlusCircle className="w-4 h-4" />
                  <span>2. {L.createCeBtn}</span>
                </div>
                <button onClick={() => setCreatingFromDoc(activeDoc)} className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-bold shrink-0">
                  {t.addExpenseDirectBtn} →
                </button>
              </div>

              <div className="p-4 rounded-xl border-2 border-emerald-600 bg-emerald-50/70 flex flex-wrap items-center justify-between gap-3">
                <div className="font-bold text-xs text-emerald-950 flex items-center gap-1.5">
                  <Zap className="w-4 h-4 text-emerald-700" />
                  <span>3. {L.createPaidBtn}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setQuickPaidTarget({ item: activeDoc, mode: 'document' })}
                  className="px-4 py-2.5 bg-[#0D3A29] hover:bg-[#15523B] text-white rounded-lg text-xs font-bold shrink-0 shadow-sm"
                >
                  ⚡ {L.createPaidBtn}
                </button>
              </div>
            </div>
          </div>

          {quickPaidTarget && (
            <QuickPaidExpenseModal
              sourceItem={quickPaidTarget.item}
              mode={quickPaidTarget.mode}
              onClose={() => {
                setQuickPaidTarget(null);
                setActiveDocId(null);
                setShowAiInbox(false);
              }}
            />
          )}
        </div>
      );
    }

    if (editingExp) {
      const attachedDocs = documents.filter(
        d => (editingExp.relatedDocIds || []).includes(d.id) || d.expenseId === editingExp.id
      );

      const bundlePreviewList = editingExp.originType === 'STAFF_REIMBURSEMENT' && attachedDocs.length > 0
        ? attachedDocs.map((doc, idx) => ({
            key: doc.id || idx,
            badgeCode: `#${idx + 1} ${doc.docType || 'REC'}`,
            badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
            title: doc.supplier || doc.description || doc.fileName || doc.id,
            subtitle: `${doc.id} · วันที่ ${formatDateYMD(doc.receiptDate)} · ยอด ฿${Number(doc.amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}`,
            url: doc.fileUrl || '',
            date: doc.receiptDate || '',
            memo: doc.description || doc.supplier || '',
            typeDetail: doc.category || doc.docType || '',
            amount: doc.amountThb || doc.amount || ''
          }))
        : (editingExp.bundleBadges || []).map((b, idx) => {
            const fullDoc = attachedDocs.find(d => d.id === b.label || d.fileUrl === b.url);
            return {
              key: `${b.code}-${idx}`,
              badgeCode: b.source === 'AI' ? `🤖 ${b.code}` : b.code,
              badgeClass: BADGE_COLORS[b.code] || 'bg-slate-100 text-slate-700 border-slate-200',
              title: fullDoc ? `${fullDoc.supplier || fullDoc.fileName} (${fullDoc.id})` : b.label,
              subtitle: fullDoc
                ? `วันที่ ${formatDateYMD(fullDoc.receiptDate)} · ยอด ฿${Number(fullDoc.amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}`
                : '',
              url: b.url || fullDoc?.fileUrl || '',
              date: fullDoc?.receiptDate || editingExp.docDate || '',
              memo: fullDoc?.description || fullDoc?.supplier || editingExp.title || '',
              typeDetail: fullDoc?.category || fullDoc?.docType || b.code || '',
              amount: fullDoc?.amountThb || fullDoc?.amount || editingExp.grossAmount || ''
            };
          });

      const safeExpDocIdx = Math.min(Math.max(selectedExpDocIdx, 0), Math.max(bundlePreviewList.length - 1, 0));
      const activeExpPreviewDoc = bundlePreviewList[safeExpDocIdx] || null;
      const expDocUrl = activeExpPreviewDoc?.url || '';
      const expDocEmbedUrl = expDocUrl.includes('/file/d/') ? expDocUrl.replace(/\/view.*$/, '/preview') : expDocUrl;

      const candidateDocs = unmatchedCompanyDocs
        .map(doc => {
          const firstWord = String(doc.supplier || '').split(' ')[0].toLowerCase();
          const matchSupplier = firstWord.length >= 2 && String(editingExp.supplier || '').toLowerCase().includes(firstWord);
          const matchTax = Boolean(doc.taxId && editingExp.taxId && doc.taxId === editingExp.taxId);
          const matchAmount = Math.abs(Number(doc.amountThb || doc.amount || 0) - Number(editingExp.grossAmount || 0)) < 1;
          return { ...doc, isRecommended: (matchTax || matchSupplier) && matchAmount };
        })
        .sort((a, b) => (b.isRecommended ? 1 : 0) - (a.isRecommended ? 1 : 0));

      return (
        <div className="space-y-4 max-w-5xl mx-auto">
          <div className="bg-white p-4 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-3 shadow-sm">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setEditingExpId(null)}
                className="px-3.5 py-1.5 border border-slate-300 rounded-lg text-xs font-bold hover:bg-slate-50"
              >
                ← {L.backToListBtn}
              </button>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-extrabold text-base text-[#0D3A29]">{editingExp.shortId}</span>
                  <span className="text-slate-400">·</span>
                  <span className="font-bold text-slate-900">{editingExp.supplier}</span>
                </div>
                <div className="text-xs text-slate-500">{editingExp.docDate || '—'} · {editingExp.category}</div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <StatusBadge status={editingExp.status} />
              {editingExp.originType === 'COMPANY_DIRECT' && editingExp.status !== 'Paid' && (
                <button
                  onClick={() => {
                    const target = editingExp;
                    setEditingExpId(null);
                    setActiveMenu('payments');
                    openPaymentDetail(target);
                  }}
                  className="px-3.5 py-1.5 rounded-lg bg-[#0D3A29] hover:bg-[#15523B] text-white text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{L.sendPayBtn}</span>
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-5 bg-white p-5 rounded-xl border border-slate-200 space-y-4 h-fit">
              <div className="font-extrabold text-sm text-slate-900 border-b pb-2.5">
                ข้อมูลรายการค่าใช้จ่าย (Expense Details)
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="font-bold text-slate-600">{t.colExpenseTitle}</label>
                  <input
                    type="text"
                    value={editingExp.title}
                    onChange={e => setExpenses(prev => prev.map(x => x.id === editingExp.id ? { ...x, title: e.target.value } : x))}
                    className="w-full mt-1 px-3 py-2 border rounded-lg font-semibold"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-bold text-slate-600">{t.colNetAmount} (THB)</label>
                    <input
                      type="number"
                      step="0.01"
                      value={editingExp.grossAmount}
                      onChange={e => {
                        const g = Number(e.target.value);
                        setExpenses(prev => prev.map(x => x.id === editingExp.id ? { ...x, grossAmount: g, netPayable: g - (x.whtAmount || 0) } : x));
                      }}
                      className="w-full mt-1 px-3 py-2 border rounded-lg font-extrabold text-emerald-800"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-600">WHT (THB)</label>
                    <input
                      type="number"
                      step="0.01"
                      value={editingExp.whtAmount || 0}
                      readOnly
                      className="w-full mt-1 px-3 py-2 border rounded-lg bg-slate-50 text-slate-600"
                    />
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border flex justify-between items-center">
                  <span className="font-bold text-slate-600">{t.colNetPayable}:</span>
                  <span className="text-base font-black text-[#0D3A29]">
                    ฿ {Number(editingExp.netPayable || editingExp.grossAmount || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </span>
                </div>
              </div>

              <button
                onClick={() => { setEditingExpId(null); notify('บันทึกการแก้ไขแล้ว'); }}
                className="w-full py-2.5 bg-[#0F4C3A] hover:bg-[#15604A] text-white rounded-xl text-xs font-bold"
              >
                ✓ {L.saveChangesBtn}
              </button>
            </div>

            <div className="lg:col-span-7 space-y-4">
              <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-3">
                <div className="flex items-center justify-between border-b pb-2.5">
                  <span className="font-extrabold text-sm text-slate-900">
                    📎 ชุดเอกสารที่จับคู่แล้ว ({bundlePreviewList.length} {L.unitSheets})
                  </span>
                  {bundlePreviewList.length > 0 && (
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold">
                      {L.aiMatchedNote}
                    </span>
                  )}
                </div>

                {bundlePreviewList.length === 0 ? (
                  <div className="p-6 rounded-xl bg-amber-50/70 border border-amber-200 text-center text-xs text-amber-900 space-y-1">
                    <div className="font-bold">{L.noBundleNote}</div>
                    <div>เลือกเอกสารจากรายการด้านล่างเพื่อจับคู่เข้าชุดนี้ได้เลย</div>
                  </div>
                ) : (
                  <div className="space-y-3 text-xs">
                    <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                      {bundlePreviewList.map((item, idx) => {
                        const isActive = safeExpDocIdx === idx;
                        return (
                          <div
                            key={item.key}
                            onClick={() => setSelectedExpDocIdx(idx)}
                            className={`p-3 rounded-xl border flex items-center justify-between gap-3 cursor-pointer transition ${
                              isActive
                                ? 'border-emerald-500 bg-emerald-50/70 ring-1 ring-emerald-500/40 shadow-xs'
                                : 'border-slate-200 bg-slate-50/60 hover:bg-slate-50 hover:border-slate-300'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className={`px-2 py-0.5 rounded border text-[10px] font-extrabold shrink-0 ${item.badgeClass}`}>
                                  {item.badgeCode}
                                </span>
                                <span className="font-bold text-slate-900 truncate">
                                  {item.title}
                                </span>
                              </div>
                              {item.subtitle && (
                                <div className="text-[11px] text-slate-500 mt-1">
                                  {item.subtitle}
                                </div>
                              )}
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              {item.url && (
                                <a
                                  href={item.url}
                                  target="_blank"
                                  rel="noreferrer"
                                  onClick={ev => ev.stopPropagation()}
                                  className="px-3 py-1.5 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-emerald-800 font-bold inline-flex items-center gap-1"
                                >
                                  <span>เปิดไฟล์</span>
                                  <ExternalLink className="w-3 h-3" />
                                </a>
                              )}
                              {editingExp.originType === 'COMPANY_DIRECT' && (
                                <button
                                  type="button"
                                  onClick={async (ev) => {
                                    ev.stopPropagation();
                                    const docIdMatch = String(item.title || item.label || '').match(/DOC[0-9A-Za-z_-]+/);
                                    const targetDocId = docIdMatch ? docIdMatch[0] : '';
                                    const targetDoc = documents.find(d => d.id === targetDocId);
                                    if (!targetDoc) return notify('ไม่พบรหัสเอกสารสำหรับยกเลิกจับคู่', 'warning');
                                    try {
                                      await callGAS('unlinkDocumentFromExpense', {
                                        fy: targetDoc.fy,
                                        row: targetDoc.row,
                                        docId: targetDoc.id,
                                        expenseId: editingExp.id
                                      });
                                      notify(`ยกเลิกการจับคู่ ${targetDoc.id} เรียบร้อย`);
                                      refreshAllData(true);
                                    } catch (err) {
                                      notify(`ยกเลิกจับคู่ไม่สำเร็จ: ${err.message}`, 'error');
                                    }
                                  }}
                                  className="px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold text-xs"
                                >
                                  ✕ ยกเลิกจับคู่
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Inline Image / PDF Preview Box */}
                    {activeExpPreviewDoc && (
                      <div className="bg-slate-50 border border-slate-200 rounded-xl overflow-hidden flex flex-col min-h-[420px]">
                        <div className="px-3.5 py-2.5 bg-slate-100 border-b border-slate-200 flex items-center justify-between gap-2 shrink-0">
                          <div className="min-w-0">
                            <div className="font-bold text-slate-800 truncate">
                              #{safeExpDocIdx + 1} · {activeExpPreviewDoc.title}
                            </div>
                            {activeExpPreviewDoc.subtitle && (
                              <div className="text-[11px] text-slate-500 truncate">{activeExpPreviewDoc.subtitle}</div>
                            )}
                          </div>
                          {activeExpPreviewDoc.url && (
                            <a
                              href={activeExpPreviewDoc.url}
                              target="_blank"
                              rel="noreferrer"
                              className="px-2.5 py-1 rounded-lg bg-white border border-slate-300 hover:bg-slate-50 text-emerald-700 font-bold inline-flex items-center gap-1 shrink-0"
                            >
                              <span>เปิดแท็บใหม่</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>

                        {expDocEmbedUrl ? (
                          <iframe
                            key={activeExpPreviewDoc.key}
                            src={expDocEmbedUrl}
                            title={activeExpPreviewDoc.title || 'Document Preview'}
                            className="w-full flex-1 min-h-[380px] border-0 bg-white"
                          />
                        ) : (
                          <div className="flex-1 flex flex-col items-center justify-center text-slate-400 p-6 gap-2">
                            <Wallet className="w-10 h-10 opacity-30" />
                            <div className="font-bold text-slate-500">รายการนี้ไม่มีลิงก์รูปภาพบิล</div>
                          </div>
                        )}

                        {bundlePreviewList.length > 1 && (
                          <div className="px-3.5 py-2 bg-white border-t border-slate-200 flex items-center justify-between shrink-0">
                            <button
                              type="button"
                              disabled={safeExpDocIdx <= 0}
                              onClick={() => setSelectedExpDocIdx(Math.max(safeExpDocIdx - 1, 0))}
                              className="px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-50 font-bold disabled:opacity-40"
                            >
                              ← ก่อนหน้า
                            </button>
                            <span className="font-bold text-slate-600">
                              ใบที่ {safeExpDocIdx + 1} / {bundlePreviewList.length}
                            </span>
                            <button
                              type="button"
                              disabled={safeExpDocIdx >= bundlePreviewList.length - 1}
                              onClick={() => setSelectedExpDocIdx(Math.min(safeExpDocIdx + 1, bundlePreviewList.length - 1))}
                              className="px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-50 font-bold disabled:opacity-40"
                            >
                              ถัดไป →
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {editingExp.originType === 'COMPANY_DIRECT' && (
                <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between border-b pb-2.5">
                    <span className="font-extrabold text-sm text-slate-900 flex items-center gap-1.5">
                      <Link2 className="w-4 h-4 text-emerald-700" />
                      <span>จับคู่เอกสารเพิ่มจาก List Document ({candidateDocs.length} {L.unitSheets})</span>
                    </span>
                  </div>

                  {candidateDocs.length === 0 ? (
                    <div className="text-xs text-slate-400 py-4 text-center">
                      ไม่มีเอกสารบริษัทที่รอจับคู่ในขณะนี้
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-64 overflow-y-auto text-xs">
                      {candidateDocs.map(doc => (
                        <div
                          key={doc.id}
                          className={`p-3 rounded-xl border flex items-center justify-between gap-3 ${
                            doc.isRecommended ? 'border-emerald-400 bg-emerald-50/40' : 'border-slate-200'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              {renderTrackBadge(doc.track, doc.pettyCashSubType)}
                              <span className="px-2 py-0.5 rounded bg-indigo-100 text-indigo-800 text-[10px] font-bold">{doc.docType}</span>
                              <span className="font-bold text-slate-900 truncate">{doc.supplier || doc.fileName}</span>
                              {doc.isRecommended && (
                                <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-bold">แนะนำ (ยอด/คู่ค้าตรง)</span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-500 mt-0.5">
                              {doc.id} · {formatDateYMD(doc.receiptDate)} · ฿{Number(doc.amountThb || doc.amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {doc.fileUrl && (
                              <a
                                href={doc.fileUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="px-2.5 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-50 text-slate-700 font-semibold"
                              >
                                ดูไฟล์
                              </a>
                            )}
                            <button
                              type="button"
                              onClick={() => linkDocToExpense(doc, editingExp)}
                              className="px-3 py-1.5 rounded-lg bg-[#0F4C3A] hover:bg-[#14634C] text-white font-bold"
                            >
                              + จับคู่เข้าชุด
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      );
    }

    const renderExpenseRow = (e) => {
      const isIncomplete = e.bucket === 'INCOMPLETE';
      return (
        <tr
          key={e.id}
          onClick={() => { setSelectedExpDocIdx(0); setEditingExpId(e.id); }}
          className={`transition cursor-pointer ${isIncomplete ? 'bg-amber-50/40 hover:bg-amber-50/80' : 'hover:bg-slate-50'}`}
        >
          <td className="py-3 px-3 text-center" onClick={ev => ev.stopPropagation()}>
            <input
              type="checkbox"
              checked={selectedExpIds.includes(e.id)}
              onChange={ev => setSelectedExpIds(ev.target.checked ? [...selectedExpIds, e.id] : selectedExpIds.filter(x => x !== e.id))}
            />
          </td>
          <td className="py-3 px-3 whitespace-nowrap">
            <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${
              e.originType === 'COMPANY_DIRECT'
                ? 'bg-blue-50 text-blue-700 border-blue-200'
                : e.originType === 'STAFF_REIMBURSEMENT'
                ? 'bg-purple-50 text-purple-700 border-purple-200'
                : e.originType === 'PETTY_CASH_BUYING'
                ? 'bg-amber-50 text-amber-800 border-amber-200'
                : e.originType === 'PETTY_CASH_ADMIN'
                ? 'bg-indigo-50 text-indigo-800 border-indigo-200'
                : 'bg-teal-50 text-teal-800 border-teal-200'
            }`}>
              {e.originType === 'COMPANY_DIRECT'
                ? L.pillCompany
                : e.originType === 'STAFF_REIMBURSEMENT'
                ? L.pillStaff
                : e.originType === 'PETTY_CASH_BUYING'
                ? L.pillBuyingPc
                : e.originType === 'PETTY_CASH_ADMIN'
                ? L.pillAdminPc
                : L.pillSalesPc}
            </span>
          </td>
          <td className="py-3 px-3 whitespace-nowrap" title={e.id}>
            <div className="font-extrabold font-mono text-[#0D3A29] text-xs">{e.shortId}</div>
            <div className="text-[11px] text-slate-500 font-mono mt-0.5">{e.docDate || '—'}</div>
          </td>
          <td className="py-3 px-3 max-w-[220px]">
            <div className="font-bold text-slate-900 truncate" title={e.supplier}>{e.supplier}</div>
            <div className="text-[11px] text-slate-500 truncate mt-0.5" title={e.title}>{e.title}</div>
          </td>
          <td className="py-3 px-3">
            {e.bundleBadges.length > 0 ? (
              <div>
                <div className="flex flex-wrap items-center gap-1">
                  {e.bundleBadges.map((b, bIdx) => (
                    <React.Fragment key={bIdx}>
                      {bIdx > 0 && <span className="text-slate-400 font-bold text-[10px]">+</span>}
                      <span
                        title={b.label || b.code}
                        onClick={ev => {
                          if (b.url) { ev.stopPropagation(); window.open(b.url, '_blank'); }
                        }}
                        className={`px-2 py-0.5 rounded border text-[10px] font-extrabold ${BADGE_COLORS[b.code] || 'bg-slate-100 text-slate-700 border-slate-300'} ${b.url ? 'cursor-pointer hover:brightness-95' : ''}`}
                      >
                        {b.source === 'AI' ? `🤖 ${b.code}` : b.code}
                      </span>
                    </React.Fragment>
                  ))}
                </div>
                <div className="text-[10.5px] font-bold text-emerald-700 mt-1">
                  {L.aiMatchedNote} ({e.bundleCount} {L.unitSheets})
                </div>
              </div>
            ) : (
              <div>
                <div className="text-[11px] text-slate-400 whitespace-nowrap">{L.noBundleNote}</div>
                <div className="text-[10.5px] font-bold text-amber-700 mt-0.5">
                  {L.waitDocNote}
                </div>
              </div>
            )}
          </td>
          <td className="py-3 px-3 text-xs text-slate-600 whitespace-nowrap">{e.category || '—'}</td>
          <td className="py-3 px-3 text-right font-extrabold text-slate-900 whitespace-nowrap">
            ฿ {Number(e.grossAmount || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </td>
          <td className="py-3 px-3 whitespace-nowrap">
            {e.status === 'Paid' ? (
              <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 text-[11px] font-bold">✓ Paid</span>
            ) : e.status === 'Waiting Payment' ? (
              <span className="px-2.5 py-1 rounded-full bg-indigo-100 text-indigo-800 border border-indigo-200 text-[11px] font-bold">Waiting Payment</span>
            ) : isIncomplete ? (
              <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 border border-amber-300 text-[11px] font-bold">{L.statusWaitDoc}</span>
            ) : (
              <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 text-[11px] font-bold">Confirmed</span>
            )}
          </td>
          <td className="py-3 px-3 text-right whitespace-nowrap" onClick={ev => ev.stopPropagation()}>
            {e.originType === 'COMPANY_DIRECT' && e.bucket === 'CONFIRMED' ? (
              <button
                onClick={() => { setActiveMenu('payments'); openPaymentDetail(e); }}
                className="px-3 py-1.5 rounded-lg bg-[#0D3A29] hover:bg-[#15523B] text-white text-xs font-bold inline-flex items-center gap-1 shadow-sm"
              >
                <Send className="w-3 h-3" />
                <span>{L.sendPayBtn}</span>
              </button>
            ) : isIncomplete ? (
              <button
                onClick={() => { setSelectedExpDocIdx(0); setEditingExpId(e.id); }}
                className="px-3 py-1.5 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 text-xs font-bold"
              >
                {L.checkBtn}
              </button>
            ) : (
              <button
                onClick={() => { setSelectedExpDocIdx(0); setEditingExpId(e.id); }}
                className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs font-semibold"
              >
                {L.detailBtn}
              </button>
            )}
          </td>
        </tr>
      );
    };

    return (
      <div className="space-y-3">

        {showAiInbox && (
          <div className="rounded-xl border-2 border-amber-400 bg-amber-50/50 p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="font-bold text-sm text-amber-950">
                📥 {L.unmatchedBtn} ({unmatchedCompanyDocs.length} {L.unitSheets})
              </div>
              <button onClick={() => setShowAiInbox(false)} className="px-2.5 py-1 rounded-lg bg-white border text-xs font-bold">✕</button>
            </div>
            {unmatchedCompanyDocs.map(doc => (
              <div key={doc.id} className="p-3 bg-white rounded-xl border border-amber-200 flex flex-wrap items-center justify-between gap-3 text-xs shadow-sm">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    {renderTrackBadge(doc.track, doc.pettyCashSubType)}
                    <span className="px-2 py-0.5 rounded bg-indigo-100 text-indigo-800 font-bold text-[10px]">{doc.docType}</span>
                    <span className="font-bold text-sm text-slate-900">{doc.supplier || '—'}</span>
                    <span className="text-slate-400">({formatDateYMD(doc.receiptDate)})</span>
                  </div>
                  <div className="text-slate-600">{doc.description || '—'} · <span className="font-mono">{doc.fileName}</span></div>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-extrabold text-base text-slate-900 mr-2">฿ {Number(doc.amountThb || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                  <button
                    type="button"
                    onClick={() => setQuickPaidTarget({ item: doc, mode: 'document' })}
                    className="px-3 py-2 rounded-xl bg-[#0D3A29] hover:bg-[#14523B] text-white font-bold shadow-sm inline-flex items-center gap-1"
                  >
                    <Zap className="w-3.5 h-3.5 text-emerald-300" />
                    <span>{L.closePaidBtn}</span>
                  </button>
                  <button
                    onClick={() => setActiveDocId(doc.id)}
                    className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold shadow-sm"
                  >
                    {t.aiInboxMatchBtn}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {companyTab === 'EXPENSES' ? (
          <>
            {/* 1. แถบสรุปสถานะ (มือถือ: 2x2 ซ้อนแนวตั้งไม่ล้น, คอม: 1 แถวยาวเหมือนเดิม) */}
            <div className="bg-white border border-slate-200 rounded-xl p-1.5 grid grid-cols-2 lg:flex lg:flex-nowrap items-stretch gap-1.5 shadow-sm">
              <button
                type="button"
                onClick={() => setBucketFilter('ALL')}
                className={`lg:flex-1 px-2.5 lg:px-3 py-2 rounded-lg flex flex-col lg:flex-row items-start lg:items-center justify-between gap-1 lg:gap-2 transition text-left min-w-0 ${
                  bucketFilter === 'ALL'
                    ? 'bg-[#0D3A29] text-white shadow-sm'
                    : 'hover:bg-slate-50 text-slate-700'
                }`}
              >
                <div className="flex items-center gap-1.5 min-w-0 max-w-full">
                  <span className="text-[11px] lg:text-xs font-bold truncate">{L.ceCardAll}</span>
                  <span className={`px-1.5 lg:px-2 py-0.5 rounded-full text-[10px] lg:text-[11px] font-black shrink-0 ${
                    bucketFilter === 'ALL' ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-800'
                  }`}>
                    {baseForKpi.length}
                  </span>
                </div>
                <span className={`text-xs font-extrabold whitespace-nowrap ${
                  bucketFilter === 'ALL' ? 'text-emerald-200' : 'text-[#0D3A29]'
                }`}>
                  ฿ {sumGross(baseForKpi).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setBucketFilter(bucketFilter === 'INCOMPLETE' ? 'ALL' : 'INCOMPLETE')}
                className={`lg:flex-1 px-2.5 lg:px-3 py-2 rounded-lg flex flex-col lg:flex-row items-start lg:items-center justify-between gap-1 lg:gap-2 transition text-left min-w-0 ${
                  bucketFilter === 'INCOMPLETE'
                    ? 'bg-amber-500 text-slate-950 shadow-sm'
                    : 'bg-amber-50/50 hover:bg-amber-50 text-amber-900 border border-amber-200/70'
                }`}
              >
                <div className="flex items-center gap-1.5 min-w-0 max-w-full">
                  <span className="text-[11px] lg:text-xs font-bold truncate">{L.ceCardInc}</span>
                  <span className={`px-1.5 lg:px-2 py-0.5 rounded-full text-[10px] lg:text-[11px] font-black shrink-0 ${
                    bucketFilter === 'INCOMPLETE' ? 'bg-black/15 text-slate-950' : 'bg-amber-100 text-amber-800'
                  }`}>
                    {incompleteList.length}
                  </span>
                </div>
                <span className="text-xs font-extrabold whitespace-nowrap">
                  ฿ {sumGross(incompleteList).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setBucketFilter(bucketFilter === 'CONFIRMED' ? 'ALL' : 'CONFIRMED')}
                className={`lg:flex-1 px-2.5 lg:px-3 py-2 rounded-lg flex flex-col lg:flex-row items-start lg:items-center justify-between gap-1 lg:gap-2 transition text-left min-w-0 ${
                  bucketFilter === 'CONFIRMED'
                    ? 'bg-emerald-700 text-white shadow-sm'
                    : 'bg-emerald-50/50 hover:bg-emerald-50 text-emerald-900 border border-emerald-200/70'
                }`}
              >
                <div className="flex items-center gap-1.5 min-w-0 max-w-full">
                  <span className="text-[11px] lg:text-xs font-bold truncate">{L.ceCardReady}</span>
                  <span className={`px-1.5 lg:px-2 py-0.5 rounded-full text-[10px] lg:text-[11px] font-black shrink-0 ${
                    bucketFilter === 'CONFIRMED' ? 'bg-white/20 text-white' : 'bg-emerald-100 text-emerald-800'
                  }`}>
                    {readyList.length}
                  </span>
                </div>
                <span className={`text-xs font-extrabold whitespace-nowrap ${
                  bucketFilter === 'CONFIRMED' ? 'text-emerald-100' : 'text-emerald-800'
                }`}>
                  ฿ {sumGross(readyList).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setBucketFilter(bucketFilter === 'SENT_PAID' ? 'ALL' : 'SENT_PAID')}
                className={`lg:flex-1 px-2.5 lg:px-3 py-2 rounded-lg flex flex-col lg:flex-row items-start lg:items-center justify-between gap-1 lg:gap-2 transition text-left min-w-0 ${
                  bucketFilter === 'SENT_PAID'
                    ? 'bg-purple-700 text-white shadow-sm'
                    : 'bg-purple-50/50 hover:bg-purple-50 text-purple-900 border border-purple-200/70'
                }`}
              >
                <div className="flex items-center gap-1.5 min-w-0 max-w-full">
                  <span className="text-[11px] lg:text-xs font-bold truncate">{L.ceCardPaid}</span>
                  <span className={`px-1.5 lg:px-2 py-0.5 rounded-full text-[10px] lg:text-[11px] font-black shrink-0 ${
                    bucketFilter === 'SENT_PAID' ? 'bg-white/20 text-white' : 'bg-purple-100 text-purple-800'
                  }`}>
                    {sentPaidList.length}
                  </span>
                </div>
                <span className={`text-xs font-extrabold whitespace-nowrap ${
                  bucketFilter === 'SENT_PAID' ? 'text-purple-100' : 'text-purple-800'
                }`}>
                  ฿ {sumGross(sentPaidList).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </span>
              </button>
            </div>

            {/* 2. Toolbar เดียวจบใน 1 บรรทัด */}
            <div className="bg-white border border-slate-200 rounded-xl px-3 py-2.5 flex flex-wrap items-center justify-between gap-2.5 text-xs">
              <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[260px]">
                <input
                  type="search"
                  placeholder={L.searchExpPlaceholder}
                  value={expSearch}
                  onChange={e => setExpSearch(e.target.value)}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 bg-slate-50 focus:bg-white focus:border-[#0D3A29] focus:outline-none min-w-[210px] flex-1 max-w-xs"
                />
                <select
                  value={typeFilter}
                  onChange={e => setTypeFilter(e.target.value)}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white font-bold text-slate-700 cursor-pointer"
                >
                  <option value="ALL">{L.pillAll} ({enrichedExpenses.length})</option>
                  <option value="COMPANY_DIRECT">{L.pillCompany} ({enrichedExpenses.filter(e => e.originType === 'COMPANY_DIRECT').length})</option>
                  <option value="STAFF_REIMBURSEMENT">{L.pillStaff} ({enrichedExpenses.filter(e => e.originType === 'STAFF_REIMBURSEMENT').length})</option>
                  <option value="PETTY_CASH_SALE">{L.pillSalesPc} ({enrichedExpenses.filter(e => e.originType === 'PETTY_CASH_SALE' || e.originType === 'STAFF_PETTY_CASH').length})</option>
                  <option value="PETTY_CASH_BUYING">{L.pillBuyingPc} ({enrichedExpenses.filter(e => e.originType === 'PETTY_CASH_BUYING').length})</option>
                </select>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowAiInbox(!showAiInbox)}
                  className="px-2.5 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 font-extrabold inline-flex items-center gap-1"
                  title={L.unmatchedBtn}
                >
                  <Inbox className="w-3.5 h-3.5" />
                  <span>({unmatchedCompanyDocs.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCompanyTab(companyTab === 'TEMPLATES' ? 'EXPENSES' : 'TEMPLATES')}
                  className="px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-200 font-bold whitespace-nowrap"
                >
                  📋 {companyTab === 'TEMPLATES' ? L.backToListBtn : `${L.stdTplBtn} (${templates.length})`}
                </button>
                <button
                  type="button"
                  onClick={() => { setCreatingFromDoc(null); setSelectedTemplate(null); setCreatingDirect(true); }}
                  className="px-3.5 py-1.5 rounded-lg bg-[#0D3A29] hover:bg-[#15523B] text-white font-extrabold inline-flex items-center gap-1 shadow-sm whitespace-nowrap"
                >
                  <PlusCircle className="w-3.5 h-3.5 text-emerald-300" />
                  <span>{L.createCeBtn}</span>
                </button>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
              <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-extrabold text-slate-800">{L.listExpHeader} · {filteredExpenses.length} {L.unitItems})</span>
                  <span className="text-slate-400 text-[11px] hidden xl:inline">{L.listExpTip}</span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="month"
                    value={expMonth}
                    onChange={e => setExpMonth(e.target.value)}
                    className="px-2 py-1 rounded-lg border border-slate-300 bg-white text-[11px]"
                  />
                  {expMonth && (
                    <button onClick={() => setExpMonth('')} className="px-2 py-1 rounded-lg border bg-slate-100 font-semibold text-[11px]">
                      {L.allMonths}
                    </button>
                  )}
                  <label className="px-2.5 py-1 rounded-lg border border-slate-300 bg-white inline-flex items-center gap-1.5 cursor-pointer font-semibold text-[11px]">
                    <input type="checkbox" checked={groupByStatus} onChange={e => setGroupByStatus(e.target.checked)} />
                    <span>{L.groupByStatus}</span>
                  </label>
                </div>
              </div>
              <div
                className="w-full max-w-full overflow-x-auto"
                style={{ WebkitOverflowScrolling: 'touch' }}
              >
                <table className="w-full min-w-[780px] text-xs text-left">
                  <thead className="bg-[#DCE6D8] text-slate-800 uppercase text-[10.5px] font-extrabold border-b border-slate-300">
                    <tr>
                      <th className="py-2.5 px-3 text-center w-9">
                        <input
                          type="checkbox"
                          checked={filteredExpenses.length > 0 && filteredExpenses.every(e => selectedExpIds.includes(e.id))}
                          onChange={ev => setSelectedExpIds(ev.target.checked ? filteredExpenses.map(e => e.id) : [])}
                        />
                      </th>
                      <th className="py-2.5 px-3">{L.colType}</th>
                      <th className="py-2.5 px-3">{L.colIdDate}</th>
                      <th className="py-2.5 px-3">{L.colPayee}</th>
                      <th className="py-2.5 px-3">{L.colBundle}</th>
                      <th className="py-2.5 px-3">{L.colCategory}</th>
                      <th className="py-2.5 px-3 text-right">{L.colAmount}</th>
                      <th className="py-2.5 px-3">{L.colStatus}</th>
                      <th className="py-2.5 px-3 text-right">{L.colActions}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredExpenses.length === 0 ? (
                      <tr>
                        <td colSpan={9} className="py-10 text-center text-slate-400">—</td>
                      </tr>
                    ) : !groupByStatus ? (
                      paginatedExpenses.map(renderExpenseRow)
                    ) : (
                      [
                        { key: 'CONFIRMED', label: L.kpiReadyTitle },
                        { key: 'INCOMPLETE', label: L.kpiIncTitle },
                        { key: 'SENT_PAID', label: L.kpiPaidTitle }
                      ].map(grp => {
                        const items = paginatedExpenses.filter(x => x.bucket === grp.key);
                        if (!items.length) return null;
                        return (
                          <React.Fragment key={grp.key}>
                            <tr className="bg-emerald-50/80 border-y border-emerald-200">
                              <td colSpan={9} className="py-2 px-4 font-extrabold text-[#0D3A29]">
                                <div className="flex justify-between">
                                  <span>{grp.label} ({items.length} {L.unitItems})</span>
                                  <span>฿ {sumGross(items).toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                                </div>
                              </td>
                            </tr>
                            {items.map(renderExpenseRow)}
                          </React.Fragment>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              {filteredExpenses.length > PAGE_SIZE && (
                <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="text-slate-600 font-semibold">
                    {lang === 'EN'
                      ? `Showing ${((safeExpPage - 1) * PAGE_SIZE) + 1}–${Math.min(safeExpPage * PAGE_SIZE, filteredExpenses.length)} of ${filteredExpenses.length}`
                      : lang === 'JP'
                      ? `${filteredExpenses.length} 件中 ${((safeExpPage - 1) * PAGE_SIZE) + 1}–${Math.min(safeExpPage * PAGE_SIZE, filteredExpenses.length)} 件を表示`
                      : `แสดง ${((safeExpPage - 1) * PAGE_SIZE) + 1}–${Math.min(safeExpPage * PAGE_SIZE, filteredExpenses.length)} จากทั้งหมด ${filteredExpenses.length} ${L.unitItems}`}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={safeExpPage <= 1}
                      onClick={() => setExpPage(p => Math.max(1, p - 1))}
                      className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 font-bold text-slate-700 disabled:opacity-40"
                    >
                      ← {lang === 'EN' ? 'Prev' : lang === 'JP' ? '前へ' : 'ก่อนหน้า'}
                    </button>
                    <span className="px-2.5 py-1 rounded-lg bg-[#0D3A29] text-white font-extrabold">
                      {safeExpPage} / {totalExpPages}
                    </span>
                    <button
                      type="button"
                      disabled={safeExpPage >= totalExpPages}
                      onClick={() => setExpPage(p => Math.min(totalExpPages, p + 1))}
                      className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 font-bold text-slate-700 disabled:opacity-40"
                    >
                      {lang === 'EN' ? 'Next' : lang === 'JP' ? '次へ' : 'ถัดไป'} →
                    </button>
                  </div>
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="space-y-3">
            <div className="bg-white border border-slate-200 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2.5 text-xs">
              <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[220px]">
                <input
                  type="search"
                  placeholder="🔍 ค้นหาชื่อรายการ, คู่ค้า, หมวดหมู่, รหัส ID..."
                  value={tplSearch}
                  onChange={e => setTplSearch(e.target.value)}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 bg-slate-50 focus:bg-white focus:border-[#0D3A29] focus:outline-none min-w-[240px] flex-1 max-w-sm"
                />
                <span className="text-slate-500 font-semibold hidden md:inline">
                  💡 คลิกที่แถวหรือปุ่ม "ใช้แม่แบบนี้" เพื่อเปิดฟอร์มสร้างรายการทันที
                </span>
              </div>
              <button
                type="button"
                onClick={() => setCompanyTab('EXPENSES')}
                className="px-3.5 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-200 text-xs font-bold whitespace-nowrap"
              >
                ← {L.backToListBtn} ({enrichedExpenses.length})
              </button>
            </div>
            <DataTable
              data={(templates || [])
                .filter(tpl => String(tpl.title || tpl.Title || '').trim() !== '')
                .filter(tpl => {
                  const q = tplSearch.trim().toLowerCase();
                  if (!q) return true;
                  const hay = [
                    tpl.id, tpl.ID,
                    tpl.title, tpl.Title,
                    tpl.supplier, tpl.Partner_Name,
                    tpl.accountCode, tpl.Accounts_Title,
                    tpl.remarkMemo, tpl.reasonMemo
                  ].join(' ').toLowerCase();
                  return hay.includes(q);
                })}
              onRowClick={(tpl) => {
                setSelectedTemplate(tpl);
                setCreatingFromDoc(null);
                setCreatingDirect(true);
              }}
              columns={[
                {
                  header: t.colExpenseTitle || 'รายการค่าใช้จ่าย',
                  render: tpl => {
                    const ttl = tpl.title || tpl.Title || '—';
                    return (
                      <div className="max-w-[165px]">
                        <div className="font-bold text-[#0D3A29] hover:underline truncate" title={ttl}>{ttl}</div>
                        <div className="text-[10.5px] font-mono text-slate-400 mt-0.5">{tpl.id || tpl.ID || '—'}</div>
                      </div>
                    );
                  }
                },
                {
                  header: t.colSupplier || 'คู่ค้าทางธุรกิจ',
                  render: tpl => {
                    const sup = tpl.supplier || tpl.Partner_Name || '—';
                    return (
                      <div className="font-medium text-slate-800 max-w-[135px] truncate" title={sup}>
                        {sup}
                      </div>
                    );
                  }
                },
                {
                  header: t.colCategory || 'หมวดหมู่',
                  render: tpl => {
                    const cat = tpl.accountCode || tpl.Accounts_Title || '—';
                    return (
                      <div className="max-w-[155px] truncate text-slate-700" title={cat}>
                        {cat}
                      </div>
                    );
                  }
                },
                {
                  header: L.colAmount || 'จำนวนเงินเริ่มต้น',
                  align: 'right',
                  nowrap: true,
                  render: tpl => {
                    const amt = Number(tpl.defaultAmount || tpl.Grand_Total_Amount_THB || 0);
                    return amt > 0
                      ? <span className="font-extrabold text-slate-900">฿ {amt.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                      : <span className="text-[11px] text-slate-400 italic">กรอกตามบิล</span>;
                  }
                },
                {
                  header: 'WHT',
                  align: 'right',
                  nowrap: true,
                  render: tpl => {
                    const wht = Number(tpl.whtAmount || tpl.WHT_THB || 0);
                    return wht > 0
                      ? <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 font-bold text-[11px]">฿ {wht.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                      : <span className="text-slate-300">—</span>;
                  }
                },
                {
                  header: 'หมายเหตุ / เงื่อนไข',
                  render: tpl => (
                    <div className="text-[11px] text-slate-600 max-w-[125px] truncate" title={tpl.remarkMemo || tpl.reasonMemo || ''}>
                      {tpl.remarkMemo || tpl.reasonMemo || <span className="text-slate-300">—</span>}
                    </div>
                  )
                },
                {
                  header: L.colActions || 'จัดการ',
                  align: 'right',
                  nowrap: true,
                  render: tpl => (
                    <button
                      type="button"
                      onClick={(ev) => {
                        ev.stopPropagation();
                        setSelectedTemplate(tpl);
                        setCreatingFromDoc(null);
                        setCreatingDirect(true);
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-[#0D3A29] hover:bg-[#15523B] text-white text-xs font-bold whitespace-nowrap shadow-sm"
                    >
                      ใช้แม่แบบ →
                    </button>
                  )
                }
              ]}
            />
          </div>
        )}

        {quickPaidTarget && (
          <QuickPaidExpenseModal
            sourceItem={quickPaidTarget.item}
            mode={quickPaidTarget.mode}
            onClose={() => setQuickPaidTarget(null)}
          />
        )}
      </div>
    );
  }

  // 4. PAYMENTS
  if (activeMenu === 'payments') {
    const activePayExp = enrichedExpenses.find(e => e.id === activePayExpId);

    if (activePayExp) {
      const selectedDriveDoc = driveSlipDocs.find(d => d.id === selectedDriveDocId);
      const isExactAmount = Math.abs(Number(payAmountInput || 0) - Number(activePayExp.netPayable || activePayExp.grossAmount || 0)) < 0.01;

      return (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-5 max-w-6xl">
          <div className="flex items-center justify-between border-b border-slate-200 pb-4">
            <button onClick={() => setActivePayExpId(null)} className="px-3.5 py-1.5 border border-slate-300 rounded-xl text-xs font-bold hover:bg-slate-50">
              ← {t.payments}
            </button>
            <StatusBadge status={activePayExp.status} />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
            <div className="p-5 rounded-2xl border border-slate-200 bg-slate-50/80 space-y-3">
              <div className="font-extrabold text-slate-500 uppercase tracking-wider text-[11px]">{L.paySec1Title}</div>
              <div>
                <span className={`px-2.5 py-0.5 rounded-full font-bold text-[11px] ${
                  activePayExp.originType === 'COMPANY_DIRECT'
                    ? 'bg-blue-100 text-blue-800'
                    : activePayExp.originType === 'STAFF_REIMBURSEMENT'
                    ? 'bg-purple-100 text-purple-800'
                    : activePayExp.originType === 'PETTY_CASH_BUYING'
                    ? 'bg-amber-100 text-amber-800'
                    : activePayExp.originType === 'PETTY_CASH_ADMIN'
                    ? 'bg-indigo-100 text-indigo-800'
                    : 'bg-teal-100 text-teal-800'
                }`}>
                  {activePayExp.originType === 'COMPANY_DIRECT'
                    ? L.pillCompany
                    : activePayExp.originType === 'STAFF_REIMBURSEMENT'
                    ? L.pillStaff
                    : activePayExp.originType === 'PETTY_CASH_BUYING'
                    ? L.pillBuyingPc
                    : activePayExp.originType === 'PETTY_CASH_ADMIN'
                    ? L.pillAdminPc
                    : L.pillSalesPc}
                </span>
                <div className="font-extrabold text-base text-slate-900 mt-2">{activePayExp.title}</div>
                <div className="text-slate-500 font-mono text-[11px] mt-0.5">{activePayExp.settlementId || activePayExp.shortId}</div>
              </div>

              <div className="space-y-1.5 pt-2 border-t border-slate-200">
                <div className="flex justify-between">
                  <span className="text-slate-500">{t.colPayee}:</span>
                  <strong className="text-slate-900">{activePayExp.supplier}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">{L.colAmount}:</span>
                  <span>THB {Number(activePayExp.grossAmount || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">WHT:</span>
                  <span>- THB {Number(activePayExp.whtAmount || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-300 flex justify-between items-baseline">
                <span className="font-bold text-slate-700">{t.colNetPayable}:</span>
                <span className="text-xl font-black text-[#0D3A29]">
                  THB {Number(activePayExp.netPayable || activePayExp.grossAmount || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </span>
              </div>
            </div>

            <div className="p-5 rounded-2xl border-2 border-emerald-500/40 bg-emerald-50/25 space-y-3.5">
              <div className="font-extrabold text-emerald-900 uppercase tracking-wider text-[11px]">{L.paySec2Title}</div>

              {activePayExp.status === 'Paid' ? (() => {
                const paidSlipBadge = (activePayExp.bundleBadges || []).find(
                  b => ['PAY', 'SLIP', 'PAYMENTSLIP'].includes(String(b.code || '').toUpperCase()) && b.url
                );
                const paidSlipUrl = paidSlipBadge?.url
                  || (activePayExp.settlementId ? (settlements.find(s => s.id === activePayExp.settlementId)?.paymentSlipUrl || '') : '')
                  || (activePayExp.bundleBadges || []).find(b => b.url)?.url
                  || '';
                const paidSlipEmbed = paidSlipUrl.includes('/file/d/')
                  ? paidSlipUrl.replace(/\/view(\?.*)?$/, '/preview')
                  : paidSlipUrl;

                return (
                  <div className="space-y-3">
                    <div className="p-3.5 rounded-xl bg-emerald-100/80 border border-emerald-300 text-emerald-950 font-bold flex items-center justify-between gap-2">
                      <span>✓ {t.paid} ({formatDateYMD(activePayExp.paymentDate)})</span>
                      {paidSlipUrl && (
                        <a
                          href={paidSlipUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs text-emerald-800 hover:underline inline-flex items-center gap-1 shrink-0"
                        >
                          <span>เปิดแท็บใหม่</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>

                    {paidSlipEmbed ? (
                      <div className="rounded-xl border border-slate-200 bg-slate-50 overflow-hidden">
                        <iframe
                          key={activePayExp.id}
                          src={paidSlipEmbed}
                          title="Payment Slip Evidence"
                          className="w-full h-[380px] bg-white border-0"
                          allow="autoplay"
                        />
                      </div>
                    ) : (
                      <div className="p-4 rounded-xl bg-white border border-dashed border-slate-300 text-center text-slate-400">
                        ไม่พบไฟล์สลิปแนบสำหรับรายการนี้
                      </div>
                    )}
                  </div>
                );
              })() : (
                <>
                  <div className="grid grid-cols-3 gap-1.5 bg-white p-1 rounded-xl border border-slate-200">
                    <button
                      type="button"
                      onClick={() => setPaySlipMode('drive')}
                      className={`py-2 px-2 rounded-lg text-[11px] font-bold flex flex-col items-center gap-1 transition ${
                        paySlipMode === 'drive' ? 'bg-[#0D3A29] text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      <FileCheck2 className="w-3.5 h-3.5" />
                      <span className="truncate w-full text-center">{L.payModeDrive}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaySlipMode('upload')}
                      className={`py-2 px-2 rounded-lg text-[11px] font-bold flex flex-col items-center gap-1 transition ${
                        paySlipMode === 'upload' ? 'bg-[#0D3A29] text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span className="truncate w-full text-center">{L.payModeUpload}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaySlipMode('direct')}
                      className={`py-2 px-2 rounded-lg text-[11px] font-bold flex flex-col items-center gap-1 transition ${
                        paySlipMode === 'direct' ? 'bg-[#0D3A29] text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      <CreditCard className="w-3.5 h-3.5" />
                      <span className="truncate w-full text-center">{L.payModeDirect}</span>
                    </button>
                  </div>

                  {paySlipMode === 'drive' && (
                    <div className="space-y-2.5">
                      <label className="font-bold text-slate-700 block">{L.paySelectSlipLabel}</label>
                      {driveSlipDocs.length === 0 ? (
                        <div className="p-3.5 rounded-xl bg-white border border-amber-200 text-amber-800 text-center">
                          {L.payNoSlipInDrive}
                        </div>
                      ) : (
                        <>
                          <select
                            value={selectedDriveDocId}
                            onChange={e => {
                              setSelectedDriveDocId(e.target.value);
                              const found = driveSlipDocs.find(x => x.id === e.target.value);
                              if (found && found.amount > 0) setPayAmountInput(found.amount);
                              if (found && found.receiptDate) setPayDateInput(found.receiptDate);
                            }}
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white font-semibold"
                          >
                            {driveSlipDocs.map(d => (
                              <option key={d.id} value={d.id}>
                                {d.fileName || d.id} · {d.supplier || '—'} (฿{Number(d.amount || 0).toLocaleString()})
                              </option>
                            ))}
                          </select>

                          {selectedDriveDoc && (
                            <div className="space-y-2.5">
                              <div className="p-3 rounded-xl bg-white border border-emerald-200 space-y-1.5">
                                <div className="flex items-center justify-between">
                                  <span className="font-bold text-slate-900 truncate">{selectedDriveDoc.supplier || selectedDriveDoc.fileName}</span>
                                  {selectedDriveDoc.fileUrl && (
                                    <a href={selectedDriveDoc.fileUrl} target="_blank" rel="noreferrer" className="text-emerald-700 font-bold inline-flex items-center gap-0.5 hover:underline shrink-0">
                                      <span>Drive</span>
                                      <ExternalLink className="w-3 h-3" />
                                    </a>
                                  )}
                                </div>
                                <div className="text-slate-500">
                                  {formatDateYMD(selectedDriveDoc.receiptDate)} · THB {Number(selectedDriveDoc.amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                                </div>
                              </div>

                              {/* รูปตัวอย่างสลิปโอนเงิน (Preview) */}
                              {selectedDriveDoc.fileUrl && (
                                <div className="rounded-xl border border-slate-200 bg-slate-50 overflow-hidden">
                                  <div className="flex items-center justify-between px-3 py-1.5 bg-white border-b border-slate-200">
                                    <span className="text-[11px] font-bold text-slate-600">ตัวอย่างสลิปโอนเงิน</span>
                                    <a
                                      href={selectedDriveDoc.fileUrl}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="text-[11px] font-bold text-emerald-700 hover:underline inline-flex items-center gap-0.5"
                                    >
                                      <span>เปิดแท็บใหม่</span>
                                      <ExternalLink className="w-3 h-3" />
                                    </a>
                                  </div>
                                  <iframe
                                    key={selectedDriveDoc.id}
                                    src={selectedDriveDoc.fileUrl.replace(/\/view(\?.*)?$/, '/preview')}
                                    title="Slip Preview"
                                    className="w-full h-[320px] bg-white border-0"
                                    allow="autoplay"
                                  />
                                </div>
                              )}
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  )}

                  {paySlipMode === 'upload' && (
                    <label className="block p-4 rounded-xl border-2 border-dashed border-emerald-400 bg-white hover:bg-emerald-50/40 text-center cursor-pointer transition">
                      <Upload className="w-6 h-6 text-emerald-700 mx-auto mb-1.5" />
                      <div className="font-bold text-slate-800">
                        {uploadedSlipFile ? `✓ ${uploadedSlipFile.name}` : L.payUploadPrompt}
                      </div>
                      <input type="file" accept="image/*,.pdf" onChange={handleSlipFileChange} className="hidden" />
                    </label>
                  )}

                  {paySlipMode === 'direct' && (
                    <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-1">
                      <div className="font-bold text-slate-900">{L.payDirectTitle}</div>
                      <div className="text-slate-500">{L.payDirectSub}</div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>

          {activePayExp.status !== 'Paid' && (
            <>
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                <div>
                  <label className="font-bold text-slate-600">{L.payDateLabel}</label>
                  <input
                    type="date"
                    value={payDateInput ? String(payDateInput).replace(/\//g, '-').slice(0, 10) : ''}
                    onChange={e => setPayDateInput(e.target.value)}
                    className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-300 bg-white font-semibold cursor-pointer focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-600">{L.payMethodLabel}</label>
                  <select
                    value={payMethodInput}
                    onChange={e => setPayMethodInput(e.target.value)}
                    className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-300 bg-white font-semibold"
                  >
                    <option value="Bank Transfer">Bank Transfer (โอนผ่านธนาคาร)</option>
                    <option value="Petty Cash">Petty Cash (เงินสดย่อย)</option>
                    <option value="Cheque">Cheque (เช็ค)</option>
                  </select>
                </div>
                <div>
                  <div className="flex items-center justify-between">
                    <label className="font-bold text-slate-600">{L.payActualAmtLabel}</label>
                    <span className={`text-[10px] font-extrabold ${isExactAmount ? 'text-emerald-700' : 'text-amber-600'}`}>
                      {isExactAmount ? L.payExactBadge : L.payDiffBadge}
                    </span>
                  </div>
                  <input
                    type="number"
                    step="0.01"
                    value={payAmountInput}
                    onChange={e => setPayAmountInput(Number(e.target.value))}
                    className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-300 bg-white font-extrabold text-emerald-900"
                  />
                </div>
              </div>

              <button
                type="button"
                disabled={processingPay}
                onClick={() => handleConfirmPaymentSubmit(activePayExp)}
                className="w-full py-3.5 bg-[#0F4C3A] hover:bg-[#14634C] text-white rounded-2xl text-sm font-extrabold shadow-md transition disabled:opacity-50"
              >
                {processingPay ? L.payProcessing : L.payConfirmBtn}
              </button>
            </>
          )}
        </div>
      );
    }

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          <button onClick={() => setPayTab('WAITING')} className={`px-4 py-2 rounded-lg text-xs font-bold ${payTab === 'WAITING' ? 'bg-slate-900 text-white' : 'bg-white border'}`}>{t.payTabWaiting} ({waitingPays.length})</button>
          <button onClick={() => setPayTab('SLIPS')} className={`px-4 py-2 rounded-lg text-xs font-bold ${payTab === 'SLIPS' ? 'bg-slate-900 text-white' : 'bg-white border'}`}>{L.unmatchedSlipsTab} ({driveSlipDocs.length})</button>
          <button onClick={() => setPayTab('PAID')} className={`px-4 py-2 rounded-lg text-xs font-bold ${payTab === 'PAID' ? 'bg-slate-900 text-white' : 'bg-white border'}`}>{t.payTabPaid}</button>
        </div>

        {payTab === 'SLIPS' ? (
          <DataTable
            data={driveSlipDocs}
            emptyText={L.emptySlips}
            columns={[
              { header: 'ID', accessor: 'id', nowrap: true },
              { header: 'Date', nowrap: true, render: s => formatDateYMD(s.receiptDate) },
              { header: t.colPayee, accessor: 'supplier' },
              { header: t.colFileName, accessor: 'fileName' },
              { header: L.colAmount, align: 'right', nowrap: true, render: s => <span className="font-bold">THB {Number(s.amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span> },
              {
                header: t.colActions, align: 'right', nowrap: true,
                render: s => (
                  <button
                    type="button"
                    onClick={() => setQuickPaidTarget({ item: s, mode: 'document' })}
                    className="px-3 py-1.5 bg-[#0D3A29] hover:bg-[#15523B] text-white rounded-lg text-xs font-bold inline-flex items-center gap-1"
                  >
                    <Zap className="w-3.5 h-3.5 text-emerald-300" />
                    <span>{L.createPaidBtn}</span>
                  </button>
                )
              }
            ]}
          />
        ) : (
          <DataTable
            data={enrichedExpenses.filter(e => payTab === 'PAID' ? e.status === 'Paid' : e.status === 'Waiting Payment')}
            columns={[
              { header: t.colRefNo, render: e => e.settlementId || e.shortId, nowrap: true },
              { header: t.colPayee, accessor: 'supplier' },
              { header: t.colDescription, accessor: 'title' },
              { header: t.colNetPayable, align: 'right', nowrap: true, render: e => <span className="font-bold">THB {Number(e.netPayable || e.grossAmount || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span> },
              {
                header: t.colSlipStatus, nowrap: true,
                render: e => {
                  if (e.status === 'Paid') return <StatusBadge status="Paid" />;
                  const hasSlip = driveSlipDocs.some(s => Math.abs(Number(s.amount || 0) - Number(e.netPayable || e.grossAmount || 0)) < 1);
                  return hasSlip
                    ? <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">Strong Match</span>
                    : <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 text-xs">{t.waitingPayment}</span>;
                }
              },
              {
                header: t.colActions, align: 'right', nowrap: true,
                render: e => (
                  <button onClick={() => openPaymentDetail(e)} className="px-3 py-1.5 bg-[#0F4C3A] text-white rounded-lg text-xs font-bold">
                    {e.status === 'Paid' ? t.btnViewEvidence : t.btnVerifySlip}
                  </button>
                )
              }
            ]}
          />
        )}

        {quickPaidTarget && (
          <QuickPaidExpenseModal
            sourceItem={quickPaidTarget.item}
            mode={quickPaidTarget.mode}
            onClose={() => setQuickPaidTarget(null)}
          />
        )}
      </div>
    );
  }

  // 4.5 PETTY CASH (Clean Header No Title + Inline In/Out Buttons + Split-Screen Edit + Select Dropdown + DateInputYMD + DrivePreviewBox)
  if (activeMenu === 'petty-cash') {
    const pcList = Array.isArray(pettyCash) ? pettyCash : [];

    const sortedPcList = [...pcList].sort((a, b) => {
      const dateCmp = String(b.date || '').localeCompare(String(a.date || ''));
      if (dateCmp !== 0) return dateCmp;
      return Number(b.seqNo || 0) - Number(a.seqNo || 0);
    });

    const latestBalance = sortedPcList.length > 0 ? Number(sortedPcList[0].balance || 0) : 0;

    const getItemYm = (item) => {
      const d = String(item.date || '').trim();
      if (/^\d{4}[-/]\d{2}/.test(d)) return d.slice(0, 7).replace('/', '-');
      const r = String(item.refNo || '').trim();
      if (/^\d{6}$/.test(r)) return `${r.slice(0, 4)}-${r.slice(4, 6)}`;
      return '';
    };

    const periods = Array.from(
      new Set(sortedPcList.map(getItemYm).filter(Boolean))
    ).sort().reverse();

    const currentMonthRef = periods[0] || new Date().toISOString().slice(0, 7);
    const activePeriod = pcPeriodFilter === 'INIT' ? currentMonthRef : pcPeriodFilter;

    const periodItems = activePeriod === 'ALL'
      ? sortedPcList
      : sortedPcList.filter(x => getItemYm(x) === activePeriod);

    const periodOutItems = periodItems.filter(x => Number(x.outAmount || 0) > 0);
    const periodOutTotal = periodOutItems.reduce((s, x) => s + Number(x.outAmount || 0), 0);

    // เช็กซ้ำ 3 ด่าน: File ID -> RefNo/PartnerRefNo -> วันที่ + ยอดเงิน
    const extractDriveId = (url) => {
      const m = String(url || '').match(/\/d\/([a-zA-Z0-9_-]{15,})/) || String(url || '').match(/[?&]id=([a-zA-Z0-9_-]{15,})/);
      return m ? m[1] : '';
    };
    const normRef = (v) => String(v || '').replace(/^'/, '').replace(/[\s\-_./\\#:]+/g, '').toLowerCase();

    const recordedFileIds = new Set(pcList.map(p => extractDriveId(p.linkFile)).filter(Boolean));
    const recordedRefs = new Set(
      pcList.map(p => normRef(p.refNo)).filter(r => r.length >= 8)
    );
    const recordedDateAmt = new Set(
      pcList
        .filter(p => Number(p.outAmount || 0) > 0 && p.date)
        .map(p => `${String(p.date).slice(0, 10).replace(/\//g, '-')}|${Number(p.outAmount).toFixed(2)}`)
    );

    const pendingPcDocs = documents.filter(d => {
      if (d.track !== 'PETTY_CASH' || d.pettyCashSubType !== 'Admin' || d.expenseId || d.purchaseId) return false;

      // ด่านที่ 1: เทียบ File ID ของ Google Drive
      const docFid = extractDriveId(d.fileUrl);
      if (docFid && recordedFileIds.has(docFid)) return false;

      // ด่านที่ 2: เทียบเลขที่ทำรายการ (RefNo / PartnerRefNo)
      const docRef = normRef(d.invoiceNo);
      const docPartnerRef = normRef(d.partnerRefNo);
      if ((docRef.length >= 8 && recordedRefs.has(docRef)) || (docPartnerRef.length >= 8 && recordedRefs.has(docPartnerRef))) {
        return false;
      }

      // ด่านที่ 3 (สำรอง): เทียบวันที่ + ยอดเงิน เฉพาะกรณีไม่มีเลขที่รายการยาวๆ
      if (docRef.length < 8 && docPartnerRef.length < 8) {
        const docKey = `${String(d.receiptDate || '').slice(0, 10).replace(/\//g, '-')}|${Number(d.amountThb || d.amount || 0).toFixed(2)}`;
        if (recordedDateAmt.has(docKey)) return false;
      }

      return true;
    });

    const filteredPc = periodItems.filter(item => {
      const q = pcSearch.trim().toLowerCase();
      if (q) {
        const hay = [item.seqNo, item.id, item.date, item.typeDetail, item.memo, item.refNo].join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const formatPeriodLabel = (ym) => {
      if (!ym || ym === 'ALL') return L.pcAllPeriods;
      const clean = ym.replace('-', '');
      if (clean.length === 6) {
        const y = clean.slice(0, 4);
        const m = parseInt(clean.slice(4, 6), 10);
        if (lang === 'EN') {
          const enMonths = ['', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
          return `${enMonths[m] || m} ${y}`;
        }
        if (lang === 'JP') {
          return `${y}年${m}月`;
        }
        const thMonths = ['', 'ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
        return `${thMonths[m] || m} ${y}`;
      }
      return ym;
    };

    const openPcModal = (mode, prefillDoc = null, presetType = '') => {
      setEditingPcRow(null);
      setPcEntryType(mode);
      const dt = prefillDoc?.receiptDate || new Date().toISOString().slice(0, 10);
      setPcForm({
        date: dt,
        amount: prefillDoc ? Number(prefillDoc.amountThb || prefillDoc.amount || 0) : '',
        typeDetail: mode === 'IN'
          ? 'Get money'
          : (presetType || (prefillDoc?.category && prefillDoc.category !== 'Other' ? prefillDoc.category : 'Office supplies')),
        refNo: dt.slice(0, 7).replace(/[-/]/g, ''),
        linkFile: prefillDoc?.fileUrl || '',
        memo: prefillDoc ? `${prefillDoc.supplier || ''} ${prefillDoc.description || ''}`.trim() : '',
        docId: prefillDoc?.id || '',
        docFy: prefillDoc?.fy || '',
        docRow: prefillDoc?.row || ''
      });
      setPcModalOpen(true);
    };

    const openEditPcModal = (item) => {
      const isIn = Number(item.inAmount || 0) > 0;
      setEditingPcRow(item);
      setPcEntryType(isIn ? 'IN' : 'OUT');
      setPcForm({
        date: item.date || new Date().toISOString().slice(0, 10),
        amount: isIn ? item.inAmount : item.outAmount,
        typeDetail: item.typeDetail || (isIn ? 'Get money' : 'Office supplies'),
        refNo: item.refNo || '',
        linkFile: item.linkFile || '',
        memo: item.memo || '',
        docId: '',
        docFy: '',
        docRow: ''
      });
      setPcModalOpen(true);
    };

    const handlePcSubmit = async (e) => {
      e.preventDefault();
      if (!pcForm.amount || Number(pcForm.amount) <= 0) {
        notify(L.pcFieldAmt, 'warning');
        return;
      }
      setSavingPc(true);
      try {
        await savePettyCashEntry({
          target: 'ADMIN',
          isEdit: Boolean(editingPcRow),
          row: editingPcRow?.row || null,
          id: editingPcRow?.id || null,
          entryType: pcEntryType,
          date: pcForm.date,
          amount: Number(pcForm.amount),
          typeDetail: pcForm.typeDetail,
          refNo: pcForm.refNo,
          linkFile: pcForm.linkFile,
          memo: pcForm.memo,
          docId: pcForm.docId,
          docFy: pcForm.docFy,
          docRow: pcForm.docRow
        });
        setEditingPcRow(null);
        setPcModalOpen(false);
      } catch (err) {
        notify(`Error: ${err.message}`, 'error');
      } finally {
        setSavingPc(false);
      }
    };

    const previewBalance = (() => {
      const amt = Math.abs(Number(pcForm.amount) || 0);
      if (editingPcRow) {
        const oldNet = Number(editingPcRow.inAmount || 0) - Number(editingPcRow.outAmount || 0);
        const newNet = pcEntryType === 'IN' ? amt : -amt;
        return latestBalance - oldNet + newNet;
      }
      return pcEntryType === 'IN' ? latestBalance + amt : latestBalance - amt;
    })();

    return (
      <div className="space-y-3.5">
        <div className="bg-white border border-slate-200 rounded-2xl px-3 sm:px-4 py-3 shadow-sm flex flex-wrap xl:flex-nowrap items-center justify-between gap-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full xl:w-auto xl:flex xl:items-center">
            <div className="px-3 py-2 rounded-xl bg-[#F6FCF8] border border-[#0D3A29] min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[10.5px] font-bold text-slate-700 truncate">{L.pcBalTitle}</span>
                <span className="px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[9.5px] font-bold shrink-0">{L.pcBalTag}</span>
              </div>
              <div className="text-base font-black text-[#0D3A29] leading-tight mt-0.5">
                ฿ {latestBalance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
            </div>

            <div className="px-3 py-2 rounded-xl bg-[#FFFDF8] border border-amber-300 min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[10.5px] font-bold text-amber-900 truncate">
                  {L.pcOutTitle} ({formatPeriodLabel(activePeriod)})
                </span>
                <span className="px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[9.5px] font-bold shrink-0">{L.pcOutTag}</span>
              </div>
              <div className="flex items-baseline gap-1.5 mt-0.5">
                <span className="text-base font-black text-amber-700 leading-tight whitespace-nowrap">
                  - ฿ {periodOutTotal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
                <span className="text-[10px] font-semibold text-amber-800/80 whitespace-nowrap">
                  ({periodOutItems.length})
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:flex items-center gap-2 w-full sm:w-auto shrink-0">
            <button
              type="button"
              onClick={() => openPcModal('IN')}
              className="px-3 py-2 sm:py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-300 text-xs font-extrabold inline-flex items-center justify-center gap-1 transition whitespace-nowrap"
            >
              <ArrowDownCircle className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
              <span className="truncate">{L.pcBtnIn}</span>
            </button>
            <button
              type="button"
              onClick={() => openPcModal('OUT')}
              className="px-3 py-2 sm:py-1.5 rounded-xl bg-[#0D3A29] hover:bg-[#15523B] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1 shadow-sm transition whitespace-nowrap"
            >
              <ArrowUpCircle className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
              <span className="truncate">{L.pcBtnOut}</span>
            </button>
          </div>
        </div>

        {pendingPcDocs.length > 0 && (
          <div className="p-3 rounded-xl bg-teal-50/70 border border-teal-200 space-y-2">
            <div className="text-xs font-extrabold text-teal-950">
              {L.pcInboxTitle} ({pendingPcDocs.length} {L.unitSheets})
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
              {pendingPcDocs.map(doc => (
                <div key={doc.id} className="p-2.5 bg-white rounded-lg border border-teal-200 flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <div className="font-bold text-slate-900 truncate">{doc.supplier || doc.fileName}</div>
                    <div className="text-[11px] text-slate-500 truncate">
                      {formatDateYMD(doc.receiptDate)} · ฿{Number(doc.amountThb || doc.amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => openPcModal('OUT', doc)}
                    className="px-3 py-1.5 rounded-lg bg-[#0D3A29] hover:bg-[#15523B] text-white font-bold shrink-0"
                  >
                    {L.pcRecordBtn}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-extrabold text-slate-900 text-sm">
                {L.pcLedgerTitle} ({formatPeriodLabel(activePeriod)} · {filteredPc.length} {L.unitItems})
              </span>
              <span className="text-slate-400 hidden sm:inline">· {L.pcSortTip}</span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={activePeriod}
                onChange={e => setPcPeriodFilter(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-bold text-slate-700"
              >
                <option value="ALL">{L.pcAllPeriods} ({sortedPcList.length})</option>
                {periods.map(p => (
                  <option key={p} value={p}>{formatPeriodLabel(p)}</option>
                ))}
              </select>
              <input
                type="search"
                placeholder={L.pcSearchPlaceholder}
                value={pcSearch}
                onChange={e => setPcSearch(e.target.value)}
                className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white focus:border-emerald-600 focus:outline-none min-w-[200px]"
              />
            </div>
          </div>

          <div
            className="w-full max-w-full overflow-x-auto"
            style={{ WebkitOverflowScrolling: 'touch' }}
          >
            <table className="w-full sm:min-w-[780px] text-xs text-left">
              <thead className="bg-[#DCE6D8] text-slate-800 uppercase text-[10.5px] font-extrabold border-b border-slate-300">
                <tr>
                  <th className="py-2.5 px-3 w-14 hidden sm:table-cell">#</th>
                  <th className="py-2.5 px-2.5 sm:px-3 w-24 sm:w-28">{L.pcColDate}</th>
                  <th className="py-2.5 px-2.5 sm:px-3">{L.pcColDetail}</th>
                  <th className="py-2.5 px-2.5 sm:px-3 text-right text-rose-800 w-28 hidden sm:table-cell">{L.pcColOut}</th>
                  <th className="py-2.5 px-2.5 sm:px-3 text-right text-emerald-800 w-28 hidden sm:table-cell">{L.pcColIn}</th>
                  <th className="py-2.5 px-2.5 sm:px-3 text-right w-24 sm:w-32">{L.pcColBal}</th>
                  <th className="py-2.5 px-2 sm:px-3 text-center w-16 sm:w-20 hidden sm:table-cell">{L.pcColFile}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredPc.length === 0 ? (
                  <tr><td colSpan={7} className="py-10 text-center text-slate-400">{L.pcEmptyText}</td></tr>
                ) : (() => {
                  const totalPcPages = Math.max(1, Math.ceil(filteredPc.length / PAGE_SIZE));
                  const safePcPage = Math.min(pcPage, totalPcPages);
                  const pcSlice = filteredPc.slice((safePcPage - 1) * PAGE_SIZE, safePcPage * PAGE_SIZE);
                  return pcSlice;
                })().map(item => (
                  <tr
                    key={item.id}
                    onClick={() => openEditPcModal(item)}
                    className="hover:bg-emerald-50/60 cursor-pointer transition"
                    title="คลิกเพื่อแก้ไขรายการนี้"
                  >
                    <td className="py-2.5 px-3 font-mono text-slate-400 whitespace-nowrap hidden sm:table-cell">{item.seqNo || item.id}</td>
                    <td className="py-2.5 px-2.5 sm:px-3 font-mono font-semibold text-slate-700 whitespace-nowrap align-top sm:align-middle">
                      <div>{formatDateYMD(item.date)}</div>
                      <div className="text-[10px] text-slate-400 sm:hidden">#{item.seqNo || item.id}</div>
                    </td>
                    <td className="py-2.5 px-2.5 sm:px-3 align-top sm:align-middle">
                      <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                        <span className={`px-2 sm:px-2.5 py-0.5 rounded-full text-[10.5px] sm:text-[11px] font-bold border ${getPcTypeBadgeClass(item.typeDetail, item.inAmount)}`}>
                          {item.typeDetail}
                        </span>
                        {item.memo && <span className="text-slate-700 font-medium text-[11px] sm:text-xs">{item.memo}</span>}
                      </div>
                      <div className="sm:hidden mt-1 flex items-center gap-2 text-[11px]">
                        {item.outAmount > 0 && (
                          <span className="font-bold text-rose-600">- ฿{item.outAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                        )}
                        {item.inAmount > 0 && (
                          <span className="font-bold text-emerald-700">+ ฿{item.inAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                        )}
                        {item.linkFile && (
                          <a
                            href={item.linkFile}
                            target="_blank"
                            rel="noreferrer"
                            onClick={e => e.stopPropagation()}
                            className="text-emerald-700 font-bold underline inline-flex items-center gap-0.5 ml-auto"
                          >
                            <span>{L.pcViewBill}</span>
                            <ExternalLink className="w-2.5 h-2.5" />
                          </a>
                        )}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-right font-bold text-rose-600 whitespace-nowrap hidden sm:table-cell">
                      {item.outAmount > 0 ? `- ฿${item.outAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })}` : '—'}
                    </td>
                    <td className="py-2.5 px-3 text-right font-bold text-emerald-700 whitespace-nowrap hidden sm:table-cell">
                      {item.inAmount > 0 ? `+ ฿${item.inAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })}` : '—'}
                    </td>
                    <td className="py-2.5 px-2.5 sm:px-3 text-right font-extrabold text-slate-900 whitespace-nowrap align-top sm:align-middle">
                      ฿{Number(item.balance || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-2.5 px-3 text-center whitespace-nowrap hidden sm:table-cell">
                      {item.linkFile ? (
                        <a
                          href={item.linkFile}
                          target="_blank"
                          rel="noreferrer"
                          onClick={e => e.stopPropagation()}
                          className="px-2 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-bold inline-flex items-center gap-1"
                        >
                          <span>{L.pcViewBill}</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      ) : (
                        <span className="text-slate-300">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {filteredPc.length > PAGE_SIZE && (() => {
            const totalPcPages = Math.max(1, Math.ceil(filteredPc.length / PAGE_SIZE));
            const safePcPage = Math.min(pcPage, totalPcPages);
            return (
              <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="text-slate-600 font-semibold">
                  {lang === 'EN'
                    ? `Showing ${((safePcPage - 1) * PAGE_SIZE) + 1}–${Math.min(safePcPage * PAGE_SIZE, filteredPc.length)} of ${filteredPc.length}`
                    : lang === 'JP'
                    ? `${filteredPc.length} 件中 ${((safePcPage - 1) * PAGE_SIZE) + 1}–${Math.min(safePcPage * PAGE_SIZE, filteredPc.length)} 件を表示`
                    : `แสดง ${((safePcPage - 1) * PAGE_SIZE) + 1}–${Math.min(safePcPage * PAGE_SIZE, filteredPc.length)} จากทั้งหมด ${filteredPc.length} ${L.unitItems}`}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={safePcPage <= 1}
                    onClick={() => setPcPage(p => Math.max(1, p - 1))}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 font-bold text-slate-700 disabled:opacity-40"
                  >
                    ← {lang === 'EN' ? 'Prev' : lang === 'JP' ? '前へ' : 'ก่อนหน้า'}
                  </button>
                  <span className="px-2.5 py-1 rounded-lg bg-[#0D3A29] text-white font-extrabold">
                    {safePcPage} / {totalPcPages}
                  </span>
                  <button
                    type="button"
                    disabled={safePcPage >= totalPcPages}
                    onClick={() => setPcPage(p => Math.min(totalPcPages, p + 1))}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 font-bold text-slate-700 disabled:opacity-40"
                  >
                    {lang === 'EN' ? 'Next' : lang === 'JP' ? '次へ' : 'ถัดไป'} →
                  </button>
                </div>
              </div>
            );
          })()}
        </div>

        {pcModalOpen && (() => {
          const rawLink = String(pcForm.linkFile || editingPcRow?.linkFile || '').trim();
          const isValidUrl = /^https?:\/\//i.test(rawLink);
          const showPreview = Boolean(editingPcRow || isValidUrl);

          return (
            <Modal
              title={
                editingPcRow
                  ? `✏️ แก้ไขรายการ #${editingPcRow.seqNo || editingPcRow.id} (Admin)`
                  : (pcEntryType === 'IN' ? L.pcModalInTitle : L.pcModalOutTitle)
              }
              onClose={() => { setEditingPcRow(null); setPcModalOpen(false); }}
              maxWidth={showPreview ? 'max-w-5xl' : 'max-w-xl'}
            >
              <div className={`grid grid-cols-1 ${showPreview ? 'md:grid-cols-12 gap-5' : ''} max-h-[82vh] overflow-y-auto text-xs`}>
                {showPreview && (
                  <div className="md:col-span-6 bg-slate-50 border border-slate-200 rounded-xl overflow-hidden min-h-[420px] flex flex-col">
                    <div className="px-3 py-2 bg-slate-100 border-b flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-700 truncate">
                        {editingPcRow?.memo || pcForm.memo || editingPcRow?.typeDetail || pcForm.typeDetail || 'พรีวิวใบเสร็จ'}
                      </span>
                      {isValidUrl && (
                        <a
                          href={rawLink}
                          target="_blank"
                          rel="noreferrer"
                          className="text-emerald-700 font-bold hover:underline inline-flex items-center gap-1 shrink-0"
                        >
                          <span>เปิดแท็บใหม่</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                    <DrivePreviewBox
                      url={rawLink}
                      label={editingPcRow?.memo || pcForm.memo || 'พรีวิวใบเสร็จ'}
                      date={pcForm.date || editingPcRow?.date}
                      memo={pcForm.memo || editingPcRow?.memo}
                      typeDetail={pcForm.typeDetail || editingPcRow?.typeDetail}
                      amount={pcForm.amount || editingPcRow?.outAmount || editingPcRow?.inAmount}
                    />
                  </div>
                )}

                <form
                  onSubmit={handlePcSubmit}
                  className={`${showPreview ? 'md:col-span-6' : ''} space-y-3.5 flex flex-col justify-between`}
                >
                  <div className="space-y-3.5">
                    <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl">
                      <button
                        type="button"
                        onClick={() => { setPcEntryType('OUT'); setPcForm(f => ({ ...f, typeDetail: f.typeDetail === 'Get money' ? 'Office supplies' : f.typeDetail })); }}
                        className={`py-2 rounded-lg font-extrabold transition ${pcEntryType === 'OUT' ? 'bg-rose-600 text-white shadow-sm' : 'text-slate-600'}`}
                      >
                        {L.pcToggleOut}
                      </button>
                      <button
                        type="button"
                        onClick={() => { setPcEntryType('IN'); setPcForm(f => ({ ...f, typeDetail: 'Get money' })); }}
                        className={`py-2 rounded-lg font-extrabold transition ${pcEntryType === 'IN' ? 'bg-emerald-700 text-white shadow-sm' : 'text-slate-600'}`}
                      >
                        {L.pcToggleIn}
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="font-bold text-slate-600">{L.pcFieldDate}</label>
                        <DateInputYMD
                          required
                          value={pcForm.date}
                          onChange={val => setPcForm({ ...pcForm, date: val, refNo: val.slice(0, 7).replace(/[-/]/g, '') })}
                          className="mt-1 px-3 py-2 border rounded-lg font-semibold"
                        />
                      </div>
                      <div>
                        <label className="font-bold text-slate-600">{L.pcFieldAmt}</label>
                        <input
                          type="number"
                          step="0.01"
                          required
                          autoFocus
                          placeholder="0.00"
                          value={pcForm.amount}
                          onChange={e => setPcForm({ ...pcForm, amount: e.target.value })}
                          className="w-full mt-1 px-3 py-2 border rounded-lg font-black text-base text-slate-900"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="font-bold text-slate-600">{L.pcFieldType}</label>
                      <select
                        required
                        value={pcForm.typeDetail}
                        onChange={e => setPcForm({ ...pcForm, typeDetail: e.target.value })}
                        className="w-full mt-1 px-3 py-2 border rounded-lg font-semibold bg-white"
                      >
                        <option value="Office supplies">Office supplies</option>
                        <option value="Maid - Cleaning">Maid - Cleaning</option>
                        <option value="Transportation fee">Transportation fee</option>
                        <option value="DHL - Delivery fee">DHL - Delivery fee</option>
                        <option value="Thai post - Delivery fee">Thai post - Delivery fee</option>
                        <option value="Give to Selling">Give to Selling</option>
                        <option value="Get money">Get money</option>
                        <option value="Other">Other</option>
                        {pcForm.typeDetail && ![
                          'Office supplies',
                          'Maid - Cleaning',
                          'Transportation fee',
                          'DHL - Delivery fee',
                          'Thai post - Delivery fee',
                          'Give to Selling',
                          'Get money',
                          'Other'
                        ].includes(pcForm.typeDetail) && (
                          <option value={pcForm.typeDetail}>{pcForm.typeDetail}</option>
                        )}
                      </select>
                    </div>

                    <div>
                      <label className="font-bold text-slate-600">{L.pcFieldMemo}</label>
                      <input
                        type="text"
                        value={pcForm.memo}
                        onChange={e => setPcForm({ ...pcForm, memo: e.target.value })}
                        placeholder={L.pcMemoPlaceholder}
                        className="w-full mt-1 px-3 py-2 border rounded-lg"
                      />
                    </div>

                    <div>
                      <label className="font-bold text-slate-600">{L.pcFieldLink}</label>
                      <input
                        type="url"
                        value={pcForm.linkFile}
                        onChange={e => setPcForm({ ...pcForm, linkFile: e.target.value })}
                        placeholder="https://drive.google.com/file/d/.../view"
                        className="w-full mt-1 px-3 py-2 border rounded-lg"
                      />
                    </div>

                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                      <span className="text-slate-600 font-bold">{L.pcPreviewBalLabel}</span>
                      <div className="text-right">
                        <span className="text-xs text-slate-400 mr-2">฿{latestBalance.toLocaleString('en-US', { minimumFractionDigits: 2 })} ➔</span>
                        <span className={`text-base font-black ${previewBalance < 0 ? 'text-rose-600' : 'text-[#0D3A29]'}`}>
                          ฿{previewBalance.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 pt-3 border-t">
                    <button
                      type="button"
                      onClick={() => { setEditingPcRow(null); setPcModalOpen(false); }}
                      className="px-4 py-2 rounded-xl border border-slate-300 font-bold hover:bg-slate-50"
                    >
                      {L.cancelBtn}
                    </button>
                    <button
                      type="submit"
                      disabled={savingPc}
                      className="px-5 py-2 rounded-xl bg-[#0D3A29] hover:bg-[#15523B] text-white font-extrabold disabled:opacity-50"
                    >
                      {savingPc ? L.saving : (editingPcRow ? '✓ บันทึกการแก้ไข' : L.pcSubmitBtn)}
                    </button>
                  </div>
                </form>
              </div>
            </Modal>
          );
        })()}
      </div>
    );
  }

  // 5. SUMMARY / 6. ARCHIVE / 7. SETTINGS
   // 5. SUMMARY (สรุปภาพรวมรายจ่าย พร้อมกราฟและตัวกรองเดือน)

  if (activeMenu === 'summary') {
    const getYm = (d) => String(d || '').replace(/\//g, '-').slice(0, 7);

    // กรองตามเดือนที่เลือก (ถ้าว่าง = ดูทั้งหมด)
    const scopedExpenses = summaryMonth
      ? enrichedExpenses.filter(e => getYm(e.docDate || e.paymentDate) === summaryMonth)
      : enrichedExpenses;
    const totalAmt = scopedExpenses.reduce((s, e) => s + Number(e.grossAmount || 0), 0);
    const paidList = scopedExpenses.filter(e => e.status === 'Paid');
    const waitingList = scopedExpenses.filter(e => e.status === 'Waiting Payment');
    const paidAmt = paidList.reduce((s, e) => s + Number(e.netPayable || e.grossAmount || 0), 0);
    const waitingAmt = waitingList.reduce((s, e) => s + Number(e.netPayable || e.grossAmount || 0), 0);

    // แยกยอดตาม Track (สำหรับกราฟโดนัท)

    const companyAmt = scopedExpenses.filter(e => e.originType === 'COMPANY_DIRECT').reduce((s, e) => s + Number(e.grossAmount || 0), 0);
    const staffAmt = scopedExpenses.filter(e => e.originType === 'STAFF_REIMBURSEMENT').reduce((s, e) => s + Number(e.grossAmount || 0), 0);
    const pettyAmt = scopedExpenses.filter(e => String(e.originType || '').startsWith('PETTY_CASH')).reduce((s, e) => s + Number(e.grossAmount || 0), 0);
    const trackTotal = Math.max(companyAmt + staffAmt + pettyAmt, 1);
    const companyPct = Math.round((companyAmt / trackTotal) * 100);
    const staffPct = Math.round((staffAmt / trackTotal) * 100);
    const pettyPct = Math.max(0, 100 - companyPct - staffPct);

    // ข้อมูลกราฟแท่งเปรียบเทียบรายเดือน (6 เดือนล่าสุดจากข้อมูลจริง)

    const monthlyMap = {};
    enrichedExpenses.forEach(e => {
      const ym = getYm(e.docDate || e.paymentDate);
      if (!/^\d{4}-\d{2}$/.test(ym)) return;
      if (!monthlyMap[ym]) monthlyMap[ym] = { ym, paid: 0, waiting: 0, total: 0 };
      const amt = Number(e.grossAmount || 0);
      monthlyMap[ym].total += amt;
      if (e.status === 'Paid') monthlyMap[ym].paid += Number(e.netPayable || amt);
      else if (e.status === 'Waiting Payment') monthlyMap[ym].waiting += Number(e.netPayable || amt);
    });
    const monthlyBars = Object.values(monthlyMap)
      .sort((a, b) => a.ym.localeCompare(b.ym))
      .slice(-6);
    const maxBarVal = Math.max(...monthlyBars.map(m => m.total), 1);

    // รายการในตารางด้านล่าง
    const tableList = (summaryTab === 'WAITING' ? waitingList : paidList)
      .sort((a, b) => String(b.paymentDate || b.docDate || '').localeCompare(String(a.paymentDate || a.docDate || '')))
      .slice(0, 10);
    return (
      <div className="space-y-4">
        {/* แถบตัวกรองเดือน */}
        <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="font-extrabold text-sm text-slate-900">สรุปภาพรวมรายจ่าย (Summary Dashboard)</div>
            <div className="text-[11px] text-slate-500">
              {summaryMonth ? `ข้อมูลประจำเดือน ${summaryMonth}` : 'แสดงข้อมูลรวมทั้งหมดทุกเดือน'} · {scopedExpenses.length} {L.unitItems}
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <input
              type="month"
              value={summaryMonth}
              onChange={e => setSummaryMonth(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-slate-300 bg-slate-50 font-semibold"
            />
            {summaryMonth && (
              <button
                type="button"
                onClick={() => setSummaryMonth('')}
                className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 font-bold text-slate-700">
                {L.allMonths}
              </button>
            )}
          </div>
        </div>

        {/* KPI Cards 3 ใบหลัก */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <KpiCard badge={t.summaryTotal} amount={totalAmt} />
          <KpiCard badge={t.summaryPaid} badgeColor="bg-emerald-100 text-emerald-800" amountColor="text-emerald-700" amount={paidAmt} />
          <KpiCard badge={t.summaryUnpaid} badgeColor="bg-amber-100 text-amber-800" amountColor="text-amber-600" amount={waitingAmt} />
        </div>

        {/* โซนกราฟ: แท่งเปรียบเทียบรายเดือน + โดนัทแยกตาม Track */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* กราฟแท่งรายเดือน */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between mb-4">
              <div>
                <div className="font-extrabold text-sm text-slate-900">แนวโน้มรายจ่ายรายเดือน</div>
                <div className="text-[11px] text-slate-400">ย้อนหลังสูงสุด 6 เดือน (คลิกแท่งเพื่อกรองเดือน)</div>
              </div>
              <div className="flex items-center gap-3 text-[11px] font-bold">
                <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-[#0D3A29] inline-block" />จ่ายแล้ว</span>
                <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-amber-400 inline-block" />รอจ่าย</span>
              </div>
            </div>

            {monthlyBars.length === 0 ? (
              <div className="h-44 flex items-center justify-center text-xs text-slate-400">ยังไม่มีข้อมูลรายเดือน</div>
            ) : (
              <div className="h-48 flex items-end justify-around gap-3 pt-4 border-b border-slate-200">
                {monthlyBars.map(m => {
                  const totalH = Math.max(8, Math.round((m.total / maxBarVal) * 100));
                  const paidH = m.total > 0 ? Math.round((m.paid / m.total) * 100) : 0;
                  const active = summaryMonth === m.ym;
                  return (
                    <button
                      key={m.ym}
                      type="button"
                      onClick={() => setSummaryMonth(active ? '' : m.ym)}
                      className={`flex-1 flex flex-col items-center gap-1.5 group focus:outline-none ${active ? 'opacity-100' : 'opacity-90 hover:opacity-100'}`}
                      title={`${m.ym}: รวม ฿${m.total.toLocaleString('en-US', { minimumFractionDigits: 2 })}`}
                    >
                      <span className="text-[10px] font-bold text-slate-600 group-hover:text-[#0D3A29]">
                        ฿{m.total >= 1000 ? `${(m.total / 1000).toFixed(1)}k` : m.total.toFixed(0)}
                      </span>
                      <div
                        className={`w-full max-w-[44px] rounded-t-lg overflow-hidden bg-amber-400 flex flex-col justify-end transition-all ${active ? 'ring-2 ring-[#0D3A29]' : ''}`}
                        style={{ height: `${totalH}%` }}
                      >
                        <div className="w-full bg-[#0D3A29]" style={{ height: `${paidH}%` }} />
                      </div>
                      <span className={`text-[11px] font-mono ${active ? 'font-black text-[#0D3A29]' : 'text-slate-500'}`}>
                        {m.ym.slice(2)}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* กราฟโดนัทแยกตามประเภท (Track) */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between">
            <div className="mb-3">
              <div className="font-extrabold text-sm text-slate-900">สัดส่วนแยกตามประเภท</div>
              <div className="text-[11px] text-slate-400">บิลบริษัท · เบิกพนักงาน · เงินสดย่อย</div>
            </div>
            <div className="flex flex-col sm:flex-row items-center gap-5 my-auto">
              <div
                className="w-36 h-36 rounded-full flex items-center justify-center shrink-0"
                style={{
                  background: `conic-gradient(#0D3A29 0% ${companyPct}%, #7C3AED ${companyPct}% ${companyPct + staffPct}%, #0D9488 ${companyPct + staffPct}% 100%)`
                }}
              >
                <div className="w-24 h-24 rounded-full bg-white flex flex-col items-center justify-center text-center shadow-inner">
                  <span className="text-[10px] text-slate-400 font-bold">รวมทั้งหมด</span>
                  <span className="text-xs font-black text-slate-900">
                    ฿{totalAmt >= 1000 ? `${(totalAmt / 1000).toFixed(1)}k` : totalAmt.toFixed(0)}
                  </span>
                </div>
              </div>
              <div className="flex-1 w-full space-y-2.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 font-semibold text-slate-700">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#0D3A29]" /> บิลบริษัท ({companyPct}%)
                  </span>
                  <span className="font-extrabold text-slate-900">฿{companyAmt.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 font-semibold text-slate-700">
                    <span className="w-2.5 h-2.5 rounded-full bg-violet-600" /> เบิกพนักงาน ({staffPct}%)
                  </span>
                  <span className="font-extrabold text-slate-900">฿{staffAmt.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 font-semibold text-slate-700">
                    <span className="w-2.5 h-2.5 rounded-full bg-teal-600" /> เงินสดย่อย ({pettyPct}%)
                  </span>
                  <span className="font-extrabold text-slate-900">฿{pettyAmt.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ตารางรายการด้านล่าง */}
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs">
              <button
                type="button"
                onClick={() => setSummaryTab('WAITING')}
                className={`px-3.5 py-1.5 rounded-lg font-extrabold transition ${
                  summaryTab === 'WAITING' ? 'bg-amber-500 text-slate-950' : 'bg-white border border-slate-300 text-slate-600'
                }`}
              >

                ⏳ รอชำระเงิน ({waitingList.length})
              </button>
              <button
                type="button"
                onClick={() => setSummaryTab('PAID')}
                className={`px-3.5 py-1.5 rounded-lg font-extrabold transition ${
                  summaryTab === 'PAID' ? 'bg-[#0D3A29] text-white' : 'bg-white border border-slate-300 text-slate-600'
                }`}
              >
                ✓ ชำระแล้วล่าสุด ({paidList.length})
              </button>
            </div>
            <button
              type="button"
              onClick={() => setActiveMenu('payments')}
              className="text-xs font-bold text-[#0D3A29] hover:underline"
            >
              ไปหน้าการชำระเงินทั้งหมด →
            </button>
          </div>
          <DataTable
            data={tableList}
            emptyText={summaryTab === 'WAITING' ? 'ไม่มีรายการรอชำระเงิน' : 'ไม่มีรายการที่ชำระแล้วในช่วงนี้'}
            columns={[
              { header: t.colRefNo, nowrap: true, render: e => <span className="font-mono font-bold text-[#0D3A29]">{e.settlementId || e.shortId}</span> },
              { header: 'วันที่', nowrap: true, render: e => formatDateYMD(summaryTab === 'PAID' ? (e.paymentDate || e.docDate) : e.docDate) },
              { header: t.colPayee, accessor: 'supplier' },
              { header: t.colDescription, accessor: 'title' },
              { header: L.colAmount, align: 'right', nowrap: true, render: e => <span className="font-extrabold">฿ {Number(e.netPayable || e.grossAmount || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}</span> },
              {
                header: t.colActions,
                align: 'right',
                nowrap: true,
                render: e => (
                  <button
                    type="button"
                    onClick={() => { setActiveMenu('payments'); openPaymentDetail(e); }}
                    className="px-3 py-1.5 rounded-lg bg-[#0D3A29] hover:bg-[#15523B] text-white text-xs font-bold"
                  >
                    {e.status === 'Paid' ? 'ดูหลักฐาน' : 'จ่ายเงิน →'}
                  </button>
                )
              }
            ]}
          />
        </div>
      </div>
    );
  }
  if (activeMenu === 'settings' || activeMenu === 'archive') {
    const filteredDocs = documents.filter(d =>
      String(d.supplier || '').toLowerCase().includes(archiveQuery.toLowerCase()) ||
      String(d.fileName || '').toLowerCase().includes(archiveQuery.toLowerCase()) ||
      String(d.id || '').toLowerCase().includes(archiveQuery.toLowerCase())
    );
    const filteredSuppliers = suppliers.filter(s =>
      String(s.name || '').toLowerCase().includes(supplierQuery.toLowerCase()) ||
      String(s.id || '').toLowerCase().includes(supplierQuery.toLowerCase()) ||
      String(s.taxId || '').toLowerCase().includes(supplierQuery.toLowerCase())
    );

    return (
      <div className="space-y-4">
        <div className="bg-white p-2 rounded-xl border border-slate-200 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSettingsTab('SUPPLIERS')}
            className={`px-4 py-2 rounded-lg text-xs font-extrabold transition ${
              settingsTab === 'SUPPLIERS' ? 'bg-[#0D3A29] text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            🏢 {t.suppliers || 'Suppliers'} ({suppliers.length})
          </button>
          <button
            type="button"
            onClick={() => setSettingsTab('ARCHIVE')}
            className={`px-4 py-2 rounded-lg text-xs font-extrabold transition ${
              settingsTab === 'ARCHIVE' ? 'bg-[#0D3A29] text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            🗂️ {t.archive || 'คลังเอกสาร'} ({documents.length})
          </button>
          <button
            type="button"
            onClick={() => setSettingsTab('SYSTEM')}
            className={`px-4 py-2 rounded-lg text-xs font-extrabold transition ${
              settingsTab === 'SYSTEM' ? 'bg-[#0D3A29] text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            ⚙️ ตั้งค่าระบบ & โฟลเดอร์ (System)
          </button>
        </div>

        {settingsTab === 'SUPPLIERS' && (
          <div className="space-y-3">
            <div className="bg-white p-3.5 rounded-xl border relative max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-6 top-6" />
              <input
                type="text"
                placeholder="🔍 ค้นหาชื่อคู่ค้า, รหัส Supplier, เลขผู้เสียภาษี..."
                value={supplierQuery}
                onChange={e => setSupplierQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 border rounded-lg text-xs"
              />
            </div>
            <DataTable
              data={filteredSuppliers}
              columns={[
                { header: 'Supplier ID', accessor: 'id', nowrap: true },
                { header: 'SME Move ID', accessor: 'smeId', nowrap: true },
                { header: t.colSupplier, render: s => <span className="font-bold text-slate-900">{s.name}</span> },
                { header: 'Tax ID', render: s => <span className="font-mono text-slate-600">{s.taxId || '—'}</span>, nowrap: true }
              ]}
            />
          </div>
        )}

        {settingsTab === 'ARCHIVE' && (
          <div className="space-y-3">
            <div className="bg-white p-3.5 rounded-xl border relative max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-6 top-6" />
              <input
                type="text"
                placeholder={t.archiveSearchPlaceholder}
                value={archiveQuery}
                onChange={e => setArchiveQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 border rounded-lg text-xs"
              />
            </div>
            <DataTable
              data={filteredDocs}
              columns={[
                { header: t.colDocId, accessor: 'id', nowrap: true },
                { header: t.colDocTrack, nowrap: true, render: d => renderTrackBadge(d.track) },
                {
                  header: t.colFileName,
                  nowrap: true,
                  render: d => d.fileUrl ? (
                    <a href={d.fileUrl} target="_blank" rel="noreferrer" className="font-bold text-emerald-800 hover:underline inline-flex items-center gap-1">
                      <span>{d.fileName || d.id}</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  ) : (
                    <span className="font-bold text-slate-700">{d.fileName || d.id}</span>
                  )
                },
                { header: t.colDocType, accessor: 'docType', nowrap: true },
                { header: t.colSupplier, accessor: 'supplier' },
                { header: t.colAmountThb, align: 'right', nowrap: true, render: d => `THB ${Number(d.amountThb || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` },
                { header: t.colLinkedExp, render: d => d.expenseId || '-', nowrap: true }
              ]}
            />
          </div>
        )}

        {settingsTab === 'SYSTEM' && (
          <div className="bg-white p-6 rounded-xl border grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div className="p-4 border rounded-xl">
              <div className="font-bold">Google Drive 3 Inboxes & Monthly Archive</div>
              <div className="text-xs text-slate-500 font-mono mt-1 space-y-0.5">
                <div>1. _INBOX_Company_Expenses (COMPANY)</div>
                <div>2. _INBOX_Staff_Expenses (STAFF)</div>
                <div>3. _INBOX_Petty_Cash (PETTY_CASH)</div>
                <div className="text-emerald-700 font-bold pt-1">➔ Archive: _INBOX_Accounting_Documents / YYYY_M</div>
              </div>
            </div>
            <div className="p-4 border rounded-xl">
              <div className="font-bold">Databases & System Version</div>
              <div className="text-xs text-slate-600 mt-1 space-y-1">
                <div className="text-emerald-700 font-bold">FIT THAI Accounting Dashboard R1.9.1 (Petty Cash Compact UI + 3 Languages)</div>
                <div>• DS_Expense · DB_Purchase · DB_Petty_Cash · TD_Accounting_Document</div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return null;
}

function CompanyExpenseForm({ t, L, sourceDoc, initialTemplate, suppliers, templates, onCancel, onSave }) {
  const { notify, refreshAllData } = useAccounting();
  const [tplId, setTplId] = useState(initialTemplate?.id || initialTemplate?.ID || '');
  const [saveAsTemplate, setSaveAsTemplate] = useState(false);
  const [savingForm, setSavingForm] = useState(false);
  const [form, setForm] = useState({
    docDate: sourceDoc?.receiptDate || new Date().toISOString().slice(0, 10),
    supplier: initialTemplate?.supplier || initialTemplate?.Partner_Name || sourceDoc?.supplier || '',
    title: initialTemplate?.reasonMemo || initialTemplate?.title || initialTemplate?.Title || sourceDoc?.description || '',
    department: initialTemplate?.department || 'General',
    category: initialTemplate?.accountCode || initialTemplate?.Accounts_Title || sourceDoc?.category || 'Other',
    paymentMethod: 'Bank_Transfer',
    grossAmount: sourceDoc?.amountThb || Number(initialTemplate?.defaultAmount || initialTemplate?.Grand_Total_Amount_THB || 0),
    vatAmount: sourceDoc?.vat || 0,
    whtAmount: Number(initialTemplate?.whtAmount || initialTemplate?.WHT_THB || sourceDoc?.wht || 0)
  });

  useEffect(() => {
    if (initialTemplate?.remarkMemo) {
      notify(L.tplConditionToast.replace('{remark}', initialTemplate.remarkMemo), 'warning');
    }
  }, [initialTemplate, L.tplConditionToast, notify]);

  const validTemplates = useMemo(
    () => (templates || []).filter(tpl => String(tpl.title || tpl.Title || '').trim() !== ''),
    [templates]
  );

  const applyTemplate = () => {
    const tpl = validTemplates.find(x => String(x.id || x.ID) === String(tplId));
    if (!tpl) return;
    setForm(prev => ({
      ...prev,
      supplier: tpl.supplier || prev.supplier,
      title: tpl.reasonMemo || tpl.title || tpl.Title || prev.title,
      department: tpl.department || prev.department,
      category: tpl.accountCode || tpl.Accounts_Title || prev.category,
      grossAmount: prev.grossAmount || Number(tpl.defaultAmount || tpl.Grand_Total_Amount_THB || 0),
      whtAmount: Number(tpl.whtAmount || tpl.WHT_THB || prev.whtAmount || 0)
    }));
    if (tpl.remarkMemo) {
      notify(L.tplConditionToast.replace('{remark}', tpl.remarkMemo), 'warning');
    }
  };

  const handleSaveSubmit = async () => {
    setSavingForm(true);
    try {
      if (saveAsTemplate) {
        const tplRes = await callGAS('saveStandardTemplate', { templateData: form });
        if (tplRes?.saved) {
          notify(L.tplSavedToast.replace('{title}', tplRes.title));
          refreshAllData(true);
        }
      }
      onSave(form);
    } finally {
      setSavingForm(false);
    }
  };

  return (
    <div className="bg-white rounded-xl border p-6 space-y-5 max-w-3xl mx-auto">
      <div className="flex justify-between items-center border-b pb-3">
        <button onClick={onCancel} className="px-3 py-1.5 border rounded-lg text-xs">←</button>
        <h2 className="font-bold text-lg">{t.addExpenseDirectBtn}</h2>
      </div>
      <div className="p-3 bg-slate-50 rounded-xl flex items-center justify-between gap-2 text-xs">
        <span className="font-bold">{t.tabTemplates}:</span>
        <div className="flex gap-2">
          <select value={tplId} onChange={e => setTplId(e.target.value)} className="px-3 py-1.5 border rounded-lg bg-white">
            <option value="">-- Select --</option>
            {validTemplates.map(tpl => (
              <option key={tpl.id || tpl.ID} value={tpl.id || tpl.ID}>
                {String(tpl.title || tpl.Title).trim()}
              </option>
            ))}
          </select>
          <button type="button" onClick={applyTemplate} className="px-3 py-1.5 bg-slate-900 text-white rounded-lg font-bold">Apply</button>
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
        <div>
          <label className="text-xs text-slate-500">{t.colDocDate} *</label>
          <DateInputYMD
            value={form.docDate}
            onChange={val => setForm({ ...form, docDate: val })}
            className="mt-1 px-3 py-2 border rounded-lg"
          />
        </div>
        <div>
          <label className="text-xs text-slate-500">{t.colSupplier} *</label>
          <input type="text" list="sup-list" value={form.supplier} onChange={e => setForm({ ...form, supplier: e.target.value })} className="w-full mt-1 px-3 py-2 border rounded-lg" />
          <datalist id="sup-list">{suppliers.map(s => <option key={s.id || s.ID} value={s.name || s.Partner_Name} />)}</datalist>
        </div>
        <div className="md:col-span-2">
          <label className="text-xs text-slate-500">{t.colExpenseTitle} *</label>
          <input type="text" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} className="w-full mt-1 px-3 py-2 border rounded-lg" />
        </div>
        <div>
          <label className="text-xs text-slate-500">{t.colAmountThb}</label>
          <input type="number" value={form.grossAmount} onChange={e => setForm({ ...form, grossAmount: Number(e.target.value) })} className="w-full mt-1 px-3 py-2 border rounded-lg font-bold" />
        </div>
        <div>
          <label className="text-xs text-slate-500">WHT (THB)</label>
          <input type="number" value={form.whtAmount} onChange={e => setForm({ ...form, whtAmount: Number(e.target.value) })} className="w-full mt-1 px-3 py-2 border rounded-lg bg-amber-50/40" />
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t">
        <label className="flex items-center gap-2 text-xs font-semibold text-emerald-950 bg-emerald-50/80 border border-emerald-200 px-3 py-2 rounded-xl cursor-pointer">
          <input
            type="checkbox"
            checked={saveAsTemplate}
            onChange={e => setSaveAsTemplate(e.target.checked)}
            className="rounded border-emerald-400 text-[#0D3A29] focus:ring-[#0D3A29]"
          />
          <span>{L.saveAsTplLabel}</span>
        </label>
        <button
          type="button"
          disabled={savingForm}
          onClick={handleSaveSubmit}
          className="px-5 py-2 bg-[#0F4C3A] hover:bg-[#15604A] text-white rounded-xl text-xs font-bold disabled:opacity-50"
        >
          {savingForm ? L.saving : '✓ Save'}
        </button>
      </div>
    </div>
  );
}