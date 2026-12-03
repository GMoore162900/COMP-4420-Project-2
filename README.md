# COMP-4420 Project 2: IT Inventory Management System

## Project description

Project 2 reimplements the Project 1 IT Inventory Management System as a
Node.js web application. The system will provide a centralized way for a
university to track, assign, and maintain electronic devices across departments
and campus locations.

Authorized users will sign in, identify their department, view available
devices, check out equipment, update the condition of their assigned devices,
and return equipment. Inventory administrators will manage device records and
monitor assignments. The system will support authentication, role-based
authorization, due-date validation, device-status tracking, and inventory
creation, viewing, updating, and deletion.

Device categories include laptops, desktop computers, smart boards, laptop
carts, printers, routers, network switches, and other approved electronics.
Device records include an asset identifier, device type, manufacturer, model,
location, department, assigned user, checkout date, due date, and status.

## Core rules

- Users must provide valid university credentials; email addresses must be
  validated against the `westga.edu` domain.
- A user with an overdue assignment cannot check out another device until the
  overdue assignment is returned or resolved by an authorized administrator.
- Only available devices can be assigned.
- Device status is limited to `Active`, `Repairable`, or `Broken`.
- Protected inventory actions require authentication and the appropriate role.

## Planning documents

- [Product backlog](documentation/product-backlog.md)
- [Sprint backlog](documentation/sprint-backlog.md)
- [Development process and CI requirements](documentation/development-process.md)

These documents describe planned work; they do not imply that the application,
CI checks, or branch protection have been implemented.
