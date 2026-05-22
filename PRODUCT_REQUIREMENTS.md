# Salary Management App — Product Requirements (Final)

## Vision
A simple, minimal tool for HR managers to manage employee salary data, track every change with reasons, and get quick country-aware insights through dashboards.

---

## Core Features

### 1. Employee Management (CRUD)

**As an HR manager, I need to:**

| # | User Story | Details |
|---|-----------|---------|
| 1.1 | **Add an employee** | Record all employee details including salary in both local currency and USD |
| 1.2 | **View an employee** | See all details for a single employee — salary shown in local currency and USD |
| 1.3 | **List all employees** | Paginated list with filtering and sorting. Option to include/exclude inactive (soft-deleted) employees |
| 1.4 | **Update an employee** | Edit any field. Must provide a **change reason** |
| 1.5 | **Delete an employee** | Soft delete with a **change reason** (e.g. "Resigned", "Terminated"). Marked inactive, data preserved |

**Employee Fields:**

| Field | Required | Notes |
|-------|----------|-------|
| Employee Code | ✅ | Unique, org-assigned identifier (e.g. `EMP-0042`) |
| First Name | ✅ | |
| Last Name | ✅ | |
| Email | ✅ | Must be unique |
| Phone | ❌ | |
| Gender | ✅ | Male, Female, Other, Prefer not to say |
| Date of Birth | ❌ | |
| Hire Date | ✅ | |
| Department | ✅ | Selected from a backend-managed departments list |
| Job Title | ✅ | Free text |
| Country | ✅ | |
| City | ❌ | |
| Salary (Local) | ✅ | In local currency |
| Currency | ✅ | The local currency code (e.g. INR, GBP, EUR, USD) |
| Salary (USD) | ✅ | In US Dollars — entered by the HR manager |
| Employment Type | ✅ | Full-time, Part-time, Contract, Intern |

---

### 2. Audit Trail (Change Tracking)

**As an HR manager, I need to see exactly what changed, when, why, and by whom.**

| # | User Story |
|---|-----------|
| 2.1 | Every create, update, and delete is recorded automatically |
| 2.2 | For updates, the **specific fields** that changed are tracked with old → new values |
| 2.3 | Updates and deletes must include a **change reason** |
| 2.4 | I can view the full change history for any employee, most recent first |

**Each audit entry records:**
- Which employee
- What changed (field name, old value, new value)
- Type of change (Created / Updated / Deleted)
- **Reason for change** (required for updates and deletes)
- When it happened
- Who made the change (logged-in HR manager)

---

### 3. Dashboards & Metrics

**Cross-country metrics use USD. Country-specific metrics use local currency.**

#### 3a. Headcount

A single dedicated section for all headcount metrics.

| # | Metric |
|---|--------|
| 3.1 | **Total active employees** |
| 3.2 | **Headcount by Gender** (within the same section as 3.1) |
| 3.3 | Headcount **by Department** |
| 3.4 | Headcount **by Country** |
| 3.5 | Headcount **by Department and Country** |
| 3.6 | Headcount **by Job Title (Role) and Country** |
| 3.7 | Headcount **by Employment Type** |

#### 3b. Salary Statistics

Pure salary metrics — no headcount mixed in.

| # | Metric | Scope | Currency |
|---|--------|-------|----------|
| 3.8 | Min, Max, Average salary | **Overall** | USD |
| 3.9 | Min, Max, Average salary | **By Country** | Local currency |
| 3.10 | Min, Max, Average salary | **By Department** | USD |
| 3.11 | Min, Max, Average salary | **By Department, per Country** | Local currency |
| 3.12 | Min, Max, Average salary | **By Job Title** | USD |
| 3.13 | Min, Max, Average salary | **By Job Title, per Country** | Local currency |

#### 3c. Gender Pay Analysis

| # | Metric | Scope | Currency |
|---|--------|-------|----------|
| 3.14 | Average salary by gender | **Overall** | USD |
| 3.15 | Average salary by gender | **By Department** | USD |
| 3.16 | Average salary by gender | **By Department, per Country** | Local currency |

---

### 4. Authentication

| # | User Story |
|---|-----------|
| 4.1 | HR managers must **log in** to use the application |
| 4.2 | Only authenticated HR managers can access any feature |
| 4.3 | The logged-in user's identity is recorded in audit trail entries ("changed by") |
| 4.4 | Single role for now: **HR_MANAGER** |

---

### 5. Filtering, Sorting & Export

| Capability | Details |
|------------|---------|
| **Filter by** | First name, last name, email, employee code, department, job title, country, city, gender, employment type, currency |
| **Filter by status** | Active only (default), Inactive only, or All |
| **Sort by** | Name (A-Z, Z-A), Hire date (newest/oldest), Department, Salary (ascending/descending) |
| **Pagination** | Configurable page size |
| **CSV Export** | Download the current employee list (with applied filters) as a CSV file |

---

## Supporting Data

### 6. Departments

- Backend-managed lookup table (`id`, `name`, `isActive`)
- **Not exposed on the UI** — no UI for HR managers to add/edit departments
- Pre-seeded with common departments: Engineering, Marketing, Sales, HR, Finance, Operations, Legal, Support
- Employees select from this list when setting their department

---

## Out of Scope (v1)

| Feature | Reason |
|---------|--------|
| Salary review tracking | v2 |
| Bulk CSV import | v2 |
| Salary expenditure / payroll | No payroll in v1 |
| Exchange rate management | Not needed — HR enters both local and USD salary |
| Salary distribution bands | v2 |
| Top earners list | v2 |
| Recent changes feed | v2 |
| Multiple user roles | Single role (HR_MANAGER) for now |
| Department management UI | Backend-managed only |
| Employment type headcount by country | v2 |
| Create reason capture | Not needed |
| Auto-fill USD for USD-based employees | Not included |

---

## Final Feature Summary (v1)

| Area | What's Included |
|------|----------------|
| **Employee CRUD** | Add, view, list, update, soft-delete — with change reasons for updates and deletes |
| **Employee Code** | Unique org-assigned identifier (e.g. `EMP-0042`) |
| **Dual Currency** | HR enters salary in local currency + USD manually |
| **Filtering** | Filter by all fields, filter by active/inactive status |
| **Sorting** | Sort by name, hire date, department, salary |
| **CSV Export** | Download filtered employee list as CSV |
| **Audit Trail** | Field-level change tracking with reason, timestamp, and user identity |
| **Headcount** | Dedicated section: total active, by gender, by department, by country, by dept+country, by role+country, by employment type |
| **Salary Dashboards** | Min/max/avg — overall (USD), by country (local), by department (USD), by dept+country (local), by job title (USD), by job title+country (local) |
| **Gender Pay Analysis** | Avg salary by gender — overall, by department, by dept+country |
| **Auth** | HR manager login, identity tracked in audit trail |
| **Departments** | Backend-managed lookup table, pre-seeded |
