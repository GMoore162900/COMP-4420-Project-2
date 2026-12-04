const form = document.getElementById('login-form');
const emailInput = document.getElementById('email');
const departmentGroup = document.getElementById('department-group');
const departmentSelect = document.getElementById('department');

const ADMIN_DOMAIN = '@admin.edu';

function setError(field, message) {
  document.getElementById(`${field}-error`).textContent = message || '';
}

function clearErrors() {
  ['form', 'email', 'password', 'department'].forEach((field) => setError(field));
}

// Administrators are not tied to a department, so hide the field for admin emails.
function updateDepartmentVisibility() {
  const isAdmin = emailInput.value.trim().toLowerCase().endsWith(ADMIN_DOMAIN);
  departmentGroup.hidden = isAdmin;
}

async function loadDepartments() {
  const response = await fetch('/api/departments');
  const departments = await response.json();
  departments.forEach((name) => {
    const option = document.createElement('option');
    option.value = name;
    option.textContent = name;
    departmentSelect.appendChild(option);
  });
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  clearErrors();

  const payload = {
    email: emailInput.value,
    password: document.getElementById('password').value,
    department: departmentSelect.value,
  };

  try {
    const response = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const body = await response.json();

    if (response.ok) {
      window.location.assign(body.redirect);
      return;
    }
    Object.entries(body.errors || {}).forEach(([field, message]) => setError(field, message));
  } catch {
    setError('form', 'Unable to reach the server. Please try again.');
  }
});

emailInput.addEventListener('input', updateDepartmentVisibility);
loadDepartments().catch(() => setError('form', 'Unable to load departments.'));
