const path = require('node:path');
const fs = require('node:fs');
const { DatabaseSync } = require('better-sqlite3');
const { ROLES, DEPARTMENTS, DEVICE_TYPES, DEVICE_STATUSES } = require('./referenceData');
const { hashPassword, verifyPassword } = require('./passwords');

function openDatabase(databasePath) {
  fs.mkdirSync(path.dirname(databasePath), { recursive: true });
  return new DatabaseSync(databasePath);
}

class SqliteUserRepository {
  constructor(databasePath) {
    this.db = openDatabase(databasePath);
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS users (
        email TEXT PRIMARY KEY,
        password_hash TEXT NOT NULL,
        role TEXT NOT NULL,
        department TEXT
      );
    `);
  }

  async authenticate(email, password) {
    const normalized = email.trim().toLowerCase();
    const row = this.db.prepare('SELECT * FROM users WHERE email = ?').get(normalized);
    if (row && verifyPassword(password, row.password_hash)) {
      return this.public(row);
    }
    return null;
  }

  public(row) {
    return { email: row.email, role: row.role, department: row.department };
  }

  list() {
    return this.db.prepare('SELECT email, role, department FROM users ORDER BY email').all();
  }

  create({ email, password, role, department = null }) {
    const normalized = typeof email === 'string' ? email.trim().toLowerCase() : '';
    if (!normalized || !/^[^\s@]+@[^\s@]+$/.test(normalized)) throw new Error('Enter a valid email address');
    if (typeof password !== 'string' || password.length === 0) throw new Error('Password is required');

    const isAdmin = role === ROLES.ADMIN;
    if (isAdmin && !normalized.endsWith('@admin.edu')) throw new Error('Administrators must use @admin.edu');
    if (!isAdmin && !normalized.endsWith('@westga.edu')) throw new Error('University users must use @westga.edu');
    if (!Object.values(ROLES).includes(role)) throw new Error('Invalid role');
    if (!isAdmin && !DEPARTMENTS.includes(department)) throw new Error('Select a valid department');

    if (this.db.prepare('SELECT 1 FROM users WHERE email = ?').get(normalized)) throw new Error('Duplicate user');
    this.db.prepare('INSERT INTO users (email, password_hash, role, department) VALUES (?, ?, ?, ?)')
      .run(normalized, hashPassword(password), role, department);
    return { email: normalized, role, department };
  }

  update(email, updates) {
    const row = this.db.prepare('SELECT * FROM users WHERE email = ?').get(email);
    if (!row) return null;
    const role = updates.role || row.role;
    const department = role === ROLES.ADMIN ? null : (updates.department || row.department);
    if (updates.password) {
      this.db.prepare('UPDATE users SET role = ?, department = ?, password_hash = ? WHERE email = ?')
        .run(role, department, hashPassword(updates.password), email);
    } else {
      this.db.prepare('UPDATE users SET role = ?, department = ? WHERE email = ?')
        .run(role, department, email);
    }
    return { email, role, department };
  }

  delete(email) {
    return this.db.prepare('DELETE FROM users WHERE email = ?').run(email).changes > 0;
  }

  seed() {
    const count = this.db.prepare('SELECT COUNT(*) AS count FROM users').get().count;
    if (count) return;
    this.create({ email: 'student@westga.edu', password: 'Student123!', role: ROLES.STUDENT, department: 'Computer Science' });
    this.create({ email: 'staff@westga.edu', password: 'Staff123!', role: ROLES.STAFF, department: 'IT Services' });
    this.create({ email: 'professor@westga.edu', password: 'Professor123!', role: ROLES.PROFESSOR, department: 'Mathematics' });
    this.create({ email: 'admin@admin.edu', password: 'Admin123!', role: ROLES.ADMIN });
  }
}

class SqliteDeviceRepository {
  constructor(databasePath) {
    this.db = openDatabase(databasePath);
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS devices (
        asset_id TEXT PRIMARY KEY,
        serial_number TEXT NOT NULL UNIQUE,
        type TEXT NOT NULL,
        manufacturer TEXT NOT NULL,
        model TEXT NOT NULL,
        department TEXT NOT NULL,
        building TEXT NOT NULL,
        room TEXT NOT NULL,
        status TEXT NOT NULL,
        assigned_user TEXT,
        checkout_date TEXT,
        due_date TEXT,
        allowed_roles TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS device_reports (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        asset_id TEXT NOT NULL,
        reported_by TEXT NOT NULL,
        status TEXT NOT NULL,
        comment TEXT,
        created_at TEXT NOT NULL,
        resolved_at TEXT,
        FOREIGN KEY(asset_id) REFERENCES devices(asset_id)
      );
    `);
  }

  rowToDevice(row) {
    return {
      assetId: row.asset_id, serialNumber: row.serial_number, type: row.type,
      manufacturer: row.manufacturer, model: row.model, department: row.department,
      building: row.building, room: row.room, status: row.status,
      assignedUser: row.assigned_user, checkoutDate: row.checkout_date, dueDate: row.due_date,
      allowedRoles: JSON.parse(row.allowed_roles),
    };
  }

  list() { return this.db.prepare('SELECT * FROM devices ORDER BY asset_id').all().map((row) => this.rowToDevice(row)); }

  create(device) {
    if (this.db.prepare('SELECT 1 FROM devices WHERE asset_id = ? OR serial_number = ?').get(device.assetId, device.serialNumber)) {
      throw new Error('Duplicate asset ID or serial number');
    }
    this.db.prepare(`INSERT INTO devices
      (asset_id, serial_number, type, manufacturer, model, department, building, room, status, assigned_user, checkout_date, due_date, allowed_roles)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
      device.assetId, device.serialNumber, device.type, device.manufacturer, device.model,
      device.department, device.building, device.room, device.status,
      device.assignedUser || null, device.checkoutDate || null, device.dueDate || null,
      JSON.stringify(device.allowedRoles || [])
    );
    return this.get(device.assetId);
  }

  get(assetId) {
    const row = this.db.prepare('SELECT * FROM devices WHERE asset_id = ?').get(assetId);
    return row ? this.rowToDevice(row) : null;
  }

  update(assetId, device) {
    const current = this.get(assetId);
    if (!current) return null;
    const updated = { ...current, ...device };
    this.db.prepare(`UPDATE devices SET serial_number=?, type=?, manufacturer=?, model=?, department=?, building=?, room=?, status=?, assigned_user=?, checkout_date=?, due_date=?, allowed_roles=? WHERE asset_id=?`)
      .run(updated.serialNumber, updated.type, updated.manufacturer, updated.model, updated.department,
        updated.building, updated.room, updated.status, updated.assignedUser, updated.checkoutDate,
        updated.dueDate, JSON.stringify(updated.allowedRoles), assetId);
    return this.get(assetId);
  }

  returnDevice(assetId, returnedBy = null) {
    const device = this.get(assetId);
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
    const device = this.get(assetId);
    if (!device) return { ok: false, reason: 'not-found' };
    if (device.assignedUser) return { ok: false, reason: 'assigned' };
    this.db.prepare('DELETE FROM devices WHERE asset_id = ?').run(assetId);
    return { ok: true };
  }

  seed(devices) {
    if (this.db.prepare('SELECT COUNT(*) AS count FROM devices').get().count) return;
    devices.forEach((device) => this.create(device));
  }

  report(assetId, reportedBy, status, comment = '') {
    const device = this.get(assetId);
    if (!device) return { ok: false, reason: 'not-found' };
    if (device.assignedUser !== reportedBy) return { ok: false, reason: 'not-assigned' };
    if (!['Repairable', 'Broken'].includes(status)) return { ok: false, reason: 'invalid-status' };

    this.db.prepare(`INSERT INTO device_reports
      (asset_id, reported_by, status, comment, created_at)
      VALUES (?, ?, ?, ?, ?)`).run(assetId, reportedBy, status, comment.trim(), new Date().toISOString());

    const updated = this.update(assetId, { status });
    return { ok: true, report: this.reports(assetId)[0] || null, device: updated };
  }

  reports(assetId = null) {
    const rows = assetId
      ? this.db.prepare('SELECT * FROM device_reports WHERE asset_id = ? ORDER BY id DESC').all(assetId)
      : this.db.prepare('SELECT * FROM device_reports ORDER BY id DESC').all();
    return rows.map((row) => ({
      id: row.id,
      assetId: row.asset_id,
      reportedBy: row.reported_by,
      status: row.status,
      comment: row.comment,
      createdAt: row.created_at,
      resolvedAt: row.resolved_at,
    }));
  }

  resolveReport(reportId) {
    const result = this.db.prepare('UPDATE device_reports SET resolved_at = ? WHERE id = ? AND resolved_at IS NULL')
      .run(new Date().toISOString(), reportId);
    return result.changes > 0;
  }
}

module.exports = { SqliteUserRepository, SqliteDeviceRepository, openDatabase };
