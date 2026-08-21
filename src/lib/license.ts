// Soft "Pro" gate. v1 placeholder: the flag lives in localStorage and is NOT
// cryptographic DRM. Replace with real license-key validation before a paid launch.
const KEY = 'studypdf:pro';

export function isPro(): boolean {
  try {
    return localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
}

export function setPro(v: boolean): void {
  try {
    localStorage.setItem(KEY, v ? '1' : '0');
  } catch {
    /* ignore */
  }
}
