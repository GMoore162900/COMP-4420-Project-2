const { DEPARTMENTS, BUILDINGS, DEVICE_TYPES, DEVICE_STATUSES, ROLES } = require('./referenceData');

const REPORTABLE_DEVICE_STATUSES = new Set(['Repairable', 'Broken']);

function normalizedString(value) {
  return typeof value === 'string' ? value.trim() : '';
}

class InMemoryDeviceRepository {
  constructor(devices = []) {
    this.devices = new Map();
    this.reportsList = [];
    this.nextReportId = 1;

    devices.forEach((device) => this.create(device));
  }

  list() {
    return [...this.devices.values()]
      .sort((a, b) => a.assetId.localeCompare(b.assetId))
      .map((device) => ({ ...device, allowedRoles: [...device.allowedRoles] }));
  }

  get(assetId) {
    const device = this.devices.get(assetId);
    return device ? { ...device, allowedRoles: [...device.allowedRoles] } : null;
  }

  create(device) {
    const payload = this.validateAndNormalize(device, { existingAssetId: null });
    this.assertNoDuplicateIdentifiers(payload.assetId, payload.serialNumber);
    this.devices.set(payload.assetId, payload);
    return this.get(payload.assetId);
  }

  update(assetId, updates) {
    const current = this.devices.get(assetId);
    if (!current) return null;

    const payload = this.validateAndNormalize({ ...current, ...updates }, { existingAssetId: assetId });
    this.assertNoDuplicateIdentifiers(payload.assetId, payload.serialNumber, assetId);

    this.devices.set(assetId, payload);
    return this.get(assetId);
  }

  returnDevice(assetId, returnedBy = null) {
    const device = this.devices.get(assetId);
    if (!device) return { ok: false, reason: 'not-found' };
    if (!device.assignedUser) return { ok: false, reason: 'not-assigned' };
    if (returnedBy && device.assignedUser !== returnedBy) return { ok: false, reason: 'not-owner' };

    const updated = this.update(assetId, {
      assignedUser: null,
      checkoutDate: null,
      dueDate: null,
      status: device.status === 'Active' ? 'Active' : device.status,
    });
    return { ok: true, device: updated };
  }

  delete(assetId) {
    const device = this.devices.get(assetId);
    if (!device) return { ok: false, reason: 'not-found' };
    if (device.assignedUser) return { ok: false, reason: 'assigned' };
    this.devices.delete(assetId);
    return { ok: true };
  }

  seed(devices) {
    if (this.devices.size > 0) return;
    devices.forEach((device) => this.create(device));
  }

  report(assetId, reportedBy, status, comment = '') {
    const device = this.devices.get(assetId);
    if (!device) return { ok: false, reason: 'not-found' };
    if (device.assignedUser !== reportedBy) return { ok: false, reason: 'not-assigned' };
    if (!REPORTABLE_DEVICE_STATUSES.has(status)) return { ok: false, reason: 'invalid-status' };

    const report = {
      id: this.nextReportId++,
      assetId,
      reportedBy,
      status,
      comment: normalizedString(comment),
      createdAt: new Date().toISOString(),
      resolvedAt: null,
    };
    this.reportsList.unshift(report);

    const updated = this.update(assetId, { status });
    return { ok: true, report: { ...report }, device: updated };
  }

  reports(assetId = null) {
    const matches = assetId
      ? this.reportsList.filter((entry) => entry.assetId === assetId)
      : this.reportsList;
    return matches.map((entry) => ({ ...entry }));
  }

  resolveReport(reportId) {
    const report = this.reportsList.find((entry) => entry.id === reportId && !entry.resolvedAt);
    if (!report) return false;
    report.resolvedAt = new Date().toISOString();
    return true;
  }

  assertNoDuplicateIdentifiers(assetId, serialNumber, skipAssetId = null) {
    for (const [currentAssetId, device] of this.devices.entries()) {
      if (skipAssetId && currentAssetId === skipAssetId) continue;
      if (currentAssetId === assetId || device.serialNumber === serialNumber) {
        throw new Error('Duplicate asset ID or serial number');
      }
    }
  }

  validateAndNormalize(device, { existingAssetId = null } = {}) {
    const normalized = {
      assetId: normalizedString(device.assetId),
      serialNumber: normalizedString(device.serialNumber),
      type: normalizedString(device.type),
      manufacturer: normalizedString(device.manufacturer),
      model: normalizedString(device.model),
      department: normalizedString(device.department),
      building: normalizedString(device.building),
      room: normalizedString(device.room),
      status: normalizedString(device.status),
      assignedUser: normalizedString(device.assignedUser) || null,
      checkoutDate: normalizedString(device.checkoutDate) || null,
      dueDate: normalizedString(device.dueDate) || null,
      allowedRoles: Array.isArray(device.allowedRoles) ? [...device.allowedRoles] : [],
    };

    if (!normalized.assetId) throw new Error('Asset ID is required');
    if (!normalized.serialNumber) throw new Error('Serial number is required');
    if (!normalized.type || !DEVICE_TYPES.includes(normalized.type)) throw new Error('Select a valid device type');
    if (!normalized.manufacturer) throw new Error('Manufacturer is required');
    if (!normalized.model) throw new Error('Model is required');
    if (!normalized.department || !DEPARTMENTS.includes(normalized.department)) throw new Error('Select a valid department');
    if (!normalized.building || !BUILDINGS.includes(normalized.building)) throw new Error('Select a valid building');
    if (!normalized.room) throw new Error('Room is required');
    if (!normalized.status || !DEVICE_STATUSES.includes(normalized.status)) throw new Error('Status must be Active, Repairable, or Broken.');

    if (!Array.isArray(normalized.allowedRoles) || normalized.allowedRoles.length === 0) {
      throw new Error('Select at least one permitted user role.');
    }
    const validRoles = new Set(Object.values(ROLES));
    const uniqueRoles = [...new Set(normalized.allowedRoles.map((role) => normalizedString(role)).filter(Boolean))];
    if (uniqueRoles.length === 0 || uniqueRoles.some((role) => !validRoles.has(role))) {
      throw new Error('Select valid permitted user roles.');
    }
    normalized.allowedRoles = uniqueRoles;

    if (normalized.assetId !== existingAssetId && existingAssetId !== null) {
      throw new Error('Asset ID cannot be changed.');
    }

    if (!normalized.assignedUser) {
      normalized.checkoutDate = null;
      normalized.dueDate = null;
    }

    return normalized;
  }
}

function createSampleDeviceRepository(sampleDevices = []) {
  return new InMemoryDeviceRepository(sampleDevices);
}

module.exports = { InMemoryDeviceRepository, createSampleDeviceRepository };