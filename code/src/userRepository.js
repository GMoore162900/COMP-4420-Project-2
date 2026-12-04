const { ROLES } = require('./referenceData');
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

  create({ email, password, role, department = null }) {
    const normalizedEmail = email.trim().toLowerCase();
    if (this.users.has(normalizedEmail)) {
      throw new Error(`Duplicate user: ${email}`);
    }
    this.users.set(normalizedEmail, { email: normalizedEmail, passwordHash: hashPassword(password), role, department });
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
