const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const UPPERCASE_REGEX = /[A-Z]/;
const SPECIAL_CHAR_REGEX = /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?~`]/;

export function validateName(value, label = 'Name') {
  const trimmed = (value || '').trim();
  if (!trimmed) return `${label} is required.`;
  if (trimmed.length < 20) return `${label} must be at least 20 characters (${trimmed.length}/20).`;
  if (trimmed.length > 60) return `${label} must not exceed 60 characters (${trimmed.length}/60).`;
  return '';
}

export function validateEmail(value) {
  const trimmed = (value || '').trim();
  if (!trimmed) return 'Email is required.';
  if (!EMAIL_REGEX.test(trimmed)) return 'Please enter a valid email address.';
  return '';
}

export function validateAddress(value) {
  const trimmed = (value || '').trim();
  if (!trimmed) return 'Address is required.';
  if (trimmed.length > 400) return `Address must not exceed 400 characters (${trimmed.length}/400).`;
  return '';
}

export function validatePassword(value) {
  const pwd = value || '';
  if (!pwd) return 'Password is required.';
  if (pwd.length < 8 || pwd.length > 16) {
    return 'Password must be between 8 and 16 characters.';
  }
  if (!UPPERCASE_REGEX.test(pwd)) {
    return 'Password must include at least one uppercase letter.';
  }
  if (!SPECIAL_CHAR_REGEX.test(pwd)) {
    return 'Password must include at least one special character.';
  }
  return '';
}

export function getPasswordChecks(value = '') {
  return {
    length: value.length >= 8 && value.length <= 16,
    uppercase: UPPERCASE_REGEX.test(value),
    special: SPECIAL_CHAR_REGEX.test(value),
  };
}

export const ROLE_LABELS = {
  SYSTEM_ADMIN: 'System Admin',
  NORMAL_USER: 'Normal User',
  STORE_OWNER: 'Store Owner',
};

export function getHomePathForRole(role) {
  if (role === 'SYSTEM_ADMIN') return '/admin';
  if (role === 'STORE_OWNER') return '/owner';
  return '/stores';
}
