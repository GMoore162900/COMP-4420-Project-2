const { ROLES, DEPARTMENTS } = require('./referenceData');
const { hashPassword, verifyPassword } = require('./passwords');

// In-memory placeholder; replace with the SQL-backed implementation, keeping the same interface.
class InMemoryUserRepository {
  constructor(users = []) {
    this.users = new Map();
    users.forEach((user) => this.create(user));
  }

  // Resolves to the user (without the password hash) when credentials match, otherwise null.
  async authenticate(email, password) {
    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const user = this.users.get(normalizedEmail);

    // Always run a hash comparison so response time does not reveal whether the email exists.
    let stored = user ? user.passwordHash : DUMMY_HASH;
    let matches = verifyPassword(password, stored);

    if (!matches || !user) {
      return null;
    }

    const { passwordHash, ...publicUser } = user;
    return publicUser;
  }

  list() {
    return [...this.users.values()]
      .sort((a, b) => a.email.localeCompare(b.email))
      .map((user) => {
        const { passwordHash, ...publicUser } = user;
        return publicUser;
      });
  }

  create({ email, password, role, department = null }) {
    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    if (!normalizedEmail || !/^[^\s@]+@[^\s@]+$/.test(normalizedEmail)) {
      throw new Error('Enter a valid email address');
    }
    if (typeof password !== 'string' || password.length === 0) {
      throw new Error('Password is required');
    }
    if (!Object.values(ROLES).includes(role)) {
      throw new Error('Invalid role');
    }

    const isAdmin = role === ROLES.ADMIN;
    if (isAdmin && !normalizedEmail.endsWith('@admin.edu')) throw new Error('Administrators must use @admin.edu');
    if (!isAdmin && !normalizedEmail.endsWith('@westga.edu')) throw new Error('University users must use @westga.edu');
    if (!isAdmin && !DEPARTMENTS.includes(department)) throw new Error('Select a valid department');

    if (this.users.has(normalizedEmail)) {
      throw new Error('Duplicate user');
    }

    const saved = {
      email: normalizedEmail,
      passwordHash: hashPassword(password),
      role,
      department: isAdmin ? null : department,
    };
    this.users.set(normalizedEmail, saved);
    const { passwordHash, ...publicUser } = saved;
    return publicUser;
  }

  update(email, updates) {
    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const existing = this.users.get(normalizedEmail);
    if (!existing) return null;

    const role = updates.role || existing.role;
    if (!Object.values(ROLES).includes(role)) throw new Error('Invalid role');

    const isAdmin = role === ROLES.ADMIN;
    const department = isAdmin ? null : (updates.department || existing.department);
    if (!isAdmin && !DEPARTMENTS.includes(department)) throw new Error('Select a valid department');

    const next = {
      ...existing,
      role,
      department,
      passwordHash: updates.password ? hashPassword(updates.password) : existing.passwordHash,
    };

    this.users.set(normalizedEmail, next);
    const { passwordHash, ...publicUser } = next;
    return publicUser;
  }

  delete(email) {
    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    return this.users.delete(normalizedEmail);
  }

  seed() {
    if (this.users.size > 0) return;
    this.create({ email: 'student@westga.edu', password: 'Student123!', role: ROLES.STUDENT, department: 'Computer Science' });
    this.create({ email: 'staff@westga.edu', password: 'Staff123!', role: ROLES.STAFF, department: 'IT Services' });
    this.create({ email: 'professor@westga.edu', password: 'Professor123!', role: ROLES.PROFESSOR, department: 'Mathematics' });
    this.create({ email: 'admin@admin.edu', password: 'Admin123!', role: ROLES.ADMIN });
  }
}

const DUMMY_HASH = hashPassword('not-a-real-password');

// Development sample accounts only.
function createSampleUserRepository() {
  return new InMemoryUserRepository([
    { email: 'student@westga.edu', password: 'Student123!', role: ROLES.STUDENT, department: 'Computer Science' },
    { email: 'staff@westga.edu', password: 'Staff123!', role: ROLES.STAFF, department: 'IT Services' },
    { email: 'professor@westga.edu', password: 'Professor123!', role: ROLES.PROFESSOR, department: 'Mathematics' },
    { email: 'admin@admin.edu', password: 'Admin123!', role: ROLES.ADMIN },
  ]);
}

module.exports = { InMemoryUserRepository, createSampleUserRepository };
