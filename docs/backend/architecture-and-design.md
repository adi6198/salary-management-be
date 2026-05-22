# Salary Management Backend — Architecture & System Design

> **Version**: 1.3 (Final)  
> **Date**: 2026-05-22  
> **Status**: Approved  
> **Source**: [PRODUCT_REQUIREMENTS.md](file:///f:/workspace/salary-management-be/PRODUCT_REQUIREMENTS.md) / [v3-final-product-requirements.md](file:///f:/workspace/salary-management-be/docs/requirements/v3-final-product-requirements.md)

---

## 1. Tech Stack Summary

| Layer | Choice | Notes |
|-------|--------|-------|
| **Backend** | Node.js + Express + **JavaScript** | REST API, no TypeScript |
| **Database** | PostgreSQL | Relational, strong for aggregation queries |
| **ORM** | **Sequelize** | Migrations, seeding, model definitions. Pairs with `sequelize-mock` for TDD |
| **Auth** | JWT (Bearer token in `Authorization` header) | `bcrypt` for password hashing, `jsonwebtoken` for tokens. **24-hour expiry, no refresh token** |
| **Validation** | **Custom validators** | Lightweight validation functions — no external library |
| **Logging** | **Winston** | Structured JSON logging with levels (error, warn, info, debug) |
| **Country Data** | **`i18n-iso-countries`** | ISO 3166 country list — enforced on both frontend and backend |
| **Testing** | **Jest** + **sequelize-mock** | TDD approach — write tests first |
| **Repo Strategy** | Separate repos | Backend = `salary-management-be`, Frontend = separate |

### Why Sequelize over Prisma?

| Aspect | Sequelize | Prisma |
|--------|-----------|--------|
| **Language** | Native JS — no codegen, no build step | Requires codegen (`prisma generate`), TS-centric |
| **TDD** | `sequelize-mock` provides out-of-the-box mocking for models and queries | Mocking requires manual wrapping or third-party libs |
| **Maturity** | 10+ years, massive ecosystem, well-documented patterns | Newer, still evolving some APIs |
| **Migrations** | CLI-generated, customizable raw SQL migrations | Auto-generated from schema, less control |
| **Raw Queries** | `sequelize.query()` for complex dashboard aggregations | `prisma.$queryRaw` — similar capability |

**Known Sequelize drawbacks to keep in mind:**
- **No automatic type safety** — since we're using JS, we rely on custom validation + Sequelize model validations + tests rather than compile-time types
- **Verbose model definitions** — more boilerplate than Prisma's schema DSL
- **N+1 query risk** — eager loading needs explicit `include` clauses (we'll follow strict patterns)
- **Transaction API** — slightly more verbose than Prisma's `$transaction`, but fully functional

> [!TIP]
> We mitigate the type-safety gap through **TDD discipline** (Jest), **Sequelize model-level validations**, and **custom request validators** on every API boundary.

---

## 2. Database Schema

### Why Two Tables: `users` vs `employees`?

> [!IMPORTANT]
> These are **fundamentally different entities** with different purposes:
>
> | | `users` | `employees` |
> |---|---------|-------------|
> | **Who** | HR managers who **log in** to the app | Employee records being **managed** by HR |
> | **Purpose** | Authentication & identity | HR data management |
> | **Auth** | Has `password_hash`, issues JWT | No login capability (v1) |
> | **Audit** | Referenced as `changed_by` in audit logs | Referenced as the **subject** of audit logs |
> | **Count** | Very few (1–5 admins) | Hundreds to thousands |
>
> An HR manager (user) managing 500 employee records is **not** themselves an employee record. Merging them would conflate authentication concerns with HR data, violating the **Single Responsibility Principle**.
>
> The `user_id` column on the `employees` table creates an **optional link** between the two — a user account _can_ be associated with an employee record, but they remain separate entities.

> [!NOTE]
> **Future extensibility — Employee self-service portal**: In a future version, we may need to extend login capabilities to employees themselves, allowing them to view and update their own details (e.g., phone, address, emergency contacts). The architecture already supports this cleanly:
> - The `user_id` FK on `employees` is the **ready-made seam** — create a user account for the employee and link it
> - Add a new role `EMPLOYEE` to the `role` enum
> - The `users` table remains the **single authentication boundary** — no auth logic leaks into the `employees` table
> - Role-based middleware can gate which routes/fields an `EMPLOYEE` vs `HR_MANAGER` can access
> - Audit trail continues to work as-is — `changed_by` still references `users.id`

---

### ERD (Entity-Relationship Diagram)

```mermaid
erDiagram
    USERS {
        uuid id PK
        varchar email UK
        varchar password_hash
        varchar first_name
        varchar last_name
        enum role "HR_MANAGER"
        boolean is_active "default true"
        timestamp created_at
        timestamp updated_at
    }

    DEPARTMENTS {
        uuid id PK
        varchar name UK
        boolean is_active "default true"
        timestamp created_at
        timestamp updated_at
    }

    JOB_TITLES {
        uuid id PK
        varchar name UK
        boolean is_active "default true"
        timestamp created_at
        timestamp updated_at
    }

    EMPLOYEES {
        uuid id PK
        varchar employee_code UK "auto-generated EMP-0001"
        uuid user_id FK "nullable, unique -> users.id"
        varchar first_name
        varchar last_name
        varchar email UK
        varchar phone
        enum gender "MALE|FEMALE|OTHER|PREFER_NOT_TO_SAY"
        date date_of_birth "NOT NULL"
        date hire_date
        uuid department_id FK
        uuid job_title_id FK
        varchar country "ISO 3166 validated"
        varchar city
        decimal salary_local "precision 15,2"
        varchar currency "e.g. INR, GBP, EUR"
        decimal salary_usd "precision 15,2"
        enum employment_type "FULL_TIME|PART_TIME|CONTRACT|INTERN"
        boolean is_active "default true - soft delete"
        enum deactivation_reason "RESIGNED|TERMINATED|END_OF_CONTRACT"
        date deactivated_on "nullable"
        timestamp created_at
        timestamp updated_at
    }

    AUDIT_LOGS {
        uuid id PK
        uuid employee_id FK
        enum action "CREATED|UPDATED|DELETED"
        varchar change_reason "nullable for CREATED"
        jsonb changes "array of field-level diffs"
        uuid changed_by FK "-> users.id"
        timestamp created_at
    }

    USERS ||--o| EMPLOYEES : "user_id"
    USERS ||--o{ AUDIT_LOGS : "changed_by"
    DEPARTMENTS ||--o{ EMPLOYEES : "department_id"
    JOB_TITLES ||--o{ EMPLOYEES : "job_title_id"
    EMPLOYEES ||--o{ AUDIT_LOGS : "employee_id"
```

---

### 2.1 `users` Table

Stores login accounts for authentication and audit identity. Includes `first_name` and `last_name` so audit trail entries can display the user's name directly without extra joins.

| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| `id` | `UUID` | PK, default `gen_random_uuid()` | |
| `email` | `VARCHAR(255)` | UNIQUE, NOT NULL | Login identifier |
| `password_hash` | `VARCHAR(255)` | NOT NULL | bcrypt hash |
| `first_name` | `VARCHAR(100)` | NOT NULL | Displayed in audit trail `changedBy` |
| `last_name` | `VARCHAR(100)` | NOT NULL | Displayed in audit trail `changedBy` |
| `role` | `ENUM('HR_MANAGER')` | NOT NULL, default `'HR_MANAGER'` | Single role for v1 |
| `is_active` | `BOOLEAN` | NOT NULL, default `true` | |
| `created_at` | `TIMESTAMPTZ` | NOT NULL, default `now()` | |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL, default `now()` | Auto-updated |

**Indexes**: `UNIQUE(email)`

---

### 2.2 `departments` Table

Backend-managed lookup table. Pre-seeded, not exposed via UI.

| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| `id` | `UUID` | PK, default `gen_random_uuid()` | |
| `name` | `VARCHAR(100)` | UNIQUE, NOT NULL | e.g. "Engineering" |
| `is_active` | `BOOLEAN` | NOT NULL, default `true` | |
| `created_at` | `TIMESTAMPTZ` | NOT NULL, default `now()` | |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL, default `now()` | |

**Seed data**: Engineering, Marketing, Sales, HR, Finance, Operations, Legal, Support

---

### 2.3 `job_titles` Table

Backend-managed lookup table — same pattern as `departments`. Ensures job title consistency across dashboards (avoids "Senior Engineer" vs "Sr. Engineer" fragmentation).

| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| `id` | `UUID` | PK, default `gen_random_uuid()` | |
| `name` | `VARCHAR(200)` | UNIQUE, NOT NULL | e.g. "Senior Software Engineer" |
| `is_active` | `BOOLEAN` | NOT NULL, default `true` | |
| `created_at` | `TIMESTAMPTZ` | NOT NULL, default `now()` | |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL, default `now()` | |

**Seed data**: Software Engineer, Senior Software Engineer, Staff Engineer, Engineering Manager, Product Manager, Project Manager, Designer, Senior Designer, Analyst, Senior Analyst, Team Lead, Director, VP, Consultant, Intern

---

### 2.4 `employees` Table

Core table. Supports soft-delete via `is_active` + `deactivated_on` + `deactivation_reason`. Optionally linked to a `users` record via `user_id`.

| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| `id` | `UUID` | PK, default `gen_random_uuid()` | |
| `employee_code` | `VARCHAR(20)` | UNIQUE, NOT NULL | **Auto-generated** by backend: `EMP-0001`, `EMP-0002`, etc. |
| `user_id` | `UUID` | FK → `users.id`, UNIQUE, NULLABLE | Optional link to a login account. One-to-one. |
| `first_name` | `VARCHAR(100)` | NOT NULL | |
| `last_name` | `VARCHAR(100)` | NOT NULL | |
| `email` | `VARCHAR(255)` | UNIQUE, NOT NULL | |
| `phone` | `VARCHAR(20)` | NOT NULL | |
| `gender` | `ENUM` | NOT NULL | `MALE`, `FEMALE`, `OTHER`, `PREFER_NOT_TO_SAY` |
| `date_of_birth` | `DATE` | NOT NULL | Mandatory |
| `hire_date` | `DATE` | NOT NULL | |
| `department_id` | `UUID` | FK → `departments.id`, NOT NULL | Selected from lookup |
| `job_title_id` | `UUID` | FK → `job_titles.id`, NOT NULL | Selected from lookup |
| `country` | `VARCHAR(100)` | NOT NULL | Validated against `i18n-iso-countries` ISO 3166 list |
| `city` | `VARCHAR(100)` | NOT NULL | Mandatory |
| `salary_local` | `DECIMAL(15,2)` | NOT NULL | Local currency amount |
| `currency` | `VARCHAR(3)` | NOT NULL | ISO 4217 code (INR, GBP, EUR, USD) |
| `salary_usd` | `DECIMAL(15,2)` | NOT NULL | USD equivalent, manually entered |
| `employment_type` | `ENUM` | NOT NULL | `FULL_TIME`, `PART_TIME`, `CONTRACT`, `INTERN` |
| `is_active` | `BOOLEAN` | NOT NULL, default `true` | `false` = soft-deleted |
| `deactivation_reason` | `ENUM` | NULLABLE | `RESIGNED`, `TERMINATED`, `END_OF_CONTRACT`. Set on soft-delete |
| `deactivated_on` | `DATE` | NULLABLE | Date of deactivation. Set on soft-delete |
| `created_at` | `TIMESTAMPTZ` | NOT NULL, default `now()` | |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL, default `now()` | Auto-updated |

**Employee Code Auto-Generation**:
- Format: `EMP-XXXX` (zero-padded, 4+ digits)
- Generated in `employeeService.create()` by querying `MAX(employee_code)` and incrementing
- First employee → `EMP-0001`, second → `EMP-0002`, etc.
- The code is returned in responses but never accepted in create requests

**Indexes**:
- `UNIQUE(employee_code)`
- `UNIQUE(user_id)` — one-to-one relationship, at most one employee per user
- `UNIQUE(email)`
- `INDEX(department_id)`
- `INDEX(job_title_id)`
- `INDEX(is_active)`
- `INDEX(country)`
- `INDEX(gender)`
- `INDEX(employment_type)`
- Composite: `INDEX(department_id, country)` — for cross-tab dashboard queries
- Composite: `INDEX(job_title_id, country)` — for job title + country dashboards

---

### 2.5 `audit_logs` Table

Immutable append-only log. One row per change event.

| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| `id` | `UUID` | PK, default `gen_random_uuid()` | |
| `employee_id` | `UUID` | FK → `employees.id`, NOT NULL | Which employee changed |
| `action` | `ENUM` | NOT NULL | `CREATED`, `UPDATED`, `DELETED` |
| `change_reason` | `TEXT` | NULLABLE | Required for `UPDATED` / `DELETED`, NULL for `CREATED` |
| `changes` | `JSONB` | NOT NULL | See structure below |
| `changed_by` | `UUID` | FK → `users.id`, NOT NULL | Who made the change |
| `created_at` | `TIMESTAMPTZ` | NOT NULL, default `now()` | When it happened |

**`changes` JSONB structure**:
```json
// For CREATED — snapshot of all initial values
[
  { "field": "first_name", "oldValue": null, "newValue": "Jane" },
  { "field": "salary_local", "oldValue": null, "newValue": 8500000 }
]

// For UPDATED — only changed fields
[
  { "field": "salary_local", "oldValue": 8000000, "newValue": 8500000 },
  { "field": "salary_usd", "oldValue": 96000, "newValue": 102000 }
]

// For DELETED — deactivation captured, changes = []
[]
```

**Indexes**:
- `INDEX(employee_id)`
- `INDEX(changed_by)`
- `INDEX(created_at DESC)` — for "most recent first" queries

---

## 3. API Routes

> **Base URL**: `/api/v1`  
> **Auth**: All routes (except login) require `Authorization: Bearer <jwt>` header.  
> **Standard error response**: `{ "success": false, "error": { "code": "VALIDATION_ERROR", "message": "...", "details": [...] } }`  
> **Standard success response**: `{ "success": true, "data": ... }`

### 3.1 Authentication

| Method | Endpoint | Description | Auth Required | Request Body | Response |
|--------|----------|-------------|:---:|--------------|----------|
| `POST` | `/auth/login` | Login with email & password | ❌ | `{ email, password }` | `{ token, user: { id, email, firstName, lastName, role } }` |
| `GET` | `/auth/me` | Get current user profile | ✅ | — | `{ id, email, firstName, lastName, role }` |

> [!NOTE]
> No registration endpoint — HR manager accounts are seeded or created via a CLI/admin script. Password reset is skipped for v1.

---

### 3.2 Employees (CRUD)

| Method | Endpoint | Description | Auth | Request Body / Query Params |
|--------|----------|-------------|:---:|-----------------------------|
| `POST` | `/employees` | Create a new employee | ✅ | See [Create Body](#create-employee-body) |
| `GET` | `/employees` | List employees (paginated, filtered, sorted) | ✅ | See [Query Params](#list-employees-query-params) |
| `GET` | `/employees/:id` | Get a single employee by ID | ✅ | — |
| `PUT` | `/employees/:id` | Update an employee (full update) | ✅ | See [Update Body](#update-employee-body) |
| `DELETE` | `/employees/:id` | Soft-delete an employee | ✅ | See [Delete Body](#delete-employee-body) |

#### Create Employee Body

```json
{
  "firstName": "Jane",
  "lastName": "Doe",
  "email": "jane.doe@company.com",
  "phone": "+91-9876543210",
  "gender": "FEMALE",
  "dateOfBirth": "1992-03-15",
  "hireDate": "2024-01-10",
  "departmentId": "uuid-here",
  "jobTitleId": "uuid-here",
  "country": "India",
  "city": "Bangalore",
  "salaryLocal": 8500000,
  "currency": "INR",
  "salaryUsd": 102000,
  "employmentType": "FULL_TIME"
}
```

> [!NOTE]
> `employeeCode` is auto-generated by the backend. `user_id` is not set at creation. `country` is validated against the ISO 3166 list. All fields above are required.

#### Update Employee Body

```json
{
  "firstName": "Jane",
  "lastName": "Smith",
  "salaryLocal": 9000000,
  "salaryUsd": 108000,
  "changeReason": "Annual salary revision"
}
```

> [!IMPORTANT]
> `changeReason` is **required** for every update and delete. The API returns `400` if it's missing.

#### Delete Employee Body

```json
{
  "changeReason": "Employee resigned from the organization",
  "deactivationReason": "RESIGNED",
  "deactivatedOn": "2026-05-15"
}
```

> [!IMPORTANT]
> All three fields are **required** for deletion:
> - `changeReason` — free text for the audit log
> - `deactivationReason` — enum: `RESIGNED`, `TERMINATED`, `END_OF_CONTRACT`
> - `deactivatedOn` — date of deactivation (last working day)

#### List Employees Query Params

```
GET /api/v1/employees?
  status=active|inactive|all          # default: active
  &search=jane                        # searches first_name, last_name, email, employee_code
  &department=uuid                    # filter by department ID
  &jobTitle=uuid                      # filter by job title ID
  &country=India                      # filter by country (ISO name)
  &city=Bangalore                     # filter by city
  &gender=FEMALE                      # filter by gender
  &employmentType=FULL_TIME           # filter by employment type
  &currency=INR                       # filter by currency
  &sortBy=name|hireDate|department|salary  # default: name
  &sortOrder=asc|desc                 # default: asc
  &page=1                            # default: 1
  &pageSize=20                       # default: 20, max: 100
```

**Response** (paginated):
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "employeeCode": "EMP-0001",
      "firstName": "Jane",
      "department": { "id": "uuid", "name": "Engineering" },
      "jobTitle": { "id": "uuid", "name": "Senior Software Engineer" },
      ...
    }
  ],
  "pagination": {
    "page": 1,
    "pageSize": 20,
    "totalItems": 142,
    "totalPages": 8
  }
}
```

---

### 3.3 Departments

| Method | Endpoint | Description | Auth | Notes |
|--------|----------|-------------|:---:|-------|
| `GET` | `/departments` | List all active departments | ✅ | For frontend dropdown |

**Response**:
```json
{
  "success": true,
  "data": [
    { "id": "uuid", "name": "Engineering" },
    { "id": "uuid", "name": "Finance" }
  ]
}
```

---

### 3.4 Job Titles

| Method | Endpoint | Description | Auth | Notes |
|--------|----------|-------------|:---:|-------|
| `GET` | `/job-titles` | List all active job titles | ✅ | For frontend dropdown |

**Response**:
```json
{
  "success": true,
  "data": [
    { "id": "uuid", "name": "Software Engineer" },
    { "id": "uuid", "name": "Senior Software Engineer" }
  ]
}
```

---

### 3.5 Audit Trail

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|:---:|
| `GET` | `/employees/:id/audit-logs` | Get change history for an employee | ✅ |

**Query Params**:
```
?page=1&pageSize=20
```

**Response**:
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "action": "UPDATED",
      "changeReason": "Annual salary revision",
      "changes": [
        { "field": "salaryLocal", "oldValue": 8500000, "newValue": 9000000 },
        { "field": "salaryUsd", "oldValue": 102000, "newValue": 108000 }
      ],
      "changedBy": {
        "id": "uuid",
        "email": "admin@company.com",
        "firstName": "Admin",
        "lastName": "User"
      },
      "createdAt": "2026-05-21T10:30:00Z"
    }
  ],
  "pagination": { "page": 1, "pageSize": 20, "totalItems": 5, "totalPages": 1 }
}
```

---

### 3.6 Dashboard / Metrics

All dashboard routes return **aggregated data** computed from active employees only.

#### 3.6a Headcount

| Method | Endpoint | Description | Response Shape |
|--------|----------|-------------|----------------|
| `GET` | `/dashboard/headcount/summary` | Total active + by gender | `{ total, byGender: { MALE, FEMALE, OTHER, PREFER_NOT_TO_SAY } }` |
| `GET` | `/dashboard/headcount/by-department` | Headcount by department | `[{ department, count }]` |
| `GET` | `/dashboard/headcount/by-country` | Headcount by country | `[{ country, count }]` |
| `GET` | `/dashboard/headcount/by-department-country` | Headcount by department × country | `[{ department, country, count }]` |
| `GET` | `/dashboard/headcount/by-role-country` | Headcount by job title × country | `[{ jobTitle, country, count }]` |
| `GET` | `/dashboard/headcount/by-employment-type` | Headcount by employment type | `[{ employmentType, count }]` |

#### 3.6b Salary Statistics

| Method | Endpoint | Description | Currency | Response Shape |
|--------|----------|-------------|----------|----------------|
| `GET` | `/dashboard/salary/overall` | Overall min/max/avg | USD | `{ min, max, avg }` |
| `GET` | `/dashboard/salary/by-country` | By country | Local | `[{ country, currency, min, max, avg }]` |
| `GET` | `/dashboard/salary/by-department` | By department | USD | `[{ department, min, max, avg }]` |
| `GET` | `/dashboard/salary/by-department-country` | By department × country | Local | `[{ department, country, currency, min, max, avg }]` |
| `GET` | `/dashboard/salary/by-job-title` | By job title | USD | `[{ jobTitle, min, max, avg }]` |
| `GET` | `/dashboard/salary/by-job-title-country` | By job title × country | Local | `[{ jobTitle, country, currency, min, max, avg }]` |

#### 3.6c Gender Pay Analysis

| Method | Endpoint | Description | Currency | Response Shape |
|--------|----------|-------------|----------|----------------|
| `GET` | `/dashboard/gender-pay/overall` | Avg salary by gender | USD | `[{ gender, avgSalary }]` |
| `GET` | `/dashboard/gender-pay/by-department` | By department | USD | `[{ department, genders: [{ gender, avgSalary }] }]` |
| `GET` | `/dashboard/gender-pay/by-department-country` | By dept × country | Local | `[{ department, country, currency, genders: [{ gender, avgSalary }] }]` |

---

### 3.7 Export

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|:---:|
| `GET` | `/employees/export/csv` | Export filtered employee list as CSV | ✅ |

Accepts the **same query params** as `GET /employees` (filters, sorting, status) but returns a CSV file download instead of JSON.

**Response**: `Content-Type: text/csv` with `Content-Disposition: attachment; filename="employees_export_2026-05-22.csv"`

---

## 4. Architecture Diagrams

### 4.1 High-Level System Architecture

```mermaid
graph TB
    subgraph Client["Frontend - React + Vite"]
        UI["React UI"]
        AuthCtx["Auth Context<br/>(JWT Storage)"]
        API_Client["Axios / Fetch Client"]
    end

    subgraph Server["Backend - Node.js + Express + JS"]
        MW["Middleware Layer"]
        CORS["CORS"]
        Logger["Winston Logger"]
        Auth_MW["Auth Middleware<br/>(JWT Verify)"]
        Validate["Custom Validators"]

        subgraph MVC["MVC Architecture"]
            subgraph Controllers["Controllers (C)"]
                Auth_C["authController"]
                Emp_C["employeeController"]
                Dept_C["departmentController"]
                JT_C["jobTitleController"]
                Audit_C["auditController"]
                Dash_C["dashboardController"]
                Export_C["exportController"]
            end

            subgraph Services["Services (Business Logic)"]
                Auth_S["authService"]
                Emp_S["employeeService"]
                Audit_S["auditService"]
                Dash_S["dashboardService"]
                Export_S["exportService"]
            end

            subgraph Models["Models (M)"]
                User_M["User"]
                Dept_M["Department"]
                JT_M["JobTitle"]
                Emp_M["Employee"]
                Audit_M["AuditLog"]
            end
        end

        subgraph Data["Data Access"]
            Seq["Sequelize ORM"]
        end
    end

    subgraph DB["PostgreSQL"]
        Users_T["users"]
        Dept_T["departments"]
        JT_T["job_titles"]
        Emp_T["employees"]
        AuditT["audit_logs"]
    end

    UI --> API_Client
    API_Client -->|"HTTP + JWT"| MW
    MW --> CORS --> Logger --> Auth_MW --> Validate
    Validate --> Controllers
    Controllers --> Services
    Services --> Models
    Models --> Seq
    Seq --> DB
```

### 4.2 MVC Request Flow (Update Employee Example)

```mermaid
sequenceDiagram
    participant FE as React Frontend
    participant MW as Middleware (Auth + Validate)
    participant C as employeeController
    participant S as employeeService
    participant A as auditService
    participant M as Employee Model
    participant DB as PostgreSQL

    FE->>MW: PUT /api/v1/employees/:id<br/>Authorization: Bearer jwt<br/>Body: { firstName, salaryLocal, changeReason }
    MW->>MW: Winston logs request
    MW->>MW: Verify JWT → extract userId
    MW->>MW: Custom validator checks body
    MW->>C: req.user + validated body
    C->>S: updateEmployee(id, data, userId)
    S->>M: Employee.findByPk(id)
    M->>DB: SELECT * FROM employees WHERE id = :id
    DB-->>M: Current record
    M-->>S: Employee instance
    S->>S: Diff old vs new fields
    S->>DB: BEGIN TRANSACTION
    S->>M: employee.update({ ...changes })
    M->>DB: UPDATE employees SET ... WHERE id = :id
    S->>A: createAuditLog(employeeId, UPDATED, changes, reason, userId)
    A->>DB: INSERT INTO audit_logs (...)
    S->>DB: COMMIT
    S-->>C: Updated employee
    C->>C: Winston logs response
    C-->>FE: 200 OK { success: true, data: employee }
```

### 4.3 Backend Folder Structure (MVC + SOLID + DRY)

```
salary-management-be/
├── src/
│   ├── index.js                     # App entry point — starts server
│   ├── app.js                       # Express app setup, middleware registration
│   │
│   ├── config/
│   │   ├── env.js                   # Environment variables (dotenv)
│   │   ├── database.js              # Sequelize instance + connection config
│   │   └── logger.js                # Winston logger configuration
│   │
│   ├── models/                      # (M) Sequelize model definitions
│   │   ├── index.js                 # Model aggregator + associations
│   │   ├── user.model.js
│   │   ├── department.model.js
│   │   ├── jobTitle.model.js
│   │   ├── employee.model.js
│   │   └── auditLog.model.js
│   │
│   ├── controllers/                 # (C) Request handlers — thin, delegates to services
│   │   ├── auth.controller.js
│   │   ├── employee.controller.js
│   │   ├── department.controller.js
│   │   ├── jobTitle.controller.js
│   │   ├── audit.controller.js
│   │   ├── dashboard.controller.js
│   │   └── export.controller.js
│   │
│   ├── services/                    # Business logic — reusable, testable
│   │   ├── auth.service.js
│   │   ├── employee.service.js
│   │   ├── audit.service.js
│   │   ├── dashboard.service.js
│   │   └── export.service.js
│   │
│   ├── routes/                      # Route definitions — maps URLs to controllers
│   │   ├── index.js                 # Route aggregator (/api/v1/...)
│   │   ├── auth.routes.js
│   │   ├── employee.routes.js
│   │   ├── department.routes.js
│   │   ├── jobTitle.routes.js
│   │   ├── audit.routes.js
│   │   ├── dashboard.routes.js
│   │   └── export.routes.js
│   │
│   ├── middleware/                   # Cross-cutting concerns
│   │   ├── auth.middleware.js        # JWT verification
│   │   ├── validate.middleware.js    # Runs custom validators on req
│   │   ├── errorHandler.middleware.js # Global error handler
│   │   └── requestLogger.middleware.js # Winston request logging
│   │
│   ├── validators/                  # Custom validation functions (no external library)
│   │   ├── auth.validator.js        # Login payload rules
│   │   ├── employee.validator.js    # Create/update/delete payload rules
│   │   └── common.validator.js      # Shared: isUUID, isEnum, isISO3166Country, etc.
│   │
│   ├── errors/                      # Custom error classes
│   │   ├── AppError.js              # Base error class
│   │   ├── ValidationError.js
│   │   ├── AuthenticationError.js
│   │   ├── NotFoundError.js
│   │   └── ConflictError.js
│   │
│   └── utils/                       # Pure utility functions — no business logic
│       ├── jwt.js                   # Token sign/verify helpers
│       ├── password.js              # bcrypt hash/compare
│       ├── pagination.js            # Pagination helper
│       ├── diffCalculator.js        # Field-level diff for audit trail
│       ├── csvBuilder.js            # CSV generation utility
│       ├── employeeCodeGenerator.js # Auto-generate EMP-XXXX codes
│       └── apiResponse.js           # Standardized success/error response builders
│
├── tests/                           # TDD — tests written before implementation
│   ├── unit/
│   │   ├── services/
│   │   │   ├── auth.service.test.js
│   │   │   ├── employee.service.test.js
│   │   │   ├── audit.service.test.js
│   │   │   ├── dashboard.service.test.js
│   │   │   └── export.service.test.js
│   │   ├── utils/
│   │   │   ├── diffCalculator.test.js
│   │   │   ├── pagination.test.js
│   │   │   ├── employeeCodeGenerator.test.js
│   │   │   └── csvBuilder.test.js
│   │   ├── validators/
│   │   │   ├── employee.validator.test.js
│   │   │   └── common.validator.test.js
│   │   └── middleware/
│   │       ├── auth.middleware.test.js
│   │       └── errorHandler.middleware.test.js
│   ├── integration/
│   │   ├── auth.test.js
│   │   ├── employee.test.js
│   │   ├── department.test.js
│   │   ├── jobTitle.test.js
│   │   ├── audit.test.js
│   │   ├── dashboard.test.js
│   │   └── export.test.js
│   ├── mocks/
│   │   └── sequelizeMock.js         # sequelize-mock setup + mock model factories
│   └── setup.js                     # Jest global setup
│
├── database/
│   ├── migrations/                  # Sequelize CLI migrations
│   └── seeders/                     # Seed departments, job titles + admin user
│
├── .env.example
├── .sequelizerc                     # Sequelize CLI config paths
├── jest.config.js
├── package.json
└── README.md
```

#### SOLID + DRY Principles Applied

| Principle | How It's Applied |
|-----------|-----------------|
| **S** — Single Responsibility | Routes only define URL mappings. Controllers only handle HTTP req/res. Services own business logic. Models own data shape. Validators only check input shape. |
| **O** — Open/Closed | New dashboard metrics → new service method + route. No need to modify existing code. Middleware is composable. New error types → extend `AppError`. |
| **L** — Liskov Substitution | All services follow consistent method signatures. Any controller can swap service implementations for testing. |
| **I** — Interface Segregation | Validators are per-domain (auth, employee, common). No monolithic validation file. Controllers don't see ORM internals. |
| **D** — Dependency Inversion | Controllers depend on service interfaces, not on Sequelize directly. Services receive models via injection (testable with `sequelize-mock`). |
| **DRY** | `apiResponse.js` — one place for response formatting. `pagination.js` — reused across all list endpoints. `diffCalculator.js` — single diff function for all audit trail entries. `common.validator.js` — shared helpers. `AppError` base class — all custom errors inherit from it. |

---

## 5. Key Design Decisions

### 5.1 Audit Trail: JSONB `changes` column

**Decision**: Store field-level diffs as a JSONB array rather than separate rows per field.

**Rationale**:
- A single audit event (e.g., updating salary + job title) stays as **one row** with all diffs, keeping reads simple.
- JSONB is queryable in PostgreSQL if needed later.
- Avoids a separate `audit_log_details` join table which adds complexity for a v1.

**Trade-off**: Slightly harder to query "all changes to the salary_local field across all employees" — acceptable for v1 since the UI only shows history per employee.

### 5.2 Soft Delete Strategy

**Decision**: `is_active = false` + `deactivated_on` (DATE) + `deactivation_reason` enum.

- `is_active` is the primary filter for active/inactive queries (indexed).
- `deactivated_on` stores the **business date** of deactivation (e.g., last working day), while the exact system timestamp is captured in the audit log's `created_at`.
- `deactivation_reason` captures the **structured** reason (`RESIGNED`, `TERMINATED`, `END_OF_CONTRACT`), while `change_reason` in the audit log captures the **free-text** context.
- The employee record stays fully intact — all data preserved.
- `UNIQUE` constraints on `email` and `employee_code` mean a deleted employee's email/code can't be reused. This is intentional for data integrity.

### 5.3 Job Titles as Lookup Table

**Decision**: `job_titles` table with FK from `employees`, same pattern as `departments`.

**Rationale**: Free-text job titles fragment dashboards — "Senior Engineer", "Sr. Engineer", and "Senior Software Engineer" would all appear as separate groups. A lookup table enforces consistency and makes dashboard aggregations accurate.

### 5.4 Users ↔ Employees Link

**Decision**: `user_id` FK (nullable, unique) on `employees` table.

- Nullable because most employees won't have user accounts in v1.
- Unique because one user account maps to at most one employee (one-to-one).
- The `users` table includes `first_name` and `last_name` so that audit trail `changedBy` can display the user's name directly without extra join through the employee record.
- The `user_id` link on employees enables future self-service features without restructuring.

### 5.5 Dashboard Queries — Direct Aggregation vs. Materialized Views

**Decision**: Direct `GROUP BY` aggregation queries for v1.

**Rationale**: With expected data volumes for a single-org HR tool (hundreds to low thousands of employees), direct aggregation is fast enough. Materialized views or caching can be added if performance becomes a concern.

### 5.6 CSV Export — Server-Side Streaming

**Decision**: The CSV export endpoint re-uses the same filtering/sorting logic as the list endpoint but streams a CSV response instead of paginated JSON.

- Uses `Content-Disposition: attachment` header.
- No pagination — exports all matching records.
- Streams rows to avoid holding the entire dataset in memory.

### 5.7 Route Ordering: `/export/csv` before `/:id`

Express matches routes in registration order. `/employees/export/csv` must be registered before `/employees/:id`, otherwise `"export"` would be captured as an `:id` param.

### 5.8 Error Handling Strategy

All errors flow through a centralized `errorHandler.middleware.js`. Custom error classes extend a base `AppError` to keep error handling DRY and structured.

**Error class hierarchy**:
```
AppError (base)
├── ValidationError     → 400
├── AuthenticationError → 401
├── NotFoundError       → 404
└── ConflictError       → 409
```

**How each error type is handled**:

| Error Type | HTTP Code | When Thrown | Example |
|------------|-----------|-------------|---------|
| `ValidationError` | `400` | Custom validator fails, missing required field, invalid enum value, invalid ISO country | `{ code: "VALIDATION_ERROR", message: "Invalid gender value", details: [...] }` |
| `AuthenticationError` | `401` | Missing/expired/invalid JWT, wrong password on login | `{ code: "AUTHENTICATION_ERROR", message: "Token expired" }` |
| `NotFoundError` | `404` | Employee/department/job title ID not found | `{ code: "NOT_FOUND", message: "Employee not found", details: { id: "uuid" } }` |
| `ConflictError` | `409` | Duplicate email, duplicate employee code | `{ code: "CONFLICT", message: "Email already exists", details: { field: "email" } }` |
| `Sequelize errors` | `500` | DB connection failure, constraint violations not caught above | Logged via Winston, generic message to client |
| `Unknown errors` | `500` | Unhandled exceptions | Logged with full stack trace via Winston, generic message to client |

**Error response format**:
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Human-readable summary",
    "details": [ ... ]
  }
}
```

### 5.9 Winston Logging Configuration

**Log format**: Structured JSON with `level`, `timestamp`, and `message` fields.

```json
{
  "level": "info",
  "timestamp": "2026-05-22T12:00:00.000Z",
  "message": "Employee created",
  "meta": {
    "employeeId": "uuid",
    "employeeCode": "EMP-0042",
    "userId": "uuid"
  }
}
```

**Log levels and usage**:

| Level | When Used |
|-------|-----------|
| `error` | Unhandled errors, DB connection failures, JWT verification failures |
| `warn` | Validation failures, unauthorized access attempts, deprecated usage |
| `info` | Request/response logging, successful CRUD operations, audit events |
| `debug` | SQL queries (dev only), diff calculation details, token payload |

### 5.10 Country Validation with `i18n-iso-countries`

**Decision**: Use the `i18n-iso-countries` npm package to maintain and validate country names on both frontend and backend.

- Backend: `common.validator.js` exposes an `isISO3166Country(name)` function.
- Frontend: Same package provides the dropdown list.
- Stored as plain `VARCHAR` in the database.
- Dashboard aggregations are now guaranteed consistent (no "India" vs "india" fragmentation).

---

## 6. Resolved Decisions

| # | Question | Decision |
|---|----------|----------|
| Q1 | **Token Expiry** | **24-hour expiry**, no refresh token. Simple for a v1 internal HR tool. |
| Q2 | **Password Reset** | **Skipped for v1**. Accounts are seeded via CLI/admin script. |
| Q3 | **Country Field** | **ISO 3166 via `i18n-iso-countries` package**. Enforced on both frontend and backend. Stored as plain text. |
| Q4 | **Employee Code** | **Auto-generated by backend**. Format: `EMP-0001`, `EMP-0002`, etc. HR manager does not enter it. |
