const $ = (selector) => document.querySelector(selector);
const today = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium' }).format(new Date());
$('#today').textContent = today;

document.querySelectorAll('[data-logout]').forEach((button) => button.addEventListener('click', async () => {
  const response = await fetch('/api/logout', { method: 'POST' });
  const body = await response.json();
  window.location.assign(body.redirect);
}));

async function loadSessionAndDevices() {
  const sessionResponse = await fetch('/api/session');
  if (!sessionResponse.ok) return window.location.assign('/login');
  const session = await sessionResponse.json();
  $('#user-email').textContent = session.email;
  $('#user-department').textContent = session.department;
  $('#department-stat').textContent = session.department;
  $('#user-initial').textContent = session.email.charAt(0).toUpperCase();

  const devicesResponse = await fetch('/api/devices');
  const devices = await devicesResponse.json();
  renderTypes(devices);
  renderDevices(devices);
  $('#available-count').textContent = devices.length;
}

function renderTypes(devices) {
  const types = [...new Set(devices.map((device) => device.type))].sort();
  types.forEach((type) => {
    const option = document.createElement('option');
    option.value = type;
    option.textContent = type;
    $('#type-filter').appendChild(option);
  });
}

let allDevices = [];

function renderDevices(devices) {
  allDevices = devices;
  const search = $('#device-search').value.trim().toLowerCase();
  const type = $('#type-filter').value;
  const filtered = devices.filter((device) =>
    (!type || device.type === type) &&
    (!search || `${device.assetId} ${device.model}`.toLowerCase().includes(search))
  );

  $('#device-rows').innerHTML = filtered.length ? filtered.map((device) => `
    <tr>
      <td><strong>${device.assetId}</strong></td>
      <td>${device.type}</td>
      <td><strong>${device.manufacturer} ${device.model}</strong></td>
      <td>${device.building}<br><span style="color:#68798a">${device.room}</span></td>
      <td><span class="status">${device.status}</span></td>
      <td><button class="action-button primary" type="button" data-checkout="${device.assetId}">Check out</button></td>
    </tr>`).join('') : '<tr><td colspan="6"><div class="empty-state">No devices match your filters.</div></td></tr>';

  document.querySelectorAll('[data-checkout]').forEach((button) => button.addEventListener('click', () => checkout(button.dataset.checkout)));
}

async function checkout(assetId) {
  const response = await fetch('/api/devices/checkout', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ assetId })
  });
  const body = await response.json();
  if (!response.ok) return alert(body.errors?.form || 'Unable to check out this device.');
  alert(`Checked out ${body.device.assetId}. Due ${body.device.dueDate}.`);
  location.reload();
}

async function loadAssignedDevices() {
  const response = await fetch('/api/assigned');
  if (!response.ok) return;
  const devices = await response.json();
  $('#assigned-count').textContent = devices.length;
  $('#assigned-rows').innerHTML = devices.length ? devices.map((device) => `
    <tr>
      <td><strong>${device.assetId}</strong></td>
      <td><strong>${device.manufacturer} ${device.model}</strong></td>
      <td>${device.building}<br><span style="color:#68798a">${device.room}</span></td>
      <td>${device.dueDate || '—'}</td>
      <td><span class="status ${device.status === 'Repairable' ? 'repairable' : device.status === 'Broken' ? 'overdue' : ''}">${device.status}</span></td>
      <td><div class="row-actions"><button class="action-button" type="button" data-report="${device.assetId}" data-status="Repairable">Repairable</button><button class="action-button" type="button" data-report="${device.assetId}" data-status="Broken">Broken</button><button class="action-button primary" type="button" data-return="${device.assetId}">Return</button></div></td>
    </tr>`).join('') : '<tr><td colspan="6"><div class="empty-state">You have no assigned devices.</div></td></tr>';

  document.querySelectorAll('[data-report]').forEach((button) => button.addEventListener('click', () => reportDevice(button.dataset.report, button.dataset.status)));
  document.querySelectorAll('[data-return]').forEach((button) => button.addEventListener('click', () => returnDevice(button.dataset.return)));
}

async function reportDevice(assetId, status) {
  const comment = prompt(`Describe why ${assetId} is ${status.toLowerCase()}:`) || '';
  const response = await fetch(`/api/devices/${encodeURIComponent(assetId)}/report`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status, comment }),
  });
  const body = await response.json();
  if (!response.ok) return alert(body.errors?.form || 'Unable to report this device.');
  alert(`${assetId} was reported as ${status}.`);
  await loadAssignedDevices();
  await loadSessionAndDevices();
}

async function returnDevice(assetId) {
  if (!confirm(`Return device ${assetId}?`)) return;
  const response = await fetch(`/api/devices/${encodeURIComponent(assetId)}/return`, { method: 'POST' });
  const body = await response.json();
  if (!response.ok) return alert(body.errors?.form || 'Unable to return this device.');
  alert(`${assetId} was returned successfully.`);
  await loadAssignedDevices();
  await loadSessionAndDevices();
}

$('#device-search').addEventListener('input', () => renderDevices(allDevices));
$('#type-filter').addEventListener('change', () => renderDevices(allDevices));
loadSessionAndDevices();
loadAssignedDevices();
