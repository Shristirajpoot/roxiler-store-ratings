const ALLOWED_ROLES = ['SYSTEM_ADMIN', 'NORMAL_USER', 'STORE_OWNER'];

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const UPPERCASE_REGEX = /[A-Z]/;
const SPECIAL_CHAR_REGEX = /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?~`]/;

function validateName(name, label = 'Name') {
  if (typeof name !== 'string') return `${label} is required.`;
  const trimmed = name.trim();
  if (trimmed.length < 20) return `${label} must be at least 20 characters long.`;
  if (trimmed.length > 60) return `${label} must not exceed 60 characters.`;
  return null;
}

function validateEmail(email) {
  if (typeof email !== 'string' || !email.trim()) return 'Email is required.';
  const trimmed = email.trim().toLowerCase();
  if (trimmed.length > 255) return 'Email must not exceed 255 characters.';
  if (!EMAIL_REGEX.test(trimmed)) return 'Please provide a valid email address.';
  return null;
}

function validateAddress(address) {
  if (typeof address !== 'string' || !address.trim()) return 'Address is required.';
  if (address.trim().length > 400) return 'Address must not exceed 400 characters.';
  return null;
}

function validatePassword(password) {
  if (typeof password !== 'string') return 'Password is required.';
  if (password.length < 8 || password.length > 16) {
    return 'Password must be between 8 and 16 characters long.';
  }
  if (!UPPERCASE_REGEX.test(password)) {
    return 'Password must include at least one uppercase letter.';
  }
  if (!SPECIAL_CHAR_REGEX.test(password)) {
    return 'Password must include at least one special character.';
  }
  return null;
}

function validateRole(role) {
  if (!ALLOWED_ROLES.includes(role)) {
    return `Role must be one of: ${ALLOWED_ROLES.join(', ')}.`;
  }
  return null;
}

function validateRating(rating) {
  const num = Number(rating);
  if (!Number.isInteger(num) || num < 1 || num > 5) {
    return 'Rating must be an integer between 1 and 5.';
  }
  return null;
}

function collectErrors(checks) {
  const errors = {};
  for (const [field, error] of Object.entries(checks)) {
    if (error) errors[field] = error;
  }
  return Object.keys(errors).length > 0 ? errors : null;
}

module.exports = {
  ALLOWED_ROLES,
  validateName,
  validateEmail,
  validateAddress,
  validatePassword,
  validateRole,
  validateRating,
  collectErrors,
};
