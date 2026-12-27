# PeopleFlow

PeopleFlow is a Dockerized HR and payroll management system for managing fictional employees, attendance, leave, salary structures, payroll, payslips, role permissions, and CSV reports.

## Technology

- React 19 and Vite
- Express.js and Node.js
- PostgreSQL 16
- JWT, bcrypt, Zod validation
- Jest and Supertest
- Docker, Docker Compose, and Nginx

## Quick start

Copy the environment template and start the three services:

```bash
cp .env.example .env
docker compose build
docker compose up -d
docker compose ps
```

Open `http://localhost:3000`.

Demo accounts:

| Role | Email | Password |
|---|---|---|
| Admin | `admin@peopleflow.test` | `Admin@123` |
| HR | `hr@peopleflow.test` | `Hr@12345` |
| Employee | `ethan.clark@peopleflow.test` | `Employee@123` |

## Verification commands

```bash
curl http://localhost:4000/api/health
docker compose logs backend
docker compose logs database
docker compose exec database psql -U peopleflow -d peopleflow -c "SELECT COUNT(*) FROM employees;"
docker compose restart backend
docker compose down
docker compose up -d
```

`docker compose down` removes containers and the default network but preserves the named `peopleflow-postgres` volume. `docker compose down -v` also deletes that database volume.

## Testing

```bash
cd backend
npm test
cd ../frontend
npm run build
```

Additional documentation is in [docs/architecture.md](/workspaces/PeopleFlow/docs/architecture.md), [docs/api-documentation.md](/workspaces/PeopleFlow/docs/api-documentation.md), and [docs/deployment-guide.md](/workspaces/PeopleFlow/docs/deployment-guide.md).

