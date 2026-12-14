// ============================================================================
// 1-CLICK QUICK EXPENSE & MARK PAID MODAL (Document Detail & Pending Slips)
// ตำแหน่งไฟล์ในโปรเจกต์: src/components/common/QuickPaidExpenseModal.jsx
// ============================================================================

import React, { useState, useEffect } from 'react';
import { useAccounting } from '../../context/AccountingContext';
import { Modal } from './SharedUI';

export function QuickPaidExpenseModal({ sourceItem, mode = 'document', onClose }) {
  const {
    templates, suppliers, reExtractSlip,
    createPaidExpenseFromDoc, createPaidExpenseFromPendingSlip, notify
  } = useAccounting();

  const [aiLoading, setAiLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [aiBanner, setAiBanner] = useState('');
  const [selectedTpl, setSelectedTpl] = useState('');

  const isSlipMode = mode === 'slip';

  const [form, setForm] = useState({
    title: '',
    paidDate: new Date().toISOString().slice(0, 10),
    amount: '',
    currency: 'THB',
    partnerId: '',
    partnerName: '',
    accountCode: '',
    departmentId: '',
    paymentType: 'Bank_Transfer',
    whtTHB: 0,
    remarkMemo: ''
  });

  // เติมข้อมูลตั้งต้นจากเอกสารหรือสลิป
  useEffect(() => {
    if (!sourceItem) return;
    if (isSlipMode) {
      setForm(prev => ({
        ...prev,
        title: sourceItem.payeeName ? `โอนชำระ ${sourceItem.payeeName}` : '',
        paidDate: sourceItem.transferDate || prev.paidDate,
        amount: sourceItem.transferAmount || '',
        partnerName: sourceItem.payeeName || '',
        remarkMemo: sourceItem.refNo ? `Ref: ${sourceItem.refNo}` : ''
      }));
    } else {
      const initPartner = sourceItem.supplier && sourceItem.supplier !== 'None' ? sourceItem.supplier : '';
      const initSummary = sourceItem.description && sourceItem.description !== 'None' ? sourceItem.description : '';
      const initAmt = Number(sourceItem.amount) || 0;
      const initDate = sourceItem.receiptDate || '';

      setForm(prev => ({
        ...prev,
        title: [initSummary, initPartner].filter(Boolean).join(' - '),
        paidDate: initDate || prev.paidDate,
        amount: initAmt > 0 ? initAmt : '',
        currency: sourceItem.currency || 'THB',
        partnerName: initPartner,
        whtTHB: Number(sourceItem.wht) || 0,
        remarkMemo: sourceItem.invoiceNo ? `Ref: ${sourceItem.invoiceNo}` : ''
      }));

      // หาก AI รอบแรกอ่านไม่ออก (ยอดเงิน 0 หรือวันที่ว่าง) สั่ง AI อ่านสลิปให้อัตโนมัติ
      if ((initAmt <= 0 || !initDate) && sourceItem.fy && sourceItem.row) {
        handleAiReExtract(true);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sourceItem]);

  const handleAiReExtract = async (isAuto = false) => {
    if (!sourceItem || isSlipMode) return;
    setAiLoading(true);
    setAiBanner('⏳ กำลังให้ AI อ่านข้อมูลจากภาพสลิปอัตโนมัติ...');
    const res = await reExtractSlip(sourceItem);
    setAiLoading(false);

    if (res?.ok) {
      setForm(prev => ({
        ...prev,
        title: prev.title || [res.memo, res.payeeName].filter(Boolean).join(' - '),
        paidDate: res.paymentDate || prev.paidDate,
        amount: res.amount > 0 ? res.amount : prev.amount,
        partnerName: res.payeeName || prev.partnerName,
        remarkMemo: prev.remarkMemo || (res.reference ? `Ref: ${res.reference}` : '')
      }));
      setAiBanner(`✅ AI อ่านสลิปสำเร็จ: ${res.payeeName || '—'} · ฿${Number(res.amount || 0).toLocaleString()} · ${res.paymentDate || '—'}`);
    } else if (!isAuto) {
      setAiBanner('');
    }
  };

  const handleApplyTemplate = (tplId) => {
    setSelectedTpl(tplId);
    if (!tplId) return;
    const tpl = templates.find(t => String(t.id || t.ID) === String(tplId));
    if (!tpl) return;
    setForm(prev => ({
      ...prev,
      title: tpl.title || tpl.Title || prev.title,
      partnerId: tpl.partnerId || tpl.Partner_ID || prev.partnerId,
      partnerName: tpl.supplier || prev.partnerName,
      accountCode: tpl.category || tpl.Accounts_Title || prev.accountCode,
      departmentId: tpl.department || tpl.Department_ID || prev.departmentId,
      paymentType: tpl.paymentMethod || tpl.Payment_Type || prev.paymentType,
      whtTHB: Number(tpl.whtAmount || tpl.WHT_THB || prev.whtTHB) || 0
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.paidDate || !(Number(form.amount) > 0)) {
      return notify('กรุณากรอกชื่อรายการ วันที่โอน และจำนวนเงินให้ครบถ้วน', 'error');
    }
    setSubmitting(true);
    try {
      const payload = { ...form, templateId: selectedTpl };
      if (isSlipMode) {
        await createPaidExpenseFromPendingSlip(sourceItem, payload);
      } else {
        await createPaidExpenseFromDoc(sourceItem, payload);
      }
      onClose();
    } catch (err) {
      notify(err.message || 'บันทึกไม่สำเร็จ', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const previewUrl = sourceItem?.fileUrl || sourceItem?.fileURL || '';
  const driveEmbedUrl = previewUrl.includes('/file/d/')
    ? previewUrl.replace(/\/view.*$/, '/preview')
    : previewUrl;

  return (
    <Modal
      title={`⚡ สร้างค่าใช้จ่าย & ปิดยอดทันที (Paid) · ${sourceItem?.id || ''}`}
      onClose={onClose}
      maxWidth="max-w-4xl"
    >
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 max-h-[78vh] overflow-y-auto pr-1">
        {/* ด้านซ้าย: พรีวิวสลิป / ใบเสร็จ */}
        <div className="md:col-span-5 bg-slate-50 border border-slate-200 rounded-xl overflow-hidden flex flex-col min-h-[340px]">
          <div className="px-3 py-2 bg-slate-100 border-b border-slate-200 text-xs font-bold text-slate-700 flex items-center justify-between">
            <span>📄 {sourceItem?.fileName || 'ไฟล์สลิป / ใบเสร็จ'}</span>
            {!isSlipMode && sourceItem?.fy && (
              <button
                type="button"
                disabled={aiLoading}
                onClick={() => handleAiReExtract(false)}
                className="px-2 py-1 rounded bg-emerald-800 text-white text-[11px] font-semibold hover:bg-emerald-700 disabled:opacity-50"
              >
                {aiLoading ? '⏳ กำลังอ่าน...' : '🤖 AI อ่านสลิปใหม่'}
              </button>
            )}
          </div>
          {driveEmbedUrl ? (
            <iframe src={driveEmbedUrl} title="Slip Preview" className="w-full flex-1 min-h-[340px] border-0" />
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-6 text-center text-xs text-slate-400">
              <div className="text-3xl mb-2">🧾</div>
              <div>{sourceItem?.fileName || 'ไม่มีตัวอย่างไฟล์แนบ'}</div>
            </div>
          )}
        </div>

        {/* ด้านขวา: เลือก Template & ฟอร์มกรอกข้อมูลปิดยอด */}
        <form onSubmit={handleSubmit} className="md:col-span-7 space-y-3 text-xs">
          {/* กล่องเลือก Template */}
          <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200">
            <label className="block font-bold text-emerald-900 mb-1">📋 ดึงข้อมูลจากเทมเพลตประจำ (Template)</label>
            <select
              value={selectedTpl}
              onChange={(e) => handleApplyTemplate(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-emerald-300 bg-white text-slate-800"
            >
              <option value="">— เลือกเทมเพลตค่าใช้จ่ายประจำ (ไม่บังคับ) —</option>
              {templates.map(t => (
                <option key={t.id || t.ID} value={t.id || t.ID}>
                  {t.title || t.Title} {t.supplier ? `(${t.supplier})` : ''}
                </option>
              ))}
            </select>
          </div>

          {aiBanner && (
            <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 font-medium">
              {aiBanner}
            </div>
          )}

          <div>
            <label className="block font-bold text-slate-700 mb-1">ชื่อรายการค่าใช้จ่าย (Title) *</label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="เช่น ค่าภาษีป้าย, ค่าบริการ, ค่าขนส่ง..."
              className="w-full px-3 py-2 rounded-lg border border-slate-300"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">วันที่โอนเงิน / วันที่ใบเสร็จ *</label>
              <input
                type="date"
                required
                value={form.paidDate}
                onChange={(e) => setForm({ ...form, paidDate: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">จำนวนเงินสุทธิตามสลิป (THB) *</label>
              <input
                type="number"
                step="0.01"
                required
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 font-bold text-emerald-900"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">คู่ค้า / ผู้รับเงิน (Partner)</label>
            <select
              value={form.partnerId}
              onChange={(e) => {
                const s = suppliers.find(x => String(x.id || x.ID) === e.target.value);
                setForm({
                  ...form,
                  partnerId: e.target.value,
                  partnerName: s ? (s.name || s.Partner_Name) : form.partnerName
                });
              }}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
            >
              <option value="">{form.partnerName ? `ตามสลิป: ${form.partnerName}` : '— เลือกคู่ค้า / ผู้รับเงิน —'}</option>
              {suppliers.map(s => (
                <option key={s.id || s.ID} value={s.id || s.ID}>
                  {s.name || s.Partner_Name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">หมวดหมู่บัญชี (Category)</label>
              <input
                type="text"
                value={form.accountCode}
                onChange={(e) => setForm({ ...form, accountCode: e.target.value })}
                placeholder="เช่น Taxes, Utilities, Office..."
                className="w-full px-3 py-2 rounded-lg border border-slate-300"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">ภาษีหัก ณ ที่จ่าย (WHT THB)</label>
              <input
                type="number"
                step="0.01"
                value={form.whtTHB}
                onChange={(e) => setForm({ ...form, whtTHB: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">หมายเหตุเพิ่มเติม (Optional)</label>
            <input
              type="text"
              value={form.remarkMemo}
              onChange={(e) => setForm({ ...form, remarkMemo: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 font-semibold hover:bg-slate-50"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-lg bg-emerald-900 text-white font-bold hover:bg-emerald-800 disabled:opacity-50"
            >
              {submitting ? '⏳ กำลังบันทึกและปิดยอด...' : '✓ บันทึกค่าใช้จ่าย & ปิดยอดชำระแล้ว (Paid)'}
            </button>
          </div>
        </form>
      </div>
    </Modal>
  );
}