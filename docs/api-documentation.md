# PeopleFlow API

Base URL: `http://localhost:4000/api`

All protected endpoints require:

```text
Authorization: Bearer <JWT>
```

## Authentication

| Method | Path | Access | Description |
|---|---|---|---|
| GET | `/health` | Public | Database-backed health check |
| POST | `/auth/login` | Public | Login and return JWT |

Example:

```bash
curl -X POST http://localhost:4000/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"admin@peopleflow.test","password":"Admin@123"}'
```

## Employee

| Method | Path | Access |
|---|---|---|
| GET | `/employees` | Admin, HR |
| POST | `/employees` | Admin, HR |
| GET | `/employees/:id` | Admin, HR, owner |
| PATCH | `/employees/:id` | Admin, HR |
| DELETE | `/employees/:id` | Admin, HR |

## Attendance

| Method | Path | Access |
|---|---|---|
| POST | `/attendance/check-in` | Authenticated employee/admin/HR |
| POST | `/attendance/check-out` | Authenticated employee/admin/HR |
| GET | `/attendance/history` | Authenticated employee/admin/HR |

## Leave

| Method | Path | Access |
|---|---|---|
| POST | `/leaves` | Employee/Admin/HR |
| GET | `/leaves` | Employee/Admin/HR |
| PATCH | `/leaves/:id/review` | Admin/HR |

## Payroll and reports

| Method | Path | Access |
|---|---|---|
| POST | `/salary-structures` | Admin/HR |
| GET | `/salary-structures/:employeeId` | Admin/HR/owner |
| POST | `/payroll/generate` | Admin/HR |
| GET | `/payroll` | Admin/HR/employee |
| GET | `/reports/summary` | Admin/HR |
| GET | `/reports/employees/csv` | Admin/HR |

## Error format

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid request data"
  }
}
```

