// ============================================================================
// MOCK DATABASE & INITIAL DATA (Aligned with FIT THAI Manual R1.7.5)
// ตำแหน่งไฟล์ในโปรเจกต์: src/services/mockData.js
// ============================================================================

export const INITIAL_SUPPLIERS = [
  { id: 'SUP-01', name: 'บมจ. เซ็นทรัลพัฒนา', taxId: '0107537000017', category: 'Other' },
  { id: 'SUP-02', name: 'PTT Retail Management Co., Ltd.', taxId: '0105545001234', category: 'Meals' },
  { id: 'SUP-03', name: 'DHL EXPRESS INTERNATIONAL (THAILAND) LTD.', taxId: '0105532009999', category: 'Shipping_Expenses' },
  { id: 'SUP-04', name: 'ACME Supply', taxId: '0105550001111', category: 'Other' },
  { id: 'SUP-05', name: 'FIT CO., LTD.', taxId: '0105560002222', category: 'Other' },
  { id: 'SUP-06', name: 'LINE MAN (QR by ttb)', taxId: '0105559003333', category: 'Transportation' },
  { id: 'SUP-07', name: 'การประปานครหลวง (MWA)', taxId: '0994000165432', category: 'Utilities' },
];

export const INITIAL_TEMPLATES = [
  {
    id: 'TPL-01',
    title: 'ค่าน้ำประปา อาคาร - MWA_การประปานครหลวง',
    supplier: 'การประปานครหลวง (MWA)',
    accountCode: 'Account_22 (Utilities)',
    department: 'Admin',
    paymentMethod: 'Bank_Transfer',
    defaultAmount: 1850.00
  },
  {
    id: 'TPL-02',
    title: 'Accounting_Service_Fee - บริษัท ไอเอ็นซี ทีพี แอคเคาท์ติ้ง จำกัด',
    supplier: 'บริษัท ไอเอ็นซี ทีพี แอคเคาท์ติ้ง จำกัด',
    accountCode: 'Account_4 (Accounting Fee)',
    department: 'Accounting',
    paymentMethod: 'Bank_Transfer',
    defaultAmount: 6000.00
  },
  {
    id: 'TPL-03',
    title: 'ค่าเช่าสำนักงานประจำเดือน',
    supplier: 'บมจ. เซ็นทรัลพัฒนา',
    accountCode: 'Account_10 (Office Rent)',
    department: 'Admin',
    paymentMethod: 'Bank_Transfer',
    defaultAmount: 25000.00
  }
];

export const INITIAL_DOCUMENTS = [
  {
    id: 'DOC-20261110-001',
    track: 'STAFF',
    docType: 'RECEIPT',
    receiptDate: '2026-11-08',
    uploadDate: '2026-11-10',
    supplier: 'บมจ. เซ็นทรัลพัฒนา',
    taxId: '0107537000017',
    description: 'ค่าจอดรถติดต่อลูกค้า',
    category: 'Transportation',
    currency: 'THB',
    amount: 100.00,
    vat: 6.54,
    wht: 0,
    amountThb: 100.00,
    status: 'Confirmed',
    staffName: 'Trainee Fit',
    settlementId: null,
    expenseId: null,
    linkedDocIds: [],
    fileName: 'parking_slip_nov08.jpg'
  },
  {
    id: 'DOC-20261110-002',
    track: 'STAFF',
    docType: 'TAXINV',
    receiptDate: '2026-11-09',
    uploadDate: '2026-11-10',
    supplier: 'PTT Retail Management Co., Ltd.',
    taxId: '0105545001234',
    description: 'อาหารและเครื่องดื่มรับรองลูกค้า',
    category: 'Meals',
    currency: 'THB',
    amount: 250.00,
    vat: 16.36,
    wht: 0,
    amountThb: 250.00,
    status: 'Pending Review',
    staffName: 'Trainee Fit',
    settlementId: null,
    expenseId: null,
    linkedDocIds: [],
    fileName: 'ptt_cafe_0911.pdf'
  },
  {
    id: 'DOC-20261101-003',
    track: 'STAFF',
    docType: 'RECEIPT',
    receiptDate: '2026-10-28',
    uploadDate: '2026-11-01',
    supplier: 'LINE MAN (QR by ttb)',
    taxId: '0105559003333',
    description: 'ค่าส่งเอกสารด่วนไปสำนักงานบัญชี',
    category: 'Transportation',
    currency: 'THB',
    amount: 150.00,
    vat: 0,
    wht: 0,
    amountThb: 150.00,
    status: 'Approved',
    staffName: 'Trainee Fit',
    settlementId: 'SET-20261110-001',
    expenseId: 'EXP-20261110-001',
    linkedDocIds: [],
    fileName: 'lineman_150.jpg'
  },
  {
    id: 'DOC20261127094600',
    track: 'COMPANY',
    docType: 'INVOICE',
    invoiceNo: 'PFITH00010455',
    receiptDate: '2026-11-19',
    uploadDate: '2026-11-27',
    supplier: 'DHL EXPRESS INTERNATIONAL (THAILAND) LTD.',
    taxId: '0105532009999',
    description: 'Duties, Taxes, Duty Tax Processing, Customs Intervention',
    category: 'Shipping_Expenses',
    currency: 'THB',
    amount: 18939.35,
    vat: 287.80,
    wht: 0,
    amountThb: 18939.35,
    status: 'Pending',
    staffName: 'Company',
    settlementId: null,
    expenseId: null,
    linkedDocIds: ['DOC20261127094604'],
    fileName: '2132477303.pdf'
  },
  {
    id: 'DOC20261127094603',
    track: 'COMPANY',
    docType: 'INVOICE',
    invoiceNo: 'FJ-1005',
    receiptDate: '2026-11-22',
    uploadDate: '2026-11-27',
    supplier: 'FIT CO., LTD.',
    taxId: '0105560002222',
    description: 'AC Servo Motor, PLC, Servo Motor Encoder Cable',
    category: 'Parts',
    currency: 'THB',
    amount: 12500.00,
    vat: 817.76,
    wht: 0,
    amountThb: 12500.00,
    status: 'Pending',
    staffName: 'Company',
    settlementId: null,
    expenseId: null,
    linkedDocIds: [],
    fileName: 'fit_servo_inv.pdf'
  },
  {
    id: 'DOC20261127094604',
    track: 'COMPANY',
    docType: 'RECEIPT',
    invoiceNo: 'RCP-DHL-882',
    receiptDate: '2026-11-19',
    uploadDate: '2026-11-27',
    supplier: 'DHL EXPRESS INTERNATIONAL (THAILAND) LTD.',
    taxId: '0105532009999',
    description: 'Bonded storage receipt',
    category: 'Shipping_Expenses',
    currency: 'THB',
    amount: 2964.00,
    vat: 0,
    wht: 0,
    amountThb: 2964.00,
    status: 'Confirmed',
    staffName: 'Company',
    settlementId: null,
    expenseId: 'EXP-20261119-001',
    linkedDocIds: [],
    fileName: 'storage-receipt.pdf'
  }
];

export const INITIAL_SETTLEMENTS = [
  {
    id: 'SET-20261110-001',
    staff: 'Trainee Fit',
    expensePeriod: 'Nov 2026',
    submittedOn: '2026-11-10',
    receiptIds: ['DOC-20261101-003'],
    totalAmount: 150.00,
    status: 'Approved (Waiting Payment)',
    returnReason: '',
    expenseId: 'EXP-20261110-001',
    history: [
      { date: '2026-11-10', text: 'Submitted by Trainee Fit' },
      { date: '2026-11-10', text: 'Approved by Admin (Added to Company Expenses)' }
    ]
  }
];

export const INITIAL_EXPENSES = [
  {
    id: 'EXP-20261110-001',
    originType: 'STAFF_REIMBURSEMENT',
    docDate: '2026-11-10',
    title: 'Expense Settlement 2026-11-10 - Trainee Fit',
    supplier: 'Trainee Fit (Staff Reimbursement)',
    department: 'Operations',
    category: 'Transportation',
    paymentMethod: 'Bank_Transfer',
    grossAmount: 150.00,
    vatAmount: 0,
    whtAmount: 0,
    netPayable: 150.00,
    status: 'Waiting Payment',
    paymentDate: null,
    primaryDocId: 'DOC-20261101-003',
    relatedDocIds: ['DOC-20261101-003'],
    settlementId: 'SET-20261110-001',
    accountingMonth: '2026/11'
  },
  {
    id: 'EXP-20261119-001',
    originType: 'COMPANY_DIRECT',
    docDate: '2026-11-19',
    title: 'Import_Japan_Stock_JT_DHL',
    supplier: 'DHL EXPRESS INTERNATIONAL (THAILAND) LTD.',
    department: 'Logistics',
    category: 'Shipping_Expenses',
    paymentMethod: 'Bank_Transfer',
    grossAmount: 18939.35,
    vatAmount: 287.80,
    whtAmount: 0,
    netPayable: 18939.35,
    status: 'Paid',
    paymentDate: '2026-11-20',
    primaryDocId: null,
    relatedDocIds: ['DOC20261127094604'],
    settlementId: null,
    accountingMonth: '2026/11'
  },
  {
    id: 'EXP-20261101-002',
    originType: 'COMPANY_DIRECT',
    docDate: '2026-11-01',
    title: 'ACME Parts Supply',
    supplier: 'ACME Supply',
    department: 'Production',
    category: 'Parts',
    paymentMethod: 'Bank_Transfer',
    grossAmount: 900.00,
    vatAmount: 58.88,
    whtAmount: 0,
    netPayable: 900.00,
    status: 'Waiting Payment',
    paymentDate: null,
    primaryDocId: null,
    relatedDocIds: [],
    settlementId: null,
    accountingMonth: '2026/11'
  }
];

export const INITIAL_SLIPS = [
  {
    id: 'SLIP-20261128-01',
    fileName: 'KBANK_SLIP_900.jpg',
    transferDate: '2026-11-28',
    payeeName: 'ACME Supply',
    transferAmount: 900.00,
    status: 'Pending Match',
    matchedExpenseId: 'EXP-20261101-002'
  },
  {
    id: 'SLIP-20261128-02',
    fileName: 'SCB_TRANSFER_150.jpg',
    transferDate: '2026-11-28',
    payeeName: 'Trainee Fit',
    transferAmount: 150.00,
    status: 'Pending Match',
    matchedExpenseId: 'EXP-20261110-001'
  }
];