// ============================================================================
// SHARED UI COMPONENTS (StatusBadge, KpiCard, DataTable, Modal)
// ตำแหน่งไฟล์ในโปรเจกต์: src/components/common/SharedUI.jsx
// ============================================================================

import React from 'react';
import { useAccounting } from '../../context/AccountingContext';

export function StatusBadge({ status }) {
  const { t, lang } = useAccounting();
  const styles = {
    'Confirmed': 'bg-blue-100 text-blue-800',
    'Pending': 'bg-amber-100 text-amber-800',
    'Pending Review': 'bg-amber-100 text-amber-800',
    'Submitted': 'bg-amber-100 text-amber-800',
    'Approved': 'bg-purple-100 text-purple-800',
    'Approved (Waiting Payment)': 'bg-purple-100 text-purple-800',
    'Waiting Payment': 'bg-amber-100 text-amber-800',
    'Paid': 'bg-emerald-100 text-emerald-800',
    'Returned': 'bg-rose-100 text-rose-800'
  };
  const pendingFallback = lang === 'EN' ? 'Pending' : lang === 'JP' ? '保留中' : 'รอดำเนินการ';
  const labels = {
    'Confirmed': t.confirmed,
    'Pending': t.pendingDirect || pendingFallback,
    'Pending Review': t.pendingReview,
    'Submitted': t.submitted,
    'Approved': t.approved,
    'Approved (Waiting Payment)': t.approvedWaiting,
    'Waiting Payment': t.waitingPayment,
    'Paid': t.paid,
    'Returned': t.returned
  };
  return (
    <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${styles[status] || 'bg-slate-100 text-slate-700'}`}>
      {labels[status] || status}
    </span>
  );
}

export function KpiCard({ badge, badgeColor = 'bg-blue-100 text-blue-800', amount, countText, amountColor = 'text-slate-900' }) {
  return (
    <div className="bg-white p-4 rounded-xl border border-slate-200">
      <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold whitespace-nowrap ${badgeColor}`}>
        {badge}
      </span>
      <div className={`text-xl font-bold mt-2.5 ${amountColor}`}>฿ {amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}</div>
      {countText && <div className="text-xs text-slate-400 mt-0.5">{countText}</div>}
    </div>
  );
}

export function DataTable({ columns, data = [], onRowClick, emptyText, pageSize = 20 }) {
  const { lang } = useAccounting();
  const [page, setPage] = React.useState(1);
  const safeData = Array.isArray(data) ? data : [];

  React.useEffect(() => {
    setPage(1);
  }, [safeData.length, pageSize]);

  const defaultEmpty = lang === 'EN' ? 'No records found' : lang === 'JP' ? 'データがありません' : 'ไม่มีข้อมูลรายการ';
  const displayEmpty = emptyText || defaultEmpty;

  const totalPages = Math.max(1, Math.ceil(safeData.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * pageSize;
  const pagedData = pageSize > 0 ? safeData.slice(startIdx, startIdx + pageSize) : safeData;

  const prevLabel = lang === 'EN' ? 'Prev' : lang === 'JP' ? '前へ' : 'ก่อนหน้า';
  const nextLabel = lang === 'EN' ? 'Next' : lang === 'JP' ? '次へ' : 'ถัดไป';
  const showingText = lang === 'EN'
    ? `Showing ${startIdx + 1}–${Math.min(startIdx + pageSize, safeData.length)} of ${safeData.length}`
    : lang === 'JP'
    ? `${safeData.length} 件中 ${startIdx + 1}–${Math.min(startIdx + pageSize, safeData.length)} 件を表示`
    : `แสดง ${startIdx + 1}–${Math.min(startIdx + pageSize, safeData.length)} จากทั้งหมด ${safeData.length} รายการ`;

  return (
    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
      <div
        className="w-full max-w-full overflow-x-auto touch-pan-x"
        style={{ WebkitOverflowScrolling: 'touch' }}
      >
        <table className="w-full min-w-[780px] text-sm text-left">
          <thead className="bg-emerald-50/70 text-slate-600 text-xs uppercase border-b border-slate-200">
            <tr>
              {columns.map((col, idx) => (
                <th key={idx} className={`py-3 px-4 whitespace-nowrap ${col.align === 'right' ? 'text-right' : col.align === 'center' ? 'text-center' : ''}`}>
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {pagedData.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="py-10 text-center text-xs text-slate-400">{displayEmpty}</td>
              </tr>
            ) : (
              pagedData.map((row, rIdx) => (
                <tr
                  key={row.id || startIdx + rIdx}
                  onClick={() => onRowClick && onRowClick(row)}
                  className={`hover:bg-slate-50 transition ${onRowClick ? 'cursor-pointer' : ''}`}
                >
                  {columns.map((col, cIdx) => (
                    <td key={cIdx} className={`py-3.5 px-4 ${col.nowrap ? 'whitespace-nowrap' : ''} ${col.align === 'right' ? 'text-right' : col.align === 'center' ? 'text-center' : ''}`}>
                      {col.render ? col.render(row) : row[col.accessor]}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {pageSize > 0 && safeData.length > pageSize && (
        <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="text-slate-600 font-semibold">{showingText}</div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage(p => Math.max(1, p - 1))}
              className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 font-bold text-slate-700 disabled:opacity-40"
            >
              ← {prevLabel}
            </button>
            <span className="px-2.5 py-1 rounded-lg bg-[#0D3A29] text-white font-extrabold">
              {safePage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 font-bold text-slate-700 disabled:opacity-40"
            >
              {nextLabel} →
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function Modal({ title, onClose, children, maxWidth = 'max-w-lg' }) {
  const { lang } = useAccounting();
  const closeLabel = lang === 'EN' ? 'Close' : lang === 'JP' ? '閉じる' : 'ปิด';

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className={`bg-white rounded-2xl ${maxWidth} w-full p-6 space-y-4 shadow-2xl`}>
        <div className="flex items-center justify-between border-b pb-3">
          <h3 className="font-bold text-lg text-slate-900">{title}</h3>
          <button onClick={onClose} className="px-2.5 py-1 rounded-lg border text-xs hover:bg-slate-50">{closeLabel}</button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function formatDateYMD(val) {
  const s = String(val || '').trim();
  if (!s) return '—';
  const m = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (m) {
    return `${m[1]}/${m[2].padStart(2, '0')}/${m[3].padStart(2, '0')}`;
  }
  return s.slice(0, 10).replace(/-/g, '/');
}

export function DateInputYMD({ value, onChange, required = false, className = '' }) {
  const s = String(value || '').trim().slice(0, 10);
  const displayValue = /^\d{4}-\d{2}-\d{2}$/.test(s)
    ? s.replace(/-/g, '/')
    : (s.includes('/') ? s : '');

  return (
    <div className="relative flex items-center">
      <input
        type="text"
        readOnly
        required={required}
        value={displayValue}
        placeholder="YYYY/MM/DD"
        className={`w-full pr-9 bg-white cursor-pointer ${className}`}
      />
      <input
        type="date"
        required={required}
        value={/^\d{4}-\d{2}-\d{2}$/.test(s) ? s : s.replace(/\//g, '-')}
        onChange={e => onChange(e.target.value)}
        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
        aria-label="Select date"
      />
      <span className="pointer-events-none absolute right-2.5 text-slate-400 text-xs">📅</span>
    </div>
  );
}
