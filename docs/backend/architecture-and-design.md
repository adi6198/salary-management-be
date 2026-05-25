# Salary Management Backend — Architecture & System Design

> **Version**: 1.4 (Updated post-implementation)  
> **Date**: 2026-05-25  
> **Status**: Final (Reflecting actual code implementation)  
> **Source**: [PRODUCT_REQUIREMENTS.md](file:///f:/workspace/salary-management-be/PRODUCT_REQUIREMENTS.md) / [v3-final-product-requirements.md](file:///f:/workspace/salary-management-be/docs/requirements/v3-final-product-requirements.md)

---

## 1. Tech Stack Summary

| Layer | Choice | Notes |
|-------|--------|-------|
| **Backend** | Node.js + Express + **JavaScript** | REST API, no TypeScript |
| **Database** | PostgreSQL | Relational, strong for aggregation queries |
| **ORM** | **Sequelize** | Migrations, seeding, model definitions. Pairs with `sequelize-mock` for TDD |
| **Auth** | JWT (Bearer token in `Authorization` header) | `bcryptjs` for password hashing, `jsonwebtoken` for tokens. **24-hour expiry, no refresh token** |
| **Validation** | **Custom validators** | Lightweight validation functions — no external library |
| **Logging** | **Winston** | Structured JSON logging with levels (error, warn, info, debug) |
| **Country Data** | **`i18n-iso-countries`** | ISO 3166 2-character country codes — enforced on both frontend and backend |
| **Testing** | **Jest** + **sequelize-mock** + **supertest** | TDD approach — unit & integration test coverage |
| **Repo Strategy** | Separate repos | Backend = `salary-management-be`, Frontend = `salary-management-fe` |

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
> An HR manager (user) managing employee records is **not** themselves an employee record. Merging them would conflate authentication concerns with HR data, violating the **Single Responsibility Principle**.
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

![Entity-Relationship Diagram](images/database_erd.png)

<details>
<summary>Show Mermaid Source</summary>

```mermaid
erDiagram
    users {
        uuid id PK
        varchar email UK
        varchar password_hash
        varchar full_name
        enum role "HR_MANAGER"
        boolean is_active "default true"
        timestamp created_at
        timestamp updated_at
    }

    departments {
        uuid id PK
        varchar name UK
        boolean is_active "default true"
        timestamp created_at
        timestamp updated_at
    }

    job_titles {
        uuid id PK
        varchar name UK
        boolean is_active "default true"
        timestamp created_at
        timestamp updated_at
    }

    employees {
        uuid id PK
        varchar employee_code UK "auto-generated EMP-0001"
        uuid user_id FK "nullable, unique -> users.id"
        varchar full_name
        varchar email UK
        varchar phone
        enum gender "MALE|FEMALE|OTHER|PREFER_NOT_TO_SAY"
        date date_of_birth "NOT NULL"
        date hire_date
        uuid department_id FK
        uuid job_title_id FK
        varchar country "ISO 3166 2-char code validated"
        varchar city
        varchar state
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

    audit_logs {
        uuid id PK
        uuid employee_id FK
        enum action "CREATED|UPDATED|DELETED"
        varchar change_reason "nullable for CREATED"
        jsonb changes "array of field-level diffs"
        uuid changed_by FK "-> users.id"
        timestamp created_at
    }

    users ||--o| employees : "user_id"
    users ||--o{ audit_logs : "changed_by"
    departments ||--o{ employees : "department_id"
    job_titles ||--o{ employees : "job_title_id"
    employees ||--o{ audit_logs : "employee_id"
```
</details>

---

### 2.1 `users` Table

Stores login accounts for authentication and audit identity. Includes `full_name` so audit trail entries can display the user's name directly without extra joins.

| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| `id` | `UUID` | PK, default `gen_random_uuid()` | |
| `email` | `VARCHAR(255)` | UNIQUE, NOT NULL | Login identifier |
| `password_hash` | `VARCHAR(255)` | NOT NULL | bcrypt hash |
| `full_name` | `VARCHAR(200)` | NOT NULL | Displayed in audit trail `changedBy` |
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
| `full_name` | `VARCHAR(200)` | NOT NULL | Combined name field |
| `email` | `VARCHAR(255)` | UNIQUE, NOT NULL | |
| `phone` | `VARCHAR(20)` | NOT NULL | |
| `gender` | `ENUM` | NOT NULL | `MALE`, `FEMALE`, `OTHER`, `PREFER_NOT_TO_SAY` |
| `date_of_birth` | `DATE` | NOT NULL | Mandatory |
| `hire_date` | `DATE` | NOT NULL | |
| `department_id` | `UUID` | FK → `departments.id`, NOT NULL | Selected from active lookup |
| `job_title_id` | `UUID` | FK → `job_titles.id`, NOT NULL | Selected from active lookup |
| `country` | `VARCHAR(100)` | NOT NULL | Validated 2-character ISO country code (e.g. IN, US, GB) |
| `city` | `VARCHAR(100)` | NOT NULL | Mandatory |
| `state` | `VARCHAR(100)` | NOT NULL | Mandatory |
| `salary_local` | `DECIMAL(15,2)` | NOT NULL | Local currency amount |
| `currency` | `VARCHAR(3)` | NOT NULL | ISO 4217 code (INR, GBP, EUR, USD) |
| `salary_usd` | `DECIMAL(15,2)` | NOT NULL | USD equivalent |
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
- `UNIQUE(user_id)` — one-to-one relationship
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
  { "field": "full_name", "oldValue": null, "newValue": "Jane Doe" },
  { "field": "salary_local", "oldValue": null, "newValue": 8500000.00 }
]

// For UPDATED — only changed fields
[
  { "field": "salary_local", "oldValue": 8000000.00, "newValue": 8500000.00 },
  { "field": "salary_usd", "oldValue": 96000.00, "newValue": 102000.00 }
]

// For DELETED — deactivation captured
[
  { "field": "is_active", "oldValue": true, "newValue": false },
  { "field": "deactivation_reason", "oldValue": null, "newValue": "RESIGNED" },
  { "field": "deactivated_on", "oldValue": null, "newValue": "2026-05-15" }
]
```

**Indexes**:
- `INDEX(employee_id)`
- `INDEX(changed_by)`
- `INDEX(created_at DESC)`

---

## 3. API Routes

> **Base URL**: `/api/v1`  
> **Auth**: All routes (except login) require `Authorization: Bearer <jwt>` header.  
> **Standard error response**: `{ "success": false, "error": { "code": "VALIDATION_ERROR", "message": "...", "details": [...] } }`  
> **Standard success response**: `{ "success": true, "data": ... }`

### 3.1 Authentication

| Method | Endpoint | Description | Auth Required | Request Body | Response |
|--------|----------|-------------|:---:|--------------|----------|
| `POST` | `/auth/login` | Login with email & password | ❌ | `{ "email": "...", "password": "..." }` | `{ "token": "...", "user": { "id": "...", "email": "...", "fullName": "...", "role": "..." } }` |
| `GET` | `/auth/me` | Get current user profile | ✅ | — | `{ "id": "...", "email": "...", "fullName": "...", "role": "..." }` |

---

### 3.2 Employees (CRUD)

All requests and responses map values natively using snake_case properties. Note that the frontend client converts these properties to camelCase transparently.

| Method | Endpoint | Description | Auth | Request Body / Query Params |
|--------|----------|-------------|:---:|-----------------------------|
| `POST` | `/employees` | Create a new employee | ✅ | See [Create Body](#create-employee-body) |
| `GET` | `/employees` | List employees (paginated, filtered, sorted) | ✅ | See [Query Params](#list-employees-query-params) |
| `GET` | `/employees/:id` | Get a single employee by ID | ✅ | — |
| `PUT` | `/employees/:id` | Update / Reactivate an employee | ✅ | See [Update Body](#update-employee-body) |
| `DELETE` | `/employees/:id` | Soft-delete / Deactivate an employee | ✅ | See [Delete Body](#delete-employee-body) |

#### Create Employee Body

```json
{
  "full_name": "Jane Doe",
  "email": "jane.doe@company.com",
  "phone": "+91-9876543210",
  "gender": "FEMALE",
  "date_of_birth": "1992-03-15",
  "hire_date": "2024-01-10",
  "department_id": "8a9f0e2b-7c3d-4e5f-8a9b-0c1d2e3f4a5b",
  "job_title_id": "9b0f1e3c-8d4e-5f6a-9b0c-1d2e3f4a5b6c",
  "country": "IN",
  "city": "Bangalore",
  "state": "Karnataka",
  "salary_local": 8500000.00,
  "currency": "INR",
  "salary_usd": 102000.00,
  "employment_type": "FULL_TIME"
}
```

#### Update Employee Body

To update details (Note: `email` and `employee_code` are read-only and ignored in updates):
```json
{
  "full_name": "Jane Smith",
  "salary_local": 9000000.00,
  "salary_usd": 108000.00,
  "change_reason": "Annual salary revision"
}
```

To reactivate an employee:
```json
{
  "is_active": true,
  "change_reason": "Employee returning from sabbatical"
}
```

> [!IMPORTANT]
> `change_reason` is **required** for every update and delete request.

#### Delete Employee Body

```json
{
  "change_reason": "Employee resigned from the organization",
  "deactivation_reason": "RESIGNED",
  "deactivated_on": "2026-05-15"
}
```

#### List Employees Query Params

```
GET /api/v1/employees?
  is_active=true|false|all            # default: true
  &search=jane                        # searches full_name, email, employee_code
  &department_id=uuid                 # filter by department ID
  &job_title_id=uuid                  # filter by job title ID
  &country=IN                         # filter by country code (2-character ISO)
  &gender=FEMALE                      # filter by gender
  &employment_type=FULL_TIME          # filter by employment type
  &sort=name|hire_date|department|salary # default: created_at
  &order=asc|desc                     # default: asc
  &page=1                            # default: 1
  &limit=10                          # default: 10
```

---

### 3.3 Departments

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|:---:|
| `GET` | `/departments` | List active departments | ✅ |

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

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|:---:|
| `GET` | `/job-titles` | List active job titles | ✅ |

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
| `GET` | `/employees/:employeeId/audit-logs` | Get change history for an employee | ✅ |

**Query Params**:
```
?page=1&limit=10
```

**Response**:
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "action": "UPDATED",
      "change_reason": "Annual salary revision",
      "changes": [
        { "field": "salary_local", "oldValue": 8500000.00, "newValue": 9000000.00 },
        { "field": "salary_usd", "oldValue": 102000.00, "newValue": 108000.00 }
      ],
      "changedBy": {
        "id": "uuid",
        "email": "admin@company.com",
        "fullName": "Admin User"
      },
      "created_at": "2026-05-21T10:30:00Z"
    }
  ],
  "pagination": { "page": 1, "limit": 10, "total": 1, "totalPages": 1 }
}
```

---

### 3.6 Dashboard / Metrics

Dashboard endpoints return aggregated, country-specific or cross-tab dataset representations of salary metrics computed on active employees only.

#### 1. Salary Summary by Country
- **Endpoint**: `GET /api/v1/dashboard/salary/summary`
- **Description**: Returns min, max, average salary, and headcount grouped by country. Salaries are represented in USD.
- **Response**:
  ```json
  {
    "success": true,
    "data": [
      {
        "country": "US",
        "headcount": "5",
        "min_salary": "60000.00",
        "max_salary": "120000.00",
        "average_salary": "85000.00"
      }
    ]
  }
  ```

#### 2. Average Salary by Department
- **Endpoint**: `GET /api/v1/dashboard/salary/average-by-department`
- **Description**: Returns average salary (USD) and headcount grouped by department.
- **Response**:
  ```json
  {
    "success": true,
    "data": [
      {
        "name": "Engineering",
        "average_salary": "78000.00",
        "headcount": "15"
      }
    ]
  }
  ```

#### 3. Average Salary by Department & Country (Cross-tab)
- **Endpoint**: `GET /api/v1/dashboard/salary/average-by-department-country`
- **Description**: Cross-tab list of average salary (USD) and headcount per department, grouped by country.
- **Response**:
  ```json
  {
    "success": true,
    "data": [
      {
        "country": "US",
        "Engineering": { "average_salary": "95000.00", "headcount": "8" },
        "HR": { "average_salary": "65000.00", "headcount": "2" }
      }
    ]
  }
  ```

#### 4. Average Salary by Job Title
- **Endpoint**: `GET /api/v1/dashboard/salary/average-by-job-title`
- **Description**: Returns average salary (USD) and headcount grouped by job title.
- **Response**:
  ```json
  {
    "success": true,
    "data": [
      {
        "name": "Software Engineer",
        "average_salary": "72000.00",
        "headcount": "10"
      }
    ]
  }
  ```

#### 5. Average Salary by Job Title & Country (Cross-tab)
- **Endpoint**: `GET /api/v1/dashboard/salary/average-by-job-title-country`
- **Description**: Cross-tab list of average salary (USD) and headcount per job title, grouped by country.
- **Response**:
  ```json
  {
    "success": true,
    "data": [
      {
        "country": "US",
        "Software Engineer": { "average_salary": "90000.00", "headcount": "6" },
        "Analyst": { "average_salary": "0.00", "headcount": 0 }
      }
    ]
  }
  ```

---

## 4. Architecture Diagrams

### 4.1 High-Level System Architecture

![High-Level System Architecture](images/system_architecture.png)

<details>
<summary>Show Mermaid Source</summary>

```mermaid
graph TB
    subgraph Client["Frontend - React + Vite"]
        UI["React UI"]
        AuthCtx["Auth Context (JWT Storage)"]
        API_Client["Axios Client (client.js)"]
    end

    subgraph Server["Backend - Node.js + Express + JS"]
        MW["Middleware Layer"]
        CORS["CORS"]
        Logger["Winston Logger"]
        Auth_MW["Auth Middleware (JWT Verify)"]
        Validate["Custom Validators"]

        subgraph MVC["MVC Architecture"]
            subgraph Controllers["Controllers (C)"]
                Auth_C["authController"]
                Emp_C["employeeController"]
                Dept_C["departmentController"]
                JT_C["jobTitleController"]
                Audit_C["auditController"]
                Dash_C["dashboardController"]
            end

            subgraph Services["Services (Business Logic)"]
                Auth_S["authService"]
                Emp_S["employeeService"]
                Audit_S["auditService"]
                Dash_S["dashboardService"]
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
    API_Client -->|"HTTP + JWT (camel/snake converter)"| MW
    MW --> CORS --> Logger --> Auth_MW --> Validate
    Validate --> Controllers
    Controllers --> Services
    Services --> Models
    Models --> Seq
    Seq --> DB
```
</details>

### 4.2 MVC Request Flow (Update Employee Example)

![MVC Request Flow](images/mvc_request_flow.png)

<details>
<summary>Show Mermaid Source</summary>

```mermaid
sequenceDiagram
    participant FE as React Frontend
    participant MW as Middleware (Auth + Validate)
    participant C as employeeController
    participant S as employeeService
    participant A as auditService
    participant M as Employee Model
    participant DB as PostgreSQL

    FE->>MW: PUT /api/v1/employees/:id<br/>Authorization: Bearer jwt<br/>Body: { full_name, salary_local, change_reason }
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
    S->>A: createAuditEntry(employeeId, UPDATED, changes, reason, userId)
    A->>DB: INSERT INTO audit_logs (...)
    S->>DB: COMMIT
    S-->>C: Updated employee
    C->>C: Winston logs response
    C-->>FE: 200 OK { success: true, data: employee }
```
</details>

### 4.3 Backend Folder Structure

```
salary-management-be/
├── src/
│   ├── index.js                     # App entry point
│   ├── app.js                       # Express app setup, CORS, Seeding middleware
│   │
│   ├── config/
│   │   ├── env.js                   # Environment variables
│   │   └── database.js              # Sequelize instance
│   │
│   ├── models/                      # (M) Sequelize models
│   │   ├── index.js                 # Model aggregator & associations
│   │   ├── user.model.js
│   │   ├── department.model.js
│   │   ├── jobTitle.model.js
│   │   ├── employee.model.js
│   │   └── auditLog.model.js
│   │
│   ├── controllers/                 # (C) Request handlers
│   │   ├── auth.controller.js
│   │   ├── employee.controller.js
│   │   ├── department.controller.js
│   │   ├── jobTitle.controller.js
│   │   ├── audit.controller.js
│   │   └── dashboard.controller.js
│   │
│   ├── services/                    # Business logic
│   │   ├── auth.service.js
│   │   ├── employee.service.js
│   │   ├── audit.service.js
│   │   └── dashboard.service.js
│   │
│   ├── routes/                      # Route definitions
│   │   ├── index.js                 # Route aggregator (/api/v1/...)
│   │   ├── auth.routes.js
│   │   ├── employee.routes.js
│   │   ├── department.routes.js
│   │   ├── jobTitle.routes.js
│   │   ├── audit.routes.js
│   │   └── dashboard.routes.js
│   │
│   ├── middleware/                   # Cross-cutting concerns
│   │   ├── auth.middleware.js        # JWT verification
│   │   ├── validate.middleware.js    # Payload validator runner
│   │   ├── errorHandler.middleware.js # Global error handler
│   │   └── requestLogger.middleware.js # Winston request logging
│   │
│   ├── validators/                  # Custom validations
│   │   ├── auth.validator.js
│   │   ├── employee.validator.js
│   │   └── common.validator.js
│   │
│   ├── errors/                      # Custom error classes
│   │   ├── AppError.js
│   │   ├── ValidationError.js
│   │   ├── AuthenticationError.js
│   │   ├── NotFoundError.js
│   │   └── ConflictError.js
│   │
│   └── utils/                       # Pure utility functions
│       ├── jwt.js
│       ├── password.js
│       ├── diffCalculator.js        # Field diff generator
│       ├── employeeCodeGenerator.js # Sequentially increments EMP-XXXX
│       └── apiResponse.js           # Standardized response wrappers
```

---

## 5. Key Design Decisions

### 5.1 Audit Trail: JSONB `changes` column
- Stores field-level diffs as a JSONB array, recording `field`, `oldValue`, and `newValue`.
- Excludes system metadata (`id`, `created_at`, `updated_at`, `password_hash`, `employee_code`) from audit logs.
- Captures full snapshots for `CREATED` events, specific field diffs for `UPDATED` events, and deactivation details for `DELETED` events.

### 5.2 Soft Delete & Reactivation Strategy
- **Soft Delete**: Marks the employee `is_active = false` and requires fields `deactivation_reason` and `deactivated_on` in a `DELETE /employees/:id` payload. Logs a `DELETED` action in `audit_logs`.
- **Reactivation**: Performed through `PUT /employees/:id` with `is_active = true` and a `change_reason`. Clears out `deactivated_on` and `deactivation_reason` columns in the database. Logs an `UPDATED` action in `audit_logs`.

### 5.3 Single Name Attribute
- Replaced separate `first_name` and `last_name` columns with a single `full_name` attribute on both `users` and `employees` tables. This matches typical search patterns and simplifies database query aggregations.

### 5.4 2-Character ISO Country Code Enforcement
- Employees are associated with standard 2-character country codes (e.g. `IN`, `US`, `GB`) instead of arbitrary country names. Enforced via Sequelize validator `len: [2, 2]` on `employees.country` and custom validators in `common.validator.js`.

### 5.5 Background Seeding Script Trigger
- Backend exposes a `POST /api/v1/seed-employees` route that asynchronously runs the employee seed script in the background (`node scripts/seed-employees.js`) to set up initial data without blocking or timing out connection requests.
