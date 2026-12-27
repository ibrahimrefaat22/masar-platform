/** People sign in with a mobile number or a username. Accounts are stored under an internal address. */
const DOMAIN = 'login.masar.invalid';

const latinDigits = (value: string) =>
  value
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u06f0-\u06f9]/g, (d) => String(d.charCodeAt(0) - 0x06f0));

/** Returns the canonical sign-in name, or null when it is neither a mobile number nor a username. */
export function normalizeLogin(raw: string): string | null {
  const value = latinDigits(raw).trim().toLowerCase();
  const digits = value
    .replace(/[\s()-]/g, '')
    .replace(/^\+/, '')
    .replace(/^00/, '');
  if (/^\d+$/.test(digits)) {
    const egypt = digits.replace(/^20(?=1)/, '0');
    if (/^01[0125]\d{8}$/.test(egypt)) return egypt;
    return /^[1-9]\d{9,14}$/.test(digits) ? digits : null;
  }
  return /^[a-z][a-z0-9._-]{2,29}$/.test(value) ? value : null;
}

export const loginToEmail = (login: string) => `${login}@${DOMAIN}`;
