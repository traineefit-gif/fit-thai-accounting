// ============================================================================
// STAFF MODULE (Real File Upload + Claim Creation + Scrollable Settlement Modal + Payment Slip)
// ตำแหน่งไฟล์ในโปรเจกต์: src/pages/StaffModule.jsx
// ============================================================================

import React, { useState, useRef } from 'react';
import { Upload, CheckCircle2, ArrowRight, Search, ExternalLink, Receipt, FileText, Loader2, Eye, EyeOff } from 'lucide-react';
import { useAccounting } from '../../context/AccountingContext';
import { DataTable, StatusBadge, Modal } from '../common/SharedUI';

const CLAIM_UI = {
  TH: {
    uploadingBtn: 'กำลังอัปโหลด & AI อ่าน...',
    claimTitleLabel: 'หัวข้อใบเบิก / รอบค่าใช้จ่าย (ไม่บังคับ)',
    claimTitlePlaceholder: 'เช่น เบิกค่าเดินทาง & ทางด่วน เดือน ต.ค. 2026',
    selectedListHeader: 'รายการใบเสร็จที่จะรวมในใบเบิกนี้',
    cancelBtn: 'ยกเลิก',
    submitClaimBtn: 'ยืนยันส่งใบเบิก →',
    searchClaimPlaceholder: 'ค้นหาร้านค้า, วันที่, รายละเอียด หรือยอดเงิน...',
    viewBillBtn: 'ดูบิล',
    showingPrefix: 'แสดง',
    ofText: 'จาก',
    closeWindowBtn: 'ปิดหน้าต่าง'
  },
  EN: {
    uploadingBtn: 'Uploading & AI Reading...',
    claimTitleLabel: 'Settlement Title / Period (Optional)',
    claimTitlePlaceholder: 'e.g., Travel & Tollway Reimbursement Oct 2026',
    selectedListHeader: 'Receipts included in this claim',
    cancelBtn: 'Cancel',
    submitClaimBtn: 'Confirm & Submit Claim →',
    searchClaimPlaceholder: 'Search supplier, date, description, or amount...',
    viewBillBtn: 'View Bill',
    showingPrefix: 'Showing',
    ofText: 'of',
    closeWindowBtn: 'Close'
  },
  JP: {
    uploadingBtn: 'アップロード＆AI読み取り中...',
    claimTitleLabel: '精算タイトル / 対象期間（任意）',
    claimTitlePlaceholder: '例：2026年10月 交通費・高速代精算',
    selectedListHeader: 'この精算に含める領収書一覧',
    cancelBtn: 'キャンセル',
    submitClaimBtn: '精算を確定して提出 →',
    searchClaimPlaceholder: '取引先・日付・明細・金額で検索...',
    viewBillBtn: '領収書表示',
    showingPrefix: '表示中',
    ofText: '/',
    closeWindowBtn: '閉じる'
  }
};

export default function StaffModule() {
  const { 
    activeMenu, lang, t, documents, settlements, suppliers, uploadingReceipt,
    uploadStaffReceipt, confirmStaffReceipt, submitSettlement 
  } = useAccounting();

  const C = CLAIM_UI[lang] || CLAIM_UI.TH;
  const fileInputRef = useRef(null);

  const [selectedIds, setSelectedIds] = useState([]);
  const [editingDoc, setEditingDoc] = useState(null);
  const [showClaimModal, setShowClaimModal] = useState(false);
  const [claimTitle, setClaimTitle] = useState('');
  const [viewingSet, setViewingSet] = useState(null);
  const [setSearchQuery, setSetSearchQuery] = useState('');
  const [previewingBillDoc, setPreviewingBillDoc] = useState(null);

  if (activeMenu === 'my-expenses') {
    const staffDocs = documents.filter(d => d.track === 'STAFF');
    const pending = staffDocs.filter(d => d.status === 'Pending' || d.status === 'Pending Review');
    const confirmed = staffDocs.filter(d => d.status === 'Confirmed');
    const selectedDocs = staffDocs.filter(d => selectedIds.includes(d.id));
    const selectedTotal = selectedDocs.reduce((s, d) => s + Number(d.amountThb || 0), 0);

    const currentStep = pending.length > 0 ? 2 : confirmed.length > 0 ? 3 : 4;

    const handleFileSelected = async (e) => {
      const files = e.target.files;
      if (files && files.length > 0) {
        await uploadStaffReceipt(files);
        e.target.value = '';
      }
    };

    return (
      <div className="space-y-5">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*,.pdf"
          multiple
          onChange={handleFileSelected}
          className="hidden"
        />

        {/* Guided Workflow Stepper (3 ภาษา) */}
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-xs font-bold text-emerald-800 uppercase mb-3">
            {t.staffFlowTitle}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 text-xs">
            {[
              { step: 1, title: t.staffStep1Title, desc: t.staffStep1Desc, done: true },
              { step: 2, title: t.staffStep2Title, desc: `${t.staffStep2Desc}: ${pending.length} ${t.itemsCount}`, done: pending.length === 0 },
              { step: 3, title: t.staffStep3Title, desc: `${t.staffStep3Desc}: ${confirmed.length} ${t.itemsCount}`, done: confirmed.length === 0 && pending.length === 0 },
              { step: 4, title: t.staffStep4Title, desc: t.staffStep4Desc, done: false }
            ].map(s => (
              <div key={s.step} className={`p-3 rounded-xl border ${
                currentStep === s.step ? 'bg-emerald-50 border-emerald-600 ring-1 ring-emerald-600' : s.done ? 'bg-slate-50 border-slate-200 opacity-80' : 'bg-white border-slate-200'
              }`}>
                <div className="font-bold text-slate-900 flex items-center justify-between">
                  <span>{s.title}</span>
                  {s.done && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">{s.desc}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Action Header & Summary */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex gap-4">
            <div className="bg-white rounded-xl border px-5 py-3.5 min-w-[210px]">
              <div className="text-xs font-semibold text-slate-500">{t.pendingReview}</div>
              <div className="mt-1 flex items-baseline justify-between">
                <span className="text-2xl font-bold text-amber-600">{pending.length}</span>
                <span className="text-base font-bold">THB {pending.reduce((s, d) => s + Number(d.amountThb || 0), 0).toFixed(2)}</span>
              </div>
            </div>
            <div className="bg-white rounded-xl border px-5 py-3.5 min-w-[210px]">
              <div className="text-xs font-semibold text-slate-500">{t.confirmed}</div>
              <div className="mt-1 flex items-baseline justify-between">
                <span className="text-2xl font-bold text-emerald-600">{confirmed.length}</span>
                <span className="text-base font-bold">THB {confirmed.reduce((s, d) => s + Number(d.amountThb || 0), 0).toFixed(2)}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {confirmed.length > 0 && selectedIds.length === 0 && (
              <button
                onClick={() => setSelectedIds(confirmed.map(c => c.id))}
                className="px-4 py-2.5 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-950 font-bold text-xs"
              >
                {t.selectAllConfirmedBtn} ({confirmed.length})
              </button>
            )}
            <button
              type="button"
              disabled={uploadingReceipt}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0F4C3A] hover:bg-[#14634C] text-white font-semibold text-sm shadow-sm disabled:opacity-60"
            >
              {uploadingReceipt ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
              <span>{uploadingReceipt ? C.uploadingBtn : `+ ${t.uploadReceipts}`}</span>
            </button>
          </div>
        </div>

        {/* Floating Settlement Bar */}
        {selectedIds.length > 0 && (
          <div className="bg-[#0D281E] text-white px-5 py-3.5 rounded-xl flex items-center justify-between shadow-lg">
            <div className="text-sm">
              <span className="font-bold text-emerald-400">{t.bulkSelected} {selectedIds.length} {t.itemsCount}</span> ·{' '}
              <span className="font-bold text-lg">THB {selectedTotal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
            </div>
            <div className="flex gap-2">
              <button onClick={() => setSelectedIds([])} className="px-3 py-1.5 rounded-lg bg-white/10 text-xs">{t.bulkClear}</button>
              <button onClick={() => { setClaimTitle(''); setShowClaimModal(true); }} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs">
                <span>{t.createSettlement}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        <DataTable
          data={staffDocs}
          columns={[
            {
              header: '', nowrap: true,
              render: d => (
                <input
                  type="checkbox"
                  disabled={d.status !== 'Confirmed'}
                  checked={selectedIds.includes(d.id)}
                  onChange={e => setSelectedIds(e.target.checked ? [...selectedIds, d.id] : selectedIds.filter(x => x !== d.id))}
                />
              )
            },
            { header: t.colReceiptDate, accessor: 'receiptDate', nowrap: true },
            { header: t.colSupplier, render: d => <span className="font-bold">{d.supplier || '—'}</span> },
            { header: t.colDescription, accessor: 'description' },
            { header: t.colAmountThb, align: 'right', nowrap: true, render: d => <span className="font-bold">THB {Number(d.amountThb || 0).toFixed(2)}</span> },
            { header: t.colStatus, nowrap: true, render: d => <StatusBadge status={d.status} /> },
            {
              header: t.colNextStep, align: 'right', nowrap: true,
              render: d => (d.status === 'Pending' || d.status === 'Pending Review') ? (
                <button onClick={() => setEditingDoc({ ...d })} className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs shadow-sm">
                  2. {t.btnCheckConfirm} →
                </button>
              ) : d.status === 'Confirmed' ? (
                <button
                  onClick={() => { setSelectedIds([d.id]); setClaimTitle(''); setShowClaimModal(true); }}
                  className="px-3 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 text-emerald-800 font-bold text-xs"
                >
                  {t.btnCreateClaimRow}
                </button>
              ) : (
                <span className="text-xs text-slate-400 font-mono">{d.settlementId || t.readyToClaim}</span>
              )
            }
          ]}
        />

        {editingDoc && (() => {
          const previewUrl = editingDoc.fileUrl || '';
          const driveEmbedUrl = previewUrl.includes('/file/d/')
            ? previewUrl.replace(/\/view.*$/, '/preview')
            : previewUrl;

          return (
            <Modal
              title={`${t.btnCheckConfirm} · ${editingDoc.id}`}
              onClose={() => setEditingDoc(null)}
              maxWidth="max-w-5xl"
            >
              <div className="grid grid-cols-1 md:grid-cols-12 gap-5 max-h-[82vh] overflow-y-auto text-xs">
                {/* Left: Original Receipt / Slip Preview */}
                <div className="md:col-span-5 bg-slate-50 border border-slate-200 rounded-xl overflow-hidden min-h-[440px] flex flex-col">
                  <div className="px-3 py-2 bg-slate-100 border-b flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-700 truncate">{editingDoc.fileName || editingDoc.id}</span>
                    {editingDoc.fileUrl && (
                      <a
                        href={editingDoc.fileUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-emerald-700 font-bold hover:underline inline-flex items-center gap-1 shrink-0"
                      >
                        <span>เปิดแท็บใหม่</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                  {driveEmbedUrl ? (
                    <iframe
                      src={driveEmbedUrl}
                      title="Receipt Preview"
                      className="w-full flex-1 min-h-[440px] border-0"
                    />
                  ) : (
                    <div className="flex-1 flex flex-col items-center justify-center text-slate-400 p-6 gap-2">
                      <Receipt className="w-8 h-8 opacity-40" />
                      <span>ไม่มีตัวอย่างไฟล์แนบ</span>
                    </div>
                  )}
                </div>

                {/* Right: Full TD_Accounting_Document Fields */}
                <div className="md:col-span-7 space-y-3 flex flex-col justify-between">
                  <div className="space-y-3">
                    <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-between">
                      <span className="font-bold text-amber-900">ตรวจสอบข้อมูลให้ครบตรงกับบิลด้านซ้ายก่อนยืนยัน</span>
                      <StatusBadge status={editingDoc.status} />
                    </div>

                    {/* Row 1: DocType & DocDate */}
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="font-bold text-slate-600">ประเภทเอกสาร (DocType) *</label>
                        <select
                          value={editingDoc.docType || 'RECEIPT'}
                          onChange={e => setEditingDoc({ ...editingDoc, docType: e.target.value })}
                          className="w-full mt-1 px-3 py-2 rounded-lg border border-slate-300 bg-white font-semibold"
                        >
                          <option value="RECEIPT">RECEIPT (ใบเสร็จรับเงิน)</option>
                          <option value="TAXINV">TAXINV (ใบกำกับภาษี)</option>
                          <option value="PAYMENTSLIP">PAYMENTSLIP (สลิปโอนเงิน)</option>
                          <option value="INVOICE">INVOICE (ใบแจ้งหนี้)</option>
                          <option value="OTHER">OTHER (อื่นๆ)</option>
                        </select>
                      </div>
                      <div>
                        <label className="font-bold text-slate-600">{t.colReceiptDate} (DocDate) *</label>
                        <input
                          type="date"
                          value={String(editingDoc.receiptDate || '').slice(0, 10)}
                          onChange={e => setEditingDoc({ ...editingDoc, receiptDate: e.target.value })}
                          className="w-full mt-1 px-3 py-2 rounded-lg border border-slate-300 bg-white font-semibold"
                        />
                      </div>
                    </div>

                    {/* Row 2: PartnerName & TaxID */}
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                      <div className="sm:col-span-7">
                        <label className="font-bold text-slate-600">{t.colSupplier} (PartnerName) *</label>
                        <input
                          type="text"
                          list="staff-sup-list"
                          value={editingDoc.supplier || ''}
                          onChange={e => setEditingDoc({ ...editingDoc, supplier: e.target.value })}
                          className="w-full mt-1 px-3 py-2 rounded-lg border border-slate-300 bg-white font-semibold"
                        />
                        <datalist id="staff-sup-list">
                          {(suppliers || []).map(s => <option key={s.id} value={s.name} />)}
                        </datalist>
                      </div>
                      <div className="sm:col-span-5">
                        <label className="font-bold text-slate-600">เลขผู้เสียภาษี 13 หลัก (TaxID)</label>
                        <input
                          type="text"
                          maxLength={13}
                          placeholder="01055XXXXXXXX"
                          value={editingDoc.taxId || ''}
                          onChange={e => setEditingDoc({ ...editingDoc, taxId: e.target.value })}
                          className="w-full mt-1 px-3 py-2 rounded-lg border border-slate-300 bg-white font-mono"
                        />
                      </div>
                    </div>

                    {/* Row 3: RefNo & PaymentType */}
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="font-bold text-slate-600">เลขที่ใบเสร็จ / ใบกำกับภาษี (RefNo)</label>
                        <input
                          type="text"
                          placeholder="เช่น INV-2026-001"
                          value={editingDoc.invoiceNo || ''}
                          onChange={e => setEditingDoc({ ...editingDoc, invoiceNo: e.target.value })}
                          className="w-full mt-1 px-3 py-2 rounded-lg border border-slate-300 bg-white font-mono"
                        />
                      </div>
                      <div>
                        <label className="font-bold text-slate-600">วิธีชำระเงิน (PaymentType)</label>
                        <select
                          value={editingDoc.paymentType || 'Cash'}
                          onChange={e => setEditingDoc({ ...editingDoc, paymentType: e.target.value })}
                          className="w-full mt-1 px-3 py-2 rounded-lg border border-slate-300 bg-white font-semibold"
                        >
                          <option value="Cash">Cash (เงินสด)</option>
                          <option value="Bank Transfer">Bank Transfer (โอนเงิน)</option>
                          <option value="Credit Card">Credit Card (บัตรเครดิต)</option>
                          <option value="E-Wallet">E-Wallet / PromptPay</option>
                        </select>
                      </div>
                    </div>

                    {/* Row 4: Amount, VAT, WHT */}
                    <div className="grid grid-cols-3 gap-3">
                      <div>
                        <label className="font-bold text-slate-600">ยอดเงินรวม ({editingDoc.currency || 'THB'}) *</label>
                        <input
                          type="number"
                          step="0.01"
                          value={editingDoc.amountThb}
                          onChange={e => setEditingDoc({ ...editingDoc, amountThb: Number(e.target.value), amount: Number(e.target.value) })}
                          className="w-full mt-1 px-3 py-2 rounded-lg border border-slate-300 bg-white font-extrabold text-emerald-800"
                        />
                      </div>
                      <div>
                        <label className="font-bold text-slate-600">VAT (THB)</label>
                        <input
                          type="number"
                          step="0.01"
                          value={editingDoc.vat || 0}
                          onChange={e => setEditingDoc({ ...editingDoc, vat: Number(e.target.value) })}
                          className="w-full mt-1 px-3 py-2 rounded-lg border border-slate-300 bg-white"
                        />
                      </div>
                      <div>
                        <label className="font-bold text-slate-600">WHT (THB)</label>
                        <input
                          type="number"
                          step="0.01"
                          value={editingDoc.wht || 0}
                          onChange={e => setEditingDoc({ ...editingDoc, wht: Number(e.target.value) })}
                          className="w-full mt-1 px-3 py-2 rounded-lg border border-slate-300 bg-white"
                        />
                      </div>
                    </div>

                    {/* Row 5: ExpenseCategory & ItemSummary */}
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                      <div className="sm:col-span-5">
                        <label className="font-bold text-slate-600">หมวดหมู่ (ExpenseCategory)</label>
                        <select
                          value={editingDoc.category || 'Transportation'}
                          onChange={e => setEditingDoc({ ...editingDoc, category: e.target.value })}
                          className="w-full mt-1 px-3 py-2 rounded-lg border border-slate-300 bg-white font-semibold"
                        >
                          <option value="Transportation">Transportation (เดินทาง/ทางด่วน)</option>
                          <option value="Meals">Meals (อาหาร/รับรอง)</option>
                          <option value="Accommodation">Accommodation (ที่พัก)</option>
                          <option value="Office Supplies">Office Supplies (วัสดุสำนักงาน)</option>
                          <option value="Fuel">Fuel (ค่าน้ำมัน)</option>
                          <option value="Other">Other (อื่นๆ)</option>
                        </select>
                      </div>
                      <div className="sm:col-span-7">
                        <label className="font-bold text-slate-600">{t.colDescription} (ItemSummary) *</label>
                        <input
                          type="text"
                          value={editingDoc.description || ''}
                          onChange={e => setEditingDoc({ ...editingDoc, description: e.target.value })}
                          className="w-full mt-1 px-3 py-2 rounded-lg border border-slate-300 bg-white"
                        />
                      </div>
                    </div>

                    {/* Row 6: Reason */}
                    <div>
                      <label className="font-bold text-slate-600">เหตุผล / หมายเหตุการเบิก (Reason)</label>
                      <input
                        type="text"
                        placeholder="เช่น เดินทางไปพบลูกค้า / ย้ายเฟอร์นิเจอร์ออฟฟิศ"
                        value={editingDoc.reason || ''}
                        onChange={e => setEditingDoc({ ...editingDoc, reason: e.target.value })}
                        className="w-full mt-1 px-3 py-2 rounded-lg border border-slate-300 bg-white"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                    <button
                      type="button"
                      onClick={() => setEditingDoc(null)}
                      className="px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-bold"
                    >
                      {C.cancelBtn}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        confirmStaffReceipt(editingDoc);
                        setSelectedIds(prev => Array.from(new Set([...prev, editingDoc.id])));
                        setEditingDoc(null);
                      }}
                      className="px-5 py-2 rounded-xl bg-[#0F4C3A] hover:bg-[#14634C] text-white font-extrabold inline-flex items-center gap-1.5 shadow-sm"
                    >
                      <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                      <span>✓ {t.btnCheckConfirm}</span>
                    </button>
                  </div>
                </div>
              </div>
            </Modal>
          );
        })()}

        {showClaimModal && (
          <Modal title={`${t.createSettlement} (${selectedDocs.length} ${t.itemsCount})`} onClose={() => setShowClaimModal(false)} maxWidth="max-w-2xl">
            <div className="space-y-4 text-xs">
              <div className="p-3.5 bg-emerald-50/90 border border-emerald-200 rounded-xl flex items-center justify-between">
                <div className="flex items-center gap-2 text-emerald-950 font-bold">
                  <FileText className="w-4 h-4 text-emerald-700" />
                  <span>{selectedDocs.length} {t.itemsCount}</span>
                </div>
                <div className="text-right">
                  <div className="text-[10px] text-emerald-700 font-bold uppercase">{t.colTotalReimburse}</div>
                  <div className="text-lg font-black text-[#0D3A29]">
                    THB {selectedTotal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </div>
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">{C.claimTitleLabel}</label>
                <input
                  type="text"
                  value={claimTitle}
                  onChange={e => setClaimTitle(e.target.value)}
                  placeholder={C.claimTitlePlaceholder}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white focus:border-emerald-600 focus:outline-none text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <div className="font-bold text-slate-600">{C.selectedListHeader} ({selectedDocs.length}):</div>
                <div className="max-h-56 overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-100 bg-slate-50/50">
                  {selectedDocs.map((d, idx) => (
                    <div key={d.id} className="p-2.5 bg-white flex items-center justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-mono text-[10px] font-bold">#{idx + 1}</span>
                          <span className="font-bold text-slate-900 truncate">{d.supplier || '—'}</span>
                          <span className="text-slate-400 shrink-0">({d.receiptDate || '—'})</span>
                        </div>
                        {d.description && (
                          <div className="text-[11px] text-slate-500 truncate mt-0.5 pl-6">{d.description}</div>
                        )}
                      </div>
                      <span className="font-extrabold text-slate-900 shrink-0">
                        THB {Number(d.amountThb || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowClaimModal(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-bold"
                >
                  {C.cancelBtn}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    submitSettlement(selectedIds, claimTitle);
                    setSelectedIds([]);
                    setClaimTitle('');
                    setShowClaimModal(false);
                  }}
                  className="px-5 py-2 rounded-lg bg-[#0F4C3A] hover:bg-[#14634C] text-white font-bold shadow-sm"
                >
                  {C.submitClaimBtn}
                </button>
              </div>
            </div>
          </Modal>
        )}
      </div>
    );
  }

  if (activeMenu === 'my-settlements') {
    const matchedSetDocs = viewingSet
      ? (viewingSet.items && viewingSet.items.length > 0
          ? viewingSet.items.map(item => {
              const found = documents.find(d => String(d.id || '').trim() === String(item.id || '').trim());
              return found ? { ...item, ...found } : item;
            })
          : documents.filter(d => (viewingSet.receiptIds || []).map(x => String(x || '').trim()).includes(String(d.id || '').trim())))
      : [];

    const filteredSetDocs = matchedSetDocs.filter(d => {
      const q = setSearchQuery.trim().toLowerCase();
      if (!q) return true;
      const hay = [d.id, d.supplier, d.description, d.receiptDate, d.fileName, String(d.amountThb || '')].join(' ').toLowerCase();
      return hay.includes(q);
    });

    const closeSettlementModal = () => {
      setViewingSet(null);
      setSetSearchQuery('');
      setPreviewingBillDoc(null);
    };

    return (
      <div className="space-y-4">
        <DataTable
          data={settlements}
          onRowClick={s => { setSetSearchQuery(''); setPreviewingBillDoc(null); setViewingSet(s); }}
          columns={[
            { header: t.colSettlementNo, render: s => <span className="font-bold text-[#0D3A29]">{s.id}</span>, nowrap: true },
            { header: t.colPeriod, accessor: 'expensePeriod', nowrap: true },
            { header: t.colSubmittedOn, accessor: 'submittedOn', nowrap: true },
            {
              header: t.colReceiptCount,
              align: 'center',
              nowrap: true,
              render: s => (
                <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-800 font-bold text-xs">
                  {(s.receiptIds || []).length} {t.itemsCount || 'รายการ'}
                </span>
              )
            },
            { header: t.colTotalReimburse, align: 'right', nowrap: true, render: s => <span className="font-bold">THB {Number(s.totalAmount || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span> },
            { header: t.colStatus, nowrap: true, render: s => <StatusBadge status={s.status} /> },
            {
              header: t.colActions,
              align: 'right',
              nowrap: true,
              render: s => (
                <div className="inline-flex items-center gap-1.5">
                  {s.paymentSlipUrl && (
                    <button
                      type="button"
                      onClick={ev => {
                        ev.stopPropagation();
                        setSetSearchQuery('');
                        setViewingSet(s);
                        setPreviewingBillDoc({
                          id: `SLIP-${s.id}`,
                          supplier: `สลิปโอนเงินคืนจากฝ่ายบัญชี (${s.id})`,
                          fileName: s.paymentSlipName || `Payment_Slip_${s.id}`,
                          fileUrl: s.paymentSlipUrl
                        });
                      }}
                      title="ดูสลิปโอนเงินคืนจากฝ่ายบัญชี"
                      className="px-2.5 py-1 rounded-lg border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold inline-flex items-center gap-1"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>สลิปโอน</span>
                    </button>
                  )}
                  <button
                    onClick={ev => { ev.stopPropagation(); setSetSearchQuery(''); setPreviewingBillDoc(null); setViewingSet(s); }}
                    className="px-3 py-1 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold"
                  >
                    {t.btnView}
                  </button>
                </div>
              )
            }
          ]}
        />
        {viewingSet && (() => {
          const activePreviewUrl = previewingBillDoc?.fileUrl || '';
          const activeEmbedUrl = activePreviewUrl.includes('/file/d/')
            ? activePreviewUrl.replace(/\/view.*$/, '/preview')
            : activePreviewUrl;

          return (
            <Modal
              title={`${viewingSet.id} (${matchedSetDocs.length} ${t.itemsCount || 'ใบเสร็จ'})`}
              onClose={closeSettlementModal}
              maxWidth={previewingBillDoc ? 'max-w-5xl' : 'max-w-3xl'}
            >
              <div className="space-y-3 text-xs">
                <div className="p-3.5 rounded-xl bg-emerald-50/80 border border-emerald-200 flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <div className="font-bold text-slate-900">
                      {viewingSet.staff ? `${viewingSet.staff} · ` : ''}{t.colSubmittedOn}: {viewingSet.submittedOn || '—'}
                    </div>
                    <div className="text-slate-600">
                      {t.colReceiptCount}: <strong>{matchedSetDocs.length}</strong> {t.itemsCount || 'รายการ'}
                      {viewingSet.paidDate ? ` · วันที่โอนคืน: ${viewingSet.paidDate}` : ''}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    {viewingSet.paymentSlipUrl && (
                      <button
                        type="button"
                        onClick={() => {
                          const isViewingSlip = previewingBillDoc?.id === `SLIP-${viewingSet.id}`;
                          setPreviewingBillDoc(
                            isViewingSlip
                              ? null
                              : {
                                  id: `SLIP-${viewingSet.id}`,
                                  supplier: `สลิปโอนเงินคืนจากฝ่ายบัญชี (${viewingSet.id})`,
                                  fileName: viewingSet.paymentSlipName || `Payment_Slip_${viewingSet.id}`,
                                  fileUrl: viewingSet.paymentSlipUrl
                                }
                          );
                        }}
                        className={`px-3 py-1.5 rounded-xl border font-bold inline-flex items-center gap-1.5 transition shadow-sm ${
                          previewingBillDoc?.id === `SLIP-${viewingSet.id}`
                            ? 'bg-emerald-800 border-emerald-800 text-white'
                            : 'bg-white border-emerald-400 hover:bg-emerald-100 text-emerald-900'
                        }`}
                      >
                        <Eye className="w-3.5 h-3.5 text-emerald-600" />
                        <span>ดูสลิปโอนเงินคืน</span>
                      </button>
                    )}
                    <StatusBadge status={viewingSet.status} />
                    <div className="text-right">
                      <div className="text-[10px] text-slate-500 uppercase font-bold">{t.colTotalReimburse}</div>
                      <div className="text-base font-black text-[#0D3A29]">
                        THB {Number(viewingSet.totalAmount || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </div>
                    </div>
                  </div>
                </div>

                <div className={`grid grid-cols-1 ${previewingBillDoc ? 'md:grid-cols-12 gap-4' : ''}`}>
                  {/* Receipt List Column */}
                  <div className={`${previewingBillDoc ? 'md:col-span-6' : ''} space-y-2.5`}>
                    {matchedSetDocs.length > 5 && (
                      <div className="relative">
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                        <input
                          type="search"
                          value={setSearchQuery}
                          onChange={e => setSetSearchQuery(e.target.value)}
                          placeholder={C.searchClaimPlaceholder}
                          className="w-full pl-8 pr-3 py-2 rounded-lg border border-slate-300 bg-slate-50 focus:bg-white text-xs"
                        />
                      </div>
                    )}

                    <div className="max-h-[55vh] overflow-y-auto pr-1 space-y-2">
                      {filteredSetDocs.length === 0 ? (
                        <div className="py-8 text-center text-slate-400">—</div>
                      ) : (
                        filteredSetDocs.map((d, idx) => {
                          const isSelectedPreview = previewingBillDoc?.id === d.id;
                          return (
                            <div
                              key={d.id}
                              onClick={() => d.fileUrl && setPreviewingBillDoc(isSelectedPreview ? null : d)}
                              className={`p-3 border rounded-xl flex items-center justify-between gap-3 transition ${
                                d.fileUrl ? 'cursor-pointer' : ''
                              } ${
                                isSelectedPreview
                                  ? 'border-emerald-600 bg-emerald-50/70 ring-1 ring-emerald-600'
                                  : 'border-slate-200 hover:border-emerald-300 bg-white'
                              }`}
                            >
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-2">
                                  <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-mono text-[10px] font-bold shrink-0">
                                    #{idx + 1}
                                  </span>
                                  <span className="font-bold text-slate-900 truncate">{d.supplier || '—'}</span>
                                  <span className="text-[11px] text-slate-400 shrink-0">({d.receiptDate || '—'})</span>
                                </div>
                                {d.description && (
                                  <div className="text-[11px] text-slate-500 truncate mt-1 pl-8" title={d.description}>
                                    {d.description}
                                  </div>
                                )}
                              </div>

                              <div className="flex items-center gap-2 shrink-0">
                                <span className="font-extrabold text-slate-900">
                                  THB {Number(d.amountThb || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                </span>
                                {d.fileUrl && (
                                  <button
                                    type="button"
                                    onClick={ev => {
                                      ev.stopPropagation();
                                      setPreviewingBillDoc(isSelectedPreview ? null : d);
                                    }}
                                    title={d.fileName || d.id}
                                    className={`p-2 rounded-lg border transition inline-flex items-center justify-center ${
                                      isSelectedPreview
                                        ? 'bg-[#0F4C3A] border-[#0F4C3A] text-white'
                                        : 'border-slate-300 bg-white hover:bg-emerald-50 hover:border-emerald-400 text-emerald-800'
                                    }`}
                                  >
                                    {isSelectedPreview ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>

                  {/* Inline Image / PDF Preview Column */}
                  {previewingBillDoc && (
                    <div className="md:col-span-6 bg-slate-50 border border-slate-200 rounded-xl overflow-hidden min-h-[420px] flex flex-col">
                      <div className="px-3 py-2 bg-slate-100 border-b flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-bold text-slate-900 truncate">{previewingBillDoc.supplier || previewingBillDoc.id}</div>
                          <div className="text-[10px] text-slate-500 truncate">{previewingBillDoc.fileName || previewingBillDoc.id}</div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <a
                            href={previewingBillDoc.fileUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="text-emerald-700 font-bold hover:underline inline-flex items-center gap-1"
                          >
                            <span>เปิดแท็บใหม่</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                          <button
                            type="button"
                            onClick={() => setPreviewingBillDoc(null)}
                            className="px-2 py-1 rounded bg-white border border-slate-300 text-slate-600 hover:bg-slate-200 font-bold"
                          >
                            ✕
                          </button>
                        </div>
                      </div>
                      {activeEmbedUrl ? (
                        <iframe
                          src={activeEmbedUrl}
                          title="Inline Bill Preview"
                          className="w-full flex-1 min-h-[420px] border-0"
                        />
                      ) : (
                        <div className="flex-1 flex flex-col items-center justify-center text-slate-400 p-6 gap-2">
                          <Receipt className="w-8 h-8 opacity-40" />
                          <span>ไม่มีตัวอย่างไฟล์แนบ</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div className="pt-2.5 border-t border-slate-200 flex items-center justify-between">
                  <span className="text-[11px] text-slate-500">
                    {C.showingPrefix} {filteredSetDocs.length} {C.ofText} {matchedSetDocs.length} {t.itemsCount || 'รายการ'}
                  </span>
                  <button
                    type="button"
                    onClick={closeSettlementModal}
                    className="px-4 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs"
                  >
                    {C.closeWindowBtn}
                  </button>
                </div>
              </div>
            </Modal>
          );
        })()}
      </div>
    );
  }

  if (activeMenu === 'suppliers') {
    return (
      <DataTable
        data={suppliers}
        columns={[
          { header: 'Supplier ID', accessor: 'id', nowrap: true },
          { header: t.colSupplier, render: s => <span className="font-bold">{s.name}</span> },
          { header: 'Tax ID', accessor: 'taxId', nowrap: true },
          { header: t.colCategory, accessor: 'category', nowrap: true }
        ]}
      />
    );
  }

  if (activeMenu === 'all-staff-expenses') {
    return (
      <DataTable
        data={documents.filter(d => d.track === 'STAFF')}
        columns={[
          { header: t.staffSection, accessor: 'staffName', nowrap: true },
          { header: t.colReceiptDate, accessor: 'receiptDate', nowrap: true },
          { header: t.colSupplier, accessor: 'supplier' },
          { header: t.colDescription, accessor: 'description' },
          { header: t.colAmountThb, align: 'right', nowrap: true, render: d => <span className="font-bold">THB {Number(d.amountThb || 0).toFixed(2)}</span> },
          { header: t.colStatus, nowrap: true, render: d => <StatusBadge status={d.status} /> }
        ]}
      />
    );
  }

  return null;
}