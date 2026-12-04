const crypto = require('node:crypto');
const path = require('node:path');
const express = require('express');
const session = require('express-session');

const { DEPARTMENTS, ROLES, DEVICE_TYPES, DEVICE_STATUSES, DEFAULT_LOAN_DAYS, SAMPLE_DEVICES } = require('./referenceData');
const { validateLogin } = require('./validation');
const { createSampleUserRepository } = require('./userRepository');
const { SqliteUserRepository, SqliteDeviceRepository } = require('./sqliteRepository');

const PUBLIC_DIR = path.join(__dirname, '..', 'public');

function homeFor(user) {
  return user.role === ROLES.ADMIN ? '/admin' : '/devices';
}

function requireRole(isAllowed) {
  return (req, res, next) => {
    const user = req.session.user;
    if (!user) {
      return res.redirect('/login');
    }
    if (!isAllowed(user)) {
      return res.redirect(homeFor(user));
    }
    return next();
  };
}

function createApp({ userRepository = null, deviceRepository = null, sessionSecret, databasePath = path.join(__dirname, '..', 'data', 'inventory.db') } = {}) {
  const sqlUsers = userRepository || new SqliteUserRepository(databasePath);
  const sqlDevices = deviceRepository || new SqliteDeviceRepository(databasePath);
  sqlUsers.seed?.();
  sqlDevices.seed?.(SAMPLE_DEVICES);

  const app = express();

  app.disable('x-powered-by');
  app.use(express.json({ limit: '10kb' }));
  app.use(
    session({
      name: 'sid',
      secret: sessionSecret || process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex'),
      resave: false,
      saveUninitialized: false,
      cookie: {
        httpOnly: true,
        sameSite: 'strict',
        secure: process.env.NODE_ENV === 'production',
        maxAge: 1000 * 60 * 60,
      },
    })
  );

  app.get('/', (req, res) => {
    res.redirect(req.session.user ? homeFor(req.session.user) : '/login');
  });

  app.get('/login', (req, res) => {
    if (req.session.user) {
      return res.redirect(homeFor(req.session.user));
    }
    return res.sendFile(path.join(PUBLIC_DIR, 'login.html'));
  });

  app.get('/api/departments', (req, res) => {
    res.json(DEPARTMENTS);
  });

  app.post('/api/login', async (req, res, next) => {
    try {
      const { errors, email, kind, department } = validateLogin(req.body || {});
      if (Object.keys(errors).length > 0) {
        return res.status(400).json({ errors });
      }

      const user = await sqlUsers.authenticate(email, req.body.password);
      const roleMatchesDomain =
        user && (kind === 'admin') === (user.role === ROLES.ADMIN);
      const departmentMatchesAccount =
        !user || kind === 'admin' || user.department === department;
      if (!roleMatchesDomain || !departmentMatchesAccount) {
        return res.status(401).json({ errors: { form: 'Invalid email, password, or department.' } });
      }

      // Regenerate the session to prevent session fixation.
      return req.session.regenerate((err) => {
        if (err) {
          return next(err);
        }
        req.session.user = { email: user.email, role: user.role, department: user.department };
        return res.json({ redirect: homeFor(req.session.user) });
      });
    } catch (err) {
      return next(err);
    }
  });

  app.post('/api/logout', (req, res, next) => {
    req.session.destroy((err) => {
      if (err) {
        return next(err);
      }
      res.clearCookie('sid');
      return res.json({ redirect: '/login' });
    });
  });

  // Protected pages.
  app.get('/devices', requireRole((user) => user.role !== ROLES.ADMIN), (req, res) => {
    res.sendFile(path.join(PUBLIC_DIR, 'devices.html'));
  });

  app.get('/admin', requireRole((user) => user.role === ROLES.ADMIN), (req, res) => {
    res.sendFile(path.join(PUBLIC_DIR, 'admin.html'));
  });

  app.get('/api/session', (req, res) => {
    if (!req.session.user) return res.sendStatus(401);
    res.json(req.session.user);
  });

  app.get('/api/devices', requireRole((user) => user.role !== ROLES.ADMIN), (req, res) => {
    const user = req.session.user;
    const devices = sqlDevices.list().filter((device) =>
      device.department === user.department &&
      device.status === 'Active' &&
      !device.assignedUser &&
      device.allowedRoles.includes(user.role)
    );
    res.json(devices);
  });

  app.get('/api/assigned', requireRole((user) => user.role !== ROLES.ADMIN), (req, res) => {
    res.json(sqlDevices.list().filter((device) => device.assignedUser === req.session.user.email));
  });

  app.post('/api/devices/checkout', requireRole((user) => user.role !== ROLES.ADMIN), (req, res) => {
    const overdue = sqlDevices.list().find((device) =>
      device.assignedUser === req.session.user.email &&
      device.dueDate && new Date(`${device.dueDate}T23:59:59`) < new Date()
    );
    if (overdue) {
      return res.status(409).json({ errors: { form: `You have an overdue assignment: ${overdue.assetId}, due ${overdue.dueDate}.` } });
    }

    const assetId = typeof req.body.assetId === 'string' ? req.body.assetId : '';
    const device = sqlDevices.get(assetId);
    if (!device || device.assignedUser || device.status !== 'Active' ||
        device.department !== req.session.user.department ||
        !device.allowedRoles.includes(req.session.user.role)) {
      return res.status(409).json({ errors: { form: 'This device is not available.' } });
    }

    const checkoutDate = new Date();
    const dueDate = new Date(checkoutDate);
    dueDate.setDate(dueDate.getDate() + DEFAULT_LOAN_DAYS);
    const updated = sqlDevices.update(assetId, {
      assignedUser: req.session.user.email,
      checkoutDate: checkoutDate.toISOString().slice(0, 10),
      dueDate: dueDate.toISOString().slice(0, 10),
    });
    res.json({ device: updated });
  });

  app.post('/api/devices/:assetId/return', requireRole((user) => user.role !== ROLES.ADMIN), (req, res) => {
    const result = sqlDevices.returnDevice(req.params.assetId, req.session.user.email);
    if (result.reason === 'not-found') return res.status(404).json({ errors: { form: 'Device not found.' } });
    if (result.reason === 'not-assigned') return res.status(409).json({ errors: { form: 'This device is not assigned.' } });
    if (result.reason === 'not-owner') return res.status(403).json({ errors: { form: 'You can only return devices assigned to you.' } });
    res.json(result);
  });

  app.post('/api/devices/:assetId/report', requireRole((user) => user.role !== ROLES.ADMIN), (req, res) => {
    const status = req.body.status;
    const comment = typeof req.body.comment === 'string' ? req.body.comment : '';
    const result = sqlDevices.report(req.params.assetId, req.session.user.email, status, comment);

    if (result.reason === 'not-found') return res.status(404).json({ errors: { form: 'Device not found.' } });
    if (result.reason === 'not-assigned') return res.status(403).json({ errors: { form: 'You can only report devices assigned to you.' } });
    if (result.reason === 'invalid-status') return res.status(400).json({ errors: { form: 'Reported status must be Repairable or Broken.' } });
    res.status(201).json(result);
  });

  app.get('/api/admin/devices', requireRole((user) => user.role === ROLES.ADMIN), (req, res) => {
    res.json(sqlDevices.list());
  });

  app.get('/api/admin/reports', requireRole((user) => user.role === ROLES.ADMIN), (req, res) => {
    res.json(sqlDevices.reports());
  });

  app.post('/api/admin/reports/:reportId/resolve', requireRole((user) => user.role === ROLES.ADMIN), (req, res) => {
    if (!sqlDevices.resolveReport(Number(req.params.reportId))) {
      return res.status(404).json({ errors: { form: 'Report not found or already resolved.' } });
    }
    res.json({ ok: true });
  });

  app.post('/api/admin/devices', requireRole((user) => user.role === ROLES.ADMIN), (req, res) => {
    try {
      res.status(201).json(sqlDevices.create(req.body));
    } catch (error) {
      res.status(400).json({ errors: { form: error.message } });
    }
  });

  app.put('/api/admin/devices/:assetId', requireRole((user) => user.role === ROLES.ADMIN), (req, res) => {
    const allowedStatuses = ['Active', 'Repairable', 'Broken'];
    if (req.body.status && !allowedStatuses.includes(req.body.status)) {
      return res.status(400).json({ errors: { form: 'Status must be Active, Repairable, or Broken.' } });
    }
    if (req.body.allowedRoles && (!Array.isArray(req.body.allowedRoles) || req.body.allowedRoles.length === 0)) {
      return res.status(400).json({ errors: { form: 'Select at least one permitted user role.' } });
    }
    try {
      const updated = sqlDevices.update(req.params.assetId, req.body);
      if (!updated) return res.status(404).json({ errors: { form: 'Device not found.' } });
      res.json(updated);
    } catch (error) {
      res.status(400).json({ errors: { form: error.message.includes('UNIQUE') ? 'Duplicate serial number.' : error.message } });
    }
  });

  app.delete('/api/admin/devices/:assetId', requireRole((user) => user.role === ROLES.ADMIN), (req, res) => {
    const result = sqlDevices.delete(req.params.assetId);
    if (result.reason === 'assigned') {
      return res.status(409).json({ errors: { form: 'Assigned devices cannot be deleted.' } });
    }
    if (result.reason === 'not-found') {
      return res.status(404).json({ errors: { form: 'Device not found.' } });
    }
    res.json({ ok: true });
  });

  app.get('/api/admin/users', requireRole((user) => user.role === ROLES.ADMIN), (req, res) => {
    res.json(sqlUsers.list());
  });

  app.post('/api/admin/users', requireRole((user) => user.role === ROLES.ADMIN), (req, res) => {
    try {
      res.status(201).json(sqlUsers.create(req.body));
    } catch (error) {
      res.status(400).json({ errors: { form: error.message } });
    }
  });

  app.put('/api/admin/users/:email', requireRole((user) => user.role === ROLES.ADMIN), (req, res) => {
    const updated = sqlUsers.update(req.params.email.toLowerCase(), req.body);
    if (!updated) return res.status(404).json({ errors: { form: 'User not found.' } });
    res.json(updated);
  });

  app.delete('/api/admin/users/:email', requireRole((user) => user.role === ROLES.ADMIN), (req, res) => {
    const deleted = sqlUsers.delete(req.params.email.toLowerCase());
    if (!deleted) return res.status(404).json({ errors: { form: 'User not found.' } });
    res.json({ ok: true });
  });

  app.post('/api/admin/devices/:assetId/unassign', requireRole((user) => user.role === ROLES.ADMIN), (req, res) => {
    const result = sqlDevices.returnDevice(req.params.assetId);
    if (result.reason === 'not-found') return res.status(404).json({ errors: { form: 'Device not found.' } });
    if (result.reason === 'not-assigned') return res.status(409).json({ errors: { form: 'This device is not assigned.' } });
    res.json(result);
  });

  app.use(express.static(PUBLIC_DIR, { index: false }));

  app.use((err, req, res, next) => {
    console.error(err);
    res.status(500).json({ errors: { form: 'Something went wrong. Please try again.' } });
  });

  return app;
}

if (require.main === module) {
  const port = process.env.PORT || 3000;
  createApp().listen(port, () => {
    console.log(`Server listening on http://localhost:${port}`);
  });
}

module.exports = { createApp };
