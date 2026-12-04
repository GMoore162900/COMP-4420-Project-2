# Sprint backlog

This is the Project 1 sprint backlog translated from JavaFX to a Node.js web
application. The original sprint assignments and story points are retained;
all stories are **Not Started**. Sprint 1 alone does not deliver the complete
MVP because several priority-1 stories are scheduled for Sprint 2.

## Sprint 1

| ID | Priority | Story and acceptance criteria | Points |
| --- | ---: | --- | ---: |
| FND-1 | 1 | Establish a Node.js project with browser navigation between login, device selection, and admin dashboard; maintain a signed-in user session. | 3 |
| FND-2 | 1 | Define user, device, department, building, role, and device-status models. Devices include asset ID, serial number, type, manufacturer, model, department, building, room, status, assigned user, checkout date, due date, and allowed roles; validate statuses. | 3 |
| FND-3 | 1 | Provide user and device repositories with CRUD operations and replaceable storage; reject duplicate asset IDs and serial numbers. | 3 |
| FND-4 | 1 | Provide development sample data with at least two students, two staff, two professors, one administrator, 15 devices across departments and buildings, and an overdue assignment. | 2 |
| FND-5 | 1 | Test university email validation, overdue checks, role eligibility, allowed statuses, and device availability. | 3 |
| LOG-1 | 1 | Provide email, masked password, department selection, and sign-in controls. Valid credentials open the appropriate page; invalid credentials show a message and remain on login. | 3 |
| LOG-2 | 1 | Trim and validate email case-insensitively against the `westga.edu` domain before credential checking; display a clear error for invalid addresses. | 2 |
| LOG-3 | 1 | Require students, staff, and professors to select a department from the reference list and store it in the session. | 2 |
| LOG-4 | 1 | Route administrators to the admin dashboard and other users to device selection; administrators need not select a department. | 3 |
| DEV-1 | 1 | Show unassigned, Active devices in the user's department with asset ID, type, manufacturer, model, building, room, and status. Assigned, Repairable, and Broken devices cannot be selected. | 5 |
| ADM-1 | 1 | Provide an admin-only view of all devices, including identifying information, location, status, assigned user, and checkout and due dates. | 5 |
| ADM-3 | 1 | Let administrators create a device with required identifying, location, and status fields; reject duplicate asset IDs and serial numbers and show the new record. | 5 |

**Total: 12 stories, 39 points.**

## Sprint 2

| ID | Priority | Story and acceptance criteria | Points |
| --- | ---: | --- | ---: |
| LOG-5 | 4 | Show inline messages for missing email, password, or required department; block invalid submission and never show passwords in messages. | 2 |
| LOG-6 | 3 | Provide sign-out on protected pages, clear the session, and return to login. | 1 |
| DEV-2 | 1 | Filter devices by administrator-configured allowed roles; users cannot see or assign devices disallowed for their role. | 3 |
| DEV-3 | 2 | Provide a device-type filter that updates the list. | 2 |
| DEV-4 | 1 | Assign a selected available device to the user, record today's checkout date and the default due date, mark it unavailable, and refresh the list. | 5 |
| DEV-5 | 1 | Reject assignment if any of the user's assignments is overdue; identify the overdue device and due date and leave data unchanged. | 3 |
| DEV-6 | 1 | Show the user's assigned equipment, including asset ID, model, location, checkout date, due date, and status; show an empty state and highlight overdue dates. | 2 |
| DEV-7 | 1 | Allow a user to save `Active`, `Repairable`, or `Broken` for an assigned device; Repairable and Broken devices are unavailable to others. | 3 |
| DEV-8 | 2 | Allow a user to return an assigned device; clear assignment dates and user, and make it available again only if Active. | 2 |
| DEV-9 | 4 | Confirm assignment with asset ID and due date, and confirm return. | 1 |
| ADM-2 | 2 | Combine filters for type, department, building, and status with asset ID or serial number search; provide a clear-filters action. | 3 |
| ADM-4 | 2 | Record and edit building and room; show both in the inventory list. | 2 |
| ADM-5 | 1 | Allow administrators to select permitted user types per device; require at least one and use them for device eligibility. | 3 |
| ADM-6 | 1 | Edit an existing device using the same validation as creation and show the updated record. | 3 |
| ADM-7 | 1 | Require confirmation before deletion and reject deletion of an assigned device with an explanation. | 3 |
| ADM-8 | 2 | Highlight overdue assignments and show an overdue count. | 2 |
| ADM-9 | 1 | Restrict the dashboard and server-side create, update, and delete operations to administrators; reject unauthorized access clearly. | 2 |

**Total: 17 stories, 42 points.**

## Reference data and assumptions

These values were assumptions in the Project 1 sprint backlog and should be
confirmed before implementation:

- Departments: Computer Science, Mathematics, Biology, Business
  Administration, English, Nursing, Library Services, and IT Services.
- Buildings: Science Building, Business Building, Humanities Hall, Nursing
  Building, Library, Student Center, Technology Center, and IT Annex.
- User types: Student, Staff, Professor, and Inventory Administrator.
- Device types: Laptop, Desktop, Smart Board, Laptop Cart, Printer, Router,
  Network Switch, and Other.
- Default loan length: 14 days. A due date before today is overdue.
- Administrators are not tied to a department and can view all departments.
- Administrators select at least one permitted user type per device. Asset ID
  and serial number are separate and both are unique.
- Sprint capacity of 42 points is a placeholder, not a measured team velocity.
