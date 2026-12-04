const $ = (selector) => document.querySelector(selector);
$('#today').textContent = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium' }).format(new Date());

document.querySelectorAll('[data-logout]').forEach((button) => button.addEventListener('click', async () => {
  const response = await fetch('/api/logout', { method: 'POST' });
  const body = await response.json();
  window.location.assign(body.redirect);
}));

let allDevices = [];
let allUsers = [];

async function load() {
  const sessionResponse = await fetch('/api/session');
  if (!sessionResponse.ok) return window.location.assign('/login');
  const session = await sessionResponse.json();
  $('#admin-email').textContent = session.email;

  const response = await fetch('/api/admin/devices');
  if (!response.ok) return window.location.assign('/');
  allDevices = await response.json();

  renderTypes();
  renderStatus();
  renderDevices(allDevices);
}

function renderTypes() {
  [...new Set(allDevices.map((device) => device.type))].sort().forEach((type) => {
    const option = document.createElement('option');
    option.value = type;
    option.textContent = type;
    $('#type-filter').appendChild(option);
  });
}

function renderStatus() {
  ['Active', 'Repairable', 'Broken'].forEach((status) => {
    const option = document.createElement('option');
    option.value = status;
    option.textContent = status;
    $('#status-filter').appendChild(option);
  });
}

function isOverdue(device) {
  return device.assignedUser && device.dueDate && new Date(`${device.dueDate}T23:59:59`) < new Date();
}

function renderDevices(devices) {
  const search = $('#inventory-search').value.trim().toLowerCase();
  const type = $('#type-filter').value;
  const status = $('#status-filter').value;
  const filtered = devices.filter((device) =>
    (!type || device.type === type) &&
    (!status || device.status === status) &&
    (!search || `${device.assetId} ${device.serialNumber}`.toLowerCase().includes(search))
  );

  $('#total-count').textContent = devices.length;
  $('#available-count').textContent = devices.filter((device) => !device.assignedUser && device.status === 'Active').length;
  $('#overdue-count').textContent = devices.filter(isOverdue).length;

  $('#inventory-rows').innerHTML = filtered.length ? filtered.map((device) => `
    <tr>
      <td><strong>${device.assetId}</strong><br><span style="color:#68798a;font-size:12px">${device.serialNumber}</span></td>
      <td><strong>${device.manufacturer} ${device.model}</strong><br><span style="color:#68798a;font-size:12px">${device.type}</span></td>
      <td>${device.building}<br><span style="color:#68798a">${device.room}</span></td>
      <td>${device.department}</td>
      <td>${device.assignedUser || '<span style="color:#68798a">Unassigned</span>'}</td>
      <td><span class="status ${isOverdue(device) ? 'overdue' : device.status === 'Repairable' ? 'repairable' : ''}">${isOverdue(device) ? 'Overdue' : device.status}</span></td>
      <td><div class="row-actions"><button class="action-button" type="button" data-edit="${device.assetId}">Edit</button>${device.assignedUser ? `<button class="action-button" type="button" data-unassign="${device.assetId}">Remove assignment</button>` : `<button class="action-button" type="button" data-delete="${device.assetId}">Delete</button>`}</div></td>
    </tr>`).join('') : '<tr><td colspan="7"><div class="empty-state">No inventory matches your filters.</div></td></tr>';

  document.querySelectorAll('[data-delete]').forEach((button) => button.addEventListener('click', async () => {
    if (!confirm(`Delete device ${button.dataset.delete}?`)) return;
    const response = await fetch(`/api/admin/devices/${encodeURIComponent(button.dataset.delete)}`, { method: 'DELETE' });
    const body = await response.json();
    if (!response.ok) return alert(body.errors?.form || 'Unable to delete device.');
    load();
  }));

  document.querySelectorAll('[data-edit]').forEach((button) => button.addEventListener('click', (event) => {
    const row = event.target.closest('tr');
    const device = allDevices.find((item) => item.assetId === button.dataset.edit);
    if (!device) return;

    $('#edit-asset-id').value = device.assetId;
    $('#edit-serial-number').value = device.serialNumber;
    $('#edit-type').value = device.type;
    $('#edit-manufacturer').value = device.manufacturer;
    $('#edit-model').value = device.model;
    $('#edit-department').value = device.department;
    $('#edit-building').value = device.building;
    $('#edit-room').value = device.room;
    $('#edit-status').value = device.status;
    $('#edit-device-error').textContent = '';

    document.querySelectorAll('[name="edit-role"]').forEach((checkbox) => {
      checkbox.checked = device.allowedRoles.includes(checkbox.value);
    });

    $('#edit-device-dialog').showModal();
  }));

  document.querySelectorAll('[data-unassign]').forEach((button) => button.addEventListener('click', async () => {
    if (!confirm(`Remove the current assignment from ${button.dataset.unassign}?`)) return;
    const response = await fetch(`/api/admin/devices/${encodeURIComponent(button.dataset.unassign)}/unassign`, { method: 'POST' });
    const body = await response.json();
    if (!response.ok) return alert(body.errors?.form || 'Unable to remove assignment.');
    await load();
  }));
}

async function loadUsers() {
  const response = await fetch('/api/admin/users');
  if (!response.ok) return;
  allUsers = await response.json();
  $('#user-rows').innerHTML = allUsers.length ? allUsers.map((user) => `
    <tr>
      <td><strong>${user.email}</strong></td>
      <td>${user.role}</td>
      <td>${user.department || '<span style="color:#68798a">Not applicable</span>'}</td>
      <td><button class="action-button" type="button" data-delete-user="${user.email}">Delete</button></td>
    </tr>`).join('') : '<tr><td colspan="4"><div class="empty-state">No user accounts found.</div></td></tr>';

  document.querySelectorAll('[data-delete-user]').forEach((button) => button.addEventListener('click', async () => {
    if (!confirm(`Delete account ${button.dataset.deleteUser}?`)) return;
    const response = await fetch(`/api/admin/users/${encodeURIComponent(button.dataset.deleteUser)}`, { method: 'DELETE' });
    const body = await response.json();
    if (!response.ok) return alert(body.errors?.form || 'Unable to delete user.');
    loadUsers();
  }));
}

$('#add-user').addEventListener('click', async () => {
  const email = prompt('User email (use @westga.edu or @admin.edu):');
  if (!email) return;
  const password = prompt('Temporary password:');
  if (!password) return;
  const role = prompt('Role (Student, Staff, Professor, or Inventory Administrator):', 'Student');
  if (!role) return;
  const department = role === 'Inventory Administrator' ? null : prompt('Department:', 'Computer Science');

  const response = await fetch('/api/admin/users', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, role, department }),
  });
  const body = await response.json();
  if (!response.ok) return alert(body.errors?.form || 'Unable to create user.');
  loadUsers();
});

$('#add-device').addEventListener('click', async () => {
  const assetId = prompt('Asset ID:');
  if (!assetId) return;
  const serialNumber = prompt('Serial number:');
  if (!serialNumber) return;
  const type = prompt('Device type:', 'Laptop');
  const manufacturer = prompt('Manufacturer:', 'Dell');
  const model = prompt('Model:');
  if (!model) return;
  const department = prompt('Department:', 'Computer Science');
  const building = prompt('Building:', 'Technology Center');
  const room = prompt('Room:', '100');

  const response = await fetch('/api/admin/devices', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ assetId, serialNumber, type, manufacturer, model, department, building, room, status: 'Active', assignedUser: null, allowedRoles: ['Student', 'Staff', 'Professor'] }),
  });
  const body = await response.json();
  if (!response.ok) return alert(body.errors?.form || 'Unable to create device.');
  load();
});

$('#close-edit-dialog').addEventListener('click', () => $('#edit-device-dialog').close());
$('#cancel-edit').addEventListener('click', () => $('#edit-device-dialog').close());

$('#edit-device-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const allowedRoles = [...document.querySelectorAll('[name="edit-role"]:checked')].map((checkbox) => checkbox.value);
  if (allowedRoles.length === 0) {
    $('#edit-device-error').textContent = 'Select at least one permitted user role.';
    return;
  }

  const assetId = $('#edit-asset-id').value;
  const payload = {
    serialNumber: $('#edit-serial-number').value.trim(),
    type: $('#edit-type').value,
    manufacturer: $('#edit-manufacturer').value.trim(),
    model: $('#edit-model').value.trim(),
    department: $('#edit-department').value.trim(),
    building: $('#edit-building').value.trim(),
    room: $('#edit-room').value.trim(),
    status: $('#edit-status').value,
    allowedRoles,
  };

  const response = await fetch(`/api/admin/devices/${encodeURIComponent(assetId)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const body = await response.json();
  if (!response.ok) {
    $('#edit-device-error').textContent = body.errors?.form || 'Unable to update the device.';
    return;
  }

  $('#edit-device-dialog').close();
  await load();
});

async function loadReports() {
  const response = await fetch('/api/admin/reports');
  if (!response.ok) return;
  const reports = await response.json();
  const openReports = reports.filter((report) => !report.resolvedAt);

  $('#report-rows').innerHTML = openReports.length ? openReports.map((report) => `
    <tr>
      <td><strong>${report.assetId}</strong></td>
      <td>${report.reportedBy}</td>
      <td><span class="status ${report.status === 'Broken' ? 'overdue' : 'repairable'}">${report.status}</span></td>
      <td>${report.comment || '<span style="color:#68798a">No comment</span>'}</td>
      <td>${new Date(report.createdAt).toLocaleString()}</td>
      <td><button class="action-button" type="button" data-resolve-report="${report.id}">Resolve</button></td>
    </tr>`).join('') : '<tr><td colspan="6"><div class="empty-state">No unresolved device reports.</div></td></tr>';

  document.querySelectorAll('[data-resolve-report]').forEach((button) => button.addEventListener('click', async () => {
    const response = await fetch(`/api/admin/reports/${button.dataset.resolveReport}/resolve`, { method: 'POST' });
    if (!response.ok) {
      const body = await response.json();
      return alert(body.errors?.form || 'Unable to resolve report.');
    }
    loadReports();
  }));
}

load();
loadUsers();
loadReports();
