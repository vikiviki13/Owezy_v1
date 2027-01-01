// Phone-number normalization shared by contact import, friend identity and
// WhatsApp sharing. Kept dependency-free so share/db code does not pull the
// Capacitor contacts plugin into the main bundle.

export function normalizePhoneToE164(value?: string, defaultCallingCode = '91'): string | undefined {
  const raw = value?.trim();
  if (!raw) return undefined;

  const digits = raw.replace(/\D/g, '');
  if (!digits) return undefined;

  let normalized: string;
  if (raw.startsWith('+')) {
    normalized = `+${digits}`;
  } else if (digits.startsWith('00')) {
    normalized = `+${digits.slice(2)}`;
  } else if (digits.length === 10) {
    // A 10-digit number starting with 0 is a trunk-prefixed local number with
    // a digit missing, not a subscriber number: +91 0987654321 is invalid.
    if (digits.startsWith('0')) return undefined;
    normalized = `+${defaultCallingCode}${digits}`;
  } else if (digits.length === 11 && digits.startsWith('0')) {
    normalized = `+${defaultCallingCode}${digits.slice(1)}`;
  } else if (digits.startsWith(defaultCallingCode)) {
    normalized = `+${digits}`;
  } else {
    return undefined;
  }

  if (!/^\+[1-9]\d{7,14}$/.test(normalized)) return undefined;
  // Indian subscriber numbers never start with 0 (trunk prefix leaked in).
  if (normalized.startsWith('+91') && normalized[3] === '0') return undefined;
  return normalized;
}

export function formatE164(value?: string) {
  if (!value) return '';
  if (/^\+91\d{10}$/.test(value)) return `${value.slice(0, 3)} ${value.slice(3, 8)} ${value.slice(8)}`;
  return value;
}
