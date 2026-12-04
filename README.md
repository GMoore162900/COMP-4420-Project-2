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

## Running the application

From the project root on Windows:

```powershell
cd code
npm install
npm start
```

Open **http://localhost:3000** in a browser. If port 3000 is already in use,
stop the existing server before starting the application again.

## Accessing the screens

The login page routes users according to their email domain and credentials:

| Screen | Exact account email | Password | Department |
| --- | --- | --- | --- |
| Available devices / assignments | `student@westga.edu` | `Student123!` | Computer Science |
| Available devices / assignments | `staff@westga.edu` | `Staff123!` | IT Services |
| Available devices / assignments | `professor@westga.edu` | `Professor123!` | Mathematics |
| Admin inventory dashboard | `admin@admin.edu` | `Admin123!` | Not required |

For Professor's Use

| Available devices / assignments | `jonathan.corley@westga.edu` | `Professor123!` | Computer Science |
| Admin inventory dashboard | `jonathan.corley@admin.edu` | `Admin123!` | Not required | 

Only accounts created by the seeded data or by an authenticated administrator
can log in. Arbitrary `@westga.edu` and `@admin.edu` email addresses are not
accepted unless an administrator has explicitly created that exact account.

- A stored `@westga.edu` account with the correct password opens `/devices`.
- University users must select the department stored for their account.
- A stored `@admin.edu` account with the correct password opens `/admin`.

Administrators do not need to select a department.
- Use the **Sign out** button on either protected screen to end the session.

> These accounts and credentials are development sample accounts. They are
> intended for local access and demonstration, not as production credentials.

## Data storage and administrator management

The current deployment profile uses in-memory repositories (no SQL database
required). On each server start, the application seeds development sample
accounts and 15 sample devices.

Data is not persisted across restarts in this profile. If the process restarts,
any runtime changes to users, assignments, inventory, and reports are reset to
the seed data.

After signing in with an `@admin.edu` account and `Admin123!`, the admin
dashboard allows administrators to:

- View all devices and filter inventory
- Add a device record
- Edit an existing device's serial number, type, manufacturer, model, department,
  building, room, permitted roles, and status
- Change device status to `Active`, `Repairable`, or `Broken`
- Delete an unassigned device
- View all user accounts
- Create or delete user accounts
- View overdue assignment counts
- View condition reports submitted for assigned devices
- Resolve reported device issues

### Reporting assigned devices

A regular university user can report an assigned device as `Repairable` or
`Broken` from the **My assignments** section. The report may include a written
comment. Reporting changes the device status immediately and sends the report
to the admin dashboard.

### Returning devices

Regular users can return an assigned device from **My assignments** using the
**Return** button. The device is removed from their assignment and checkout and
due dates are cleared. A device with `Active` status becomes available again.
`Repairable` or `Broken` devices remain unavailable until an administrator
changes or resolves their status.

Administrators can remove an assignment by selecting **Remove assignment** in
the inventory dashboard. This keeps the inventory record but clears the assigned
user and checkout information. It does not delete the device.
