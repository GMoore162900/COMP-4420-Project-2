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

const SAMPLE_DEVICES = [
  { assetId: 'CS-LT-1001', serialNumber: 'SN-1001', type: 'Laptop', manufacturer: 'Dell', model: 'Latitude 5440', department: 'Computer Science', building: 'Technology Center', room: '210', status: 'Active', assignedUser: null, allowedRoles: ['Student', 'Staff', 'Professor'], checkoutDate: null, dueDate: null },
  { assetId: 'CS-LT-1002', serialNumber: 'SN-1002', type: 'Laptop', manufacturer: 'Lenovo', model: 'ThinkPad T14', department: 'Computer Science', building: 'Science Building', room: '315', status: 'Active', assignedUser: null, allowedRoles: ['Student', 'Professor'], checkoutDate: null, dueDate: null },
  { assetId: 'CS-DS-1003', serialNumber: 'SN-1003', type: 'Desktop', manufacturer: 'HP', model: 'ProDesk 400', department: 'Computer Science', building: 'Technology Center', room: 'Lab 2', status: 'Active', assignedUser: null, allowedRoles: ['Student', 'Staff'], checkoutDate: null, dueDate: null },
  { assetId: 'MT-LT-2001', serialNumber: 'SN-2001', type: 'Laptop', manufacturer: 'Apple', model: 'MacBook Air', department: 'Mathematics', building: 'Humanities Hall', room: '118', status: 'Active', assignedUser: null, allowedRoles: ['Student', 'Professor'], checkoutDate: null, dueDate: null },
  { assetId: 'BI-SB-3001', serialNumber: 'SN-3001', type: 'Smart Board', manufacturer: 'SMART', model: 'Board MX255', department: 'Biology', building: 'Science Building', room: '204', status: 'Active', assignedUser: null, allowedRoles: ['Staff', 'Professor'], checkoutDate: null, dueDate: null },
  { assetId: 'BA-PR-4001', serialNumber: 'SN-4001', type: 'Printer', manufacturer: 'Canon', model: 'imageCLASS MF', department: 'Business Administration', building: 'Business Building', room: '105', status: 'Repairable', assignedUser: null, allowedRoles: ['Staff'], checkoutDate: null, dueDate: null },
  { assetId: 'EN-LC-5001', serialNumber: 'SN-5001', type: 'Laptop Cart', manufacturer: 'LocknCharge', model: 'Carrier 30', department: 'English', building: 'Humanities Hall', room: '220', status: 'Active', assignedUser: null, allowedRoles: ['Staff', 'Professor'], checkoutDate: null, dueDate: null },
  { assetId: 'NU-RTR-6001', serialNumber: 'SN-6001', type: 'Router', manufacturer: 'Cisco', model: 'RV340', department: 'Nursing', building: 'Nursing Building', room: 'Network 1', status: 'Active', assignedUser: null, allowedRoles: ['Staff'], checkoutDate: null, dueDate: null },
  { assetId: 'LIB-LT-7001', serialNumber: 'SN-7001', type: 'Laptop', manufacturer: 'Dell', model: 'Latitude 7450', department: 'Library Services', building: 'Library', room: 'Circulation', status: 'Active', assignedUser: 'student@westga.edu', allowedRoles: ['Student', 'Staff'], checkoutDate: '2026-10-15', dueDate: '2026-10-29' },
  { assetId: 'IT-SW-8001', serialNumber: 'SN-8001', type: 'Network Switch', manufacturer: 'Cisco', model: 'Catalyst 9200', department: 'IT Services', building: 'IT Annex', room: 'Server Room', status: 'Active', assignedUser: null, allowedRoles: ['Staff'], checkoutDate: null, dueDate: null },
  { assetId: 'IT-LT-8002', serialNumber: 'SN-8002', type: 'Laptop', manufacturer: 'Lenovo', model: 'ThinkPad X1', department: 'IT Services', building: 'Technology Center', room: '145', status: 'Broken', assignedUser: null, allowedRoles: ['Staff'], checkoutDate: null, dueDate: null },
  { assetId: 'CS-LT-1004', serialNumber: 'SN-1004', type: 'Laptop', manufacturer: 'Microsoft', model: 'Surface Laptop 6', department: 'Computer Science', building: 'Technology Center', room: '205', status: 'Active', assignedUser: null, allowedRoles: ['Student', 'Professor'], checkoutDate: null, dueDate: null },
  { assetId: 'MT-DS-2002', serialNumber: 'SN-2002', type: 'Desktop', manufacturer: 'Dell', model: 'OptiPlex 7010', department: 'Mathematics', building: 'Humanities Hall', room: '215', status: 'Active', assignedUser: null, allowedRoles: ['Staff', 'Professor'], checkoutDate: null, dueDate: null },
  { assetId: 'BI-PR-3002', serialNumber: 'SN-3002', type: 'Printer', manufacturer: 'HP', model: 'LaserJet Pro', department: 'Biology', building: 'Science Building', room: '112', status: 'Active', assignedUser: null, allowedRoles: ['Staff', 'Professor'], checkoutDate: null, dueDate: null },
  { assetId: 'LIB-LT-7002', serialNumber: 'SN-7002', type: 'Laptop', manufacturer: 'Dell', model: 'Latitude 3550', department: 'Library Services', building: 'Library', room: 'West Desk', status: 'Active', assignedUser: null, allowedRoles: ['Student', 'Staff'], checkoutDate: null, dueDate: null },
];

module.exports = {
  DEPARTMENTS,
  BUILDINGS,
  ROLES,
  DEVICE_TYPES,
  DEVICE_STATUSES,
  DEFAULT_LOAN_DAYS,
  USER_DOMAIN,
  ADMIN_DOMAIN,
  SAMPLE_DEVICES,
};
