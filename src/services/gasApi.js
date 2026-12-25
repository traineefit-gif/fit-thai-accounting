export const GAS_API_URL = 'https://script.google.com/macros/s/AKfycbxeRmvoPx8Ys-6IYh4bm4YYXEDc5i6nqiCSOTOCGODLbpDVW0c7iMW1wz4tLfLR94Ki/exec';

function getStoredUserEmail() {
  try {
    return String(localStorage.getItem('fit_user_email') || '').trim().toLowerCase();
  } catch (e) {
    return '';
  }
}

export async function callGAS(action, payload = null, method = null) {
  const effectiveMethod = method || (payload ? 'POST' : 'GET');
  const currentUserEmail = getStoredUserEmail();

  try {
    if (effectiveMethod === 'GET') {
      const params = new URLSearchParams({
        action,
        userEmail: currentUserEmail,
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
        userEmail: currentUserEmail,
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