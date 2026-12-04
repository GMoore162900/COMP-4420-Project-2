const { DEPARTMENTS, USER_DOMAIN, ADMIN_DOMAIN } = require('./referenceData');

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+$/;

function normalizeEmail(email) {
  return typeof email === 'string' ? email.trim().toLowerCase() : '';
}

// Returns 'user' or 'admin' based on the email domain, or null if the domain is not allowed.
function classifyEmail(email) {
  const normalized = normalizeEmail(email);
  if (!EMAIL_PATTERN.test(normalized)) {
    return null;
  }
  const domain = normalized.slice(normalized.lastIndexOf('@') + 1);
  if (domain === USER_DOMAIN) {
    return 'user';
  }
  if (domain === ADMIN_DOMAIN) {
    return 'admin';
  }
  return null;
}

function isValidDepartment(department) {
  return DEPARTMENTS.includes(department);
}

// Returns { errors: { field: message }, email, kind, department } for a login submission.
function validateLogin({ email, password, department }) {
  const errors = {};
  const normalizedEmail = normalizeEmail(email);
  let kind = null;

  if (!normalizedEmail) {
    errors.email = 'Email is required.';
  } else {
    kind = classifyEmail(normalizedEmail);
    if (!kind) {
      errors.email = `Email must end in @${USER_DOMAIN} or @${ADMIN_DOMAIN}.`;
    }
  }

  if (typeof password !== 'string' || password.length === 0) {
    errors.password = 'Password is required.';
  }

  // Administrators are not tied to a department.
  if (kind === 'user' && !isValidDepartment(department)) {
    errors.department = 'Select a department.';
  }

  return {
    errors,
    email: normalizedEmail,
    kind,
    department: kind === 'user' ? department : null,
  };
}

module.exports = { normalizeEmail, classifyEmail, isValidDepartment, validateLogin };
