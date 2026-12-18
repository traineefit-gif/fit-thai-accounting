export const GAS_API_URL = 'https://script.google.com/macros/s/AKfycbxJRzU7faPsohUHT_6EZ1l_dWu_CF8WMk3GgGJA9QFhxA9o17NEu0oyjybzJ-NR_n46/exec';
const DEFAULT_API_USER = 'trainee_fit@fitthai.net';

export async function callGAS(action, payload = null, method = null) {
  const effectiveMethod = method || (payload ? 'POST' : 'GET');
  try {
    if (effectiveMethod === 'GET') {
      const params = new URLSearchParams({
        action,
        userEmail: DEFAULT_API_USER,
        ...(payload || {})
      }).toString();
      const response = await fetch(`${GAS_API_URL}?${params}`);
      const text = await response.text();
      let res;
      try {
        res = JSON.parse(text);
      } catch (e) {
        throw new Error('ไม่มีสิทธิ์เข้าถึง GAS Web App (กรุณาตั้งค่า Who has access = Anyone)');
      }
      if (res.status === 'error') throw new Error(res.message);
      return res.data !== undefined ? res.data : res;
    } else {
      const bodyPayload = {
        userEmail: DEFAULT_API_USER,
        ...(payload || {})
      };
      const response = await fetch(`${GAS_API_URL}?action=${action}`, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(bodyPayload)
      });
      const text = await response.text();
      let res;
      try {
        res = JSON.parse(text);
      } catch (e) {
        throw new Error('ไม่มีสิทธิ์เข้าถึง GAS Web App (กรุณาตั้งค่า Who has access = Anyone)');
      }
      if (res.status === 'error') throw new Error(res.message);
      return res.data !== undefined ? res.data : res;
    }
  } catch (error) {
    console.error(`API Error [${action}]:`, error);
    throw error;
  }
}

export function reExtractSlipForQuickPay(fy, row, docId) {
  return callGAS('fitReExtractSlipForQuickPay', { fy, row, docId }, 'POST');
}

export function createPaidExpenseFromDocument(payload) {
  return callGAS('fitCreatePaidExpenseFromDocument', payload, 'POST');
}

export function createPaidExpenseFromSlip(payload) {
  return callGAS('fitCreatePaidExpenseFromSlip', payload, 'POST');
}