// Reference data from the sprint backlog; assumptions to be confirmed.
const DEPARTMENTS = [
  'Computer Science',
  'Mathematics',
  'Biology',
  'Business Administration',
  'English',
  'Nursing',
  'Library Services',
  'IT Services',
];

const BUILDINGS = [
  'Science Building',
  'Business Building',
  'Humanities Hall',
  'Nursing Building',
  'Library',
  'Student Center',
  'Technology Center',
  'IT Annex',
];

const ROLES = Object.freeze({
  STUDENT: 'Student',
  STAFF: 'Staff',
  PROFESSOR: 'Professor',
  ADMIN: 'Inventory Administrator',
});

const DEVICE_TYPES = [
  'Laptop',
  'Desktop',
  'Smart Board',
  'Laptop Cart',
  'Printer',
  'Router',
  'Network Switch',
  'Other',
];

const DEVICE_STATUSES = ['Active', 'Repairable', 'Broken'];

const DEFAULT_LOAN_DAYS = 14;

const USER_DOMAIN = 'westga.edu';
const ADMIN_DOMAIN = 'admin.edu';

module.exports = {
  DEPARTMENTS,
  BUILDINGS,
  ROLES,
  DEVICE_TYPES,
  DEVICE_STATUSES,
  DEFAULT_LOAN_DAYS,
  USER_DOMAIN,
  ADMIN_DOMAIN,
};
