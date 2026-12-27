# PeopleFlow Architecture

## Project structure

The repository separates the browser application, REST API, and database initialization:

```text
frontend/   React, Vite, Nginx production image
backend/    Express REST API and Jest tests
database/   PostgreSQL initialization SQL
docs/       Architecture and deployment documentation
```

## Container architecture

```text
Browser -> frontend:80/Nginx -> backend:4000/Express -> database:5432/PostgreSQL
                                      |
                                  JWT auth
                                  Role guards
                                  Zod validation
```

Nginx serves the built React assets and proxies `/api` to the backend's Compose service name. PostgreSQL is accessible only on the private Compose network and is the only component that owns persistent database state.

## Backend request flow

```text
Routes -> Authentication/Authorization -> Validation -> Controllers
      -> Services -> Repositories -> PostgreSQL
```

The flow is implemented with Express routers, middleware, controllers, an authentication service, and parameterized `pg` repository queries.

## Database design

The normalized schema includes `roles`, `users`, `employees`, `attendance`, `leave_requests`, `salary_structures`, `payroll`, and `payslips`.

Important relationships:

- `users.role_id` references `roles.id`.
- `employees.user_id` optionally references `users.id`.
- attendance, leave, salary, and payroll records reference employees.
- payroll references a salary structure and one payslip.

Unique constraints protect employee codes, emails, employee/day attendance, employee/month payroll, payslip numbers, and role names. Foreign keys and indexes preserve integrity and improve lookup performance.

