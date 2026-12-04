const crypto = require('node:crypto');
const path = require('node:path');
const express = require('express');
const session = require('express-session');

const { DEPARTMENTS, ROLES } = require('./referenceData');
const { validateLogin } = require('./validation');
const { createSampleUserRepository } = require('./userRepository');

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

function createApp({ userRepository = createSampleUserRepository(), sessionSecret } = {}) {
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

      const user = await userRepository.authenticate(email, req.body.password);
      const roleMatchesDomain =
        user && (kind === 'admin') === (user.role === ROLES.ADMIN);
      if (!roleMatchesDomain) {
        return res.status(401).json({ errors: { form: 'Invalid email or password.' } });
      }

      // Regenerate the session to prevent session fixation.
      return req.session.regenerate((err) => {
        if (err) {
          return next(err);
        }
        req.session.user = { email: user.email, role: user.role, department };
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

  // Placeholders until the user and admin pages are built.
  app.get('/devices', requireRole((user) => user.role !== ROLES.ADMIN), (req, res) => {
    res.type('text').send(`Device selection page (not built yet). Department: ${req.session.user.department}`);
  });

  app.get('/admin', requireRole((user) => user.role === ROLES.ADMIN), (req, res) => {
    res.type('text').send('Admin dashboard (not built yet).');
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
