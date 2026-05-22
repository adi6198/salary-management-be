# Salary Management Backend — Implementation Plan

> **Version**: 1.0 (Approved)  
> **Date**: 2026-05-22  
> **Status**: Approved  
> **Target Directory**: `f:\workspace\salary-management-be`

---

## 1. Goal Description

Implement a clean, robust, and audit-friendly REST API for the Salary vsalary-management-be/docs/backend/architecture-and-design.md). The application follows an MVC architecture with SOLID and DRY principles using Node.js, Express, Sequelize, and PostgreSQL.

### Key Objectives:
- **TDD (Test-Driven Development)**: Write failing tests before implementing feature logic.
- **Robust Schema**: Define `users` (HR Managers), `employees`, `departments`, `job_titles`, and `audit_logs` tables.
- **Audit Trails**: Capture exact field-level diffs on every create, update, and soft-delete operation.
- **Dashboard API**: Expose 15 analytical endpoints for Headcount, Salary stats, and Gender Pay Analysis.
- **CSV Export**: Clean server-side CSV streaming.

---

## 2. Technical Approach Overview

- **Language**: JavaScript (ES6+), running on Node.js.
- **Database / ORM**: PostgreSQL paired with Sequelize for schema definitions, migrations, and seeds.
- **Authentication**: JWT token-based authentication (24h expiry, no refresh tokens).
- **Validation**: Custom validation functions to keep the bundle size small and logic lightweight.
- **Logging**: Winston JSON log format for easy monitoring and log rotation.
- **Testing**: Jest testing framework. Mocks database queries in unit tests using `sequelize-mock`, and uses a local test database for integration testing.

---

## 3. Test-Driven Development (TDD) Workflow

Every feature implementation must follow this cycle:

```mermaid
graph TD
    RED["1. Write a failing test (RED)"] --> GREEN["2. Write minimal code to pass (GREEN)"]
    GREEN --> REFACTOR["3. Refactor and clean up (REFACTOR)"]
    REFACTOR --> RED
```

1. **RED**: Identify the requirements, write a unit/integration test verifying the expected behavior, and run it to watch it fail.
2. **GREEN**: Write the minimal controller, service, or model code required to make the test pass.
3. **REFACTOR**: Clean up code structures, eliminate duplicate logic, ensure SOLID and DRY patterns, and verify that the tests remain green.

---

## 4. Proposed Implementation Phases

### Phase 1: Boilerplate, Configuration, and Authentication
- Initialize standard project structure.
- Setup Winston logger, dotenv config, and Express app entrypoint.
- Write Sequelize configuration, model aggregator, and database connection.
- Write migrations and seeds for lookup tables (`departments`, `job_titles`) and an admin user.
- **TDD Tasks**:
  - Test custom validators (`common.validator`, `auth.validator`).
  - Test JWT token utilities and `password.js` hashing helpers.
  - Test `auth.service` (login, payload generation).
  - Test `auth.middleware` for route gating.
- Implement matching code until tests pass.
- Verify end-to-end user login and profile endpoints.

### Phase 2: Employee CRUD & Custom Code Generator
- Design custom employee code generator (`EMP-XXXX`).
- Create custom validation logic for employee bodies (checks names, formats, and ISO country names).
- Write `employees` migrations with appropriate indexing (composite indexes on department/job title + country).
- **TDD Tasks**:
  - Test employee code generator sequential logic.
  - Test `employee.validator` for invalid payload inputs.
  - Test `employeeService.create()`, `findAll()`, `findById()`, and `update()`.
- Implement matching controller and service logic.
- Verify basic pagination, searching, sorting, and filters work correctly.

### Phase 3: Audit Trail & Soft-Delete System
- Implement `diffCalculator` utility comparing old and new states.
- Set up `audit_logs` migration and model.
- Configure soft-delete behavior: deactivation reasons and deactivated date flags.
- **TDD Tasks**:
  - Test `diffCalculator` outputs exact JSON structures for create/update/delete states.
  - Test `employeeService` soft-deletion triggers audit log inserts.
  - Test update validation rejects requests when `changeReason` is missing.
- Write controllers, routes, and error handling middleware for audit endpoints.

### Phase 4: Analytical Dashboards & CSV Export
- Define raw SQL or Sequelize aggregate queries for all 15 headcount, salary, and pay analysis metrics.
- Set up the CSV streaming builder utility.
- **TDD Tasks**:
  - Test dashboard services return correct aggregated counts/averages given a mock data dataset.
  - Test CSV builder parses arrays into correctly formatted CSV lines.
- Implement `dashboard.controller` and `export.controller` routes.

---

## 5. Verification Plan

### Automated Testing

#### Unit Tests (Jest + `sequelize-mock`)
Unit tests mock all active database operations, testing business logic in isolation.
- **Command**: `npm run test:unit`

#### Integration Tests (Jest + Test PostgreSQL DB)
E2E testing of the full request-response lifecycle using `supertest`.
- Runs migrations on a test database instance.
- Performs sequential API calls (e.g., login -> save token -> use token to create employee -> query employee list -> update employee -> verify audit log entries -> logout).
- **Command**: `npm run test:int`

#### Coverage Analysis
Enforce a high percentage of test coverage (aiming for 90%+ line coverage).
- **Command**: `npm run test:coverage`

### Manual Verification
1. **Database Seeding**: Populate initial database with departments, job titles, and a mock list of 50+ employees spanning multiple countries.
2. **API Clients (Postman/Insomnia)**: Walk through login, token attachment, paginated filtering, soft-delete, and audit log retrievals.
3. **CSV Export Check**: Run the export route with various filters and open the resulting file in Excel/Google Sheets to confirm alignment and streaming efficiency.
4. **Console Log Audits**: Inspect Winston JSON output under various scenarios (bad validation, expired tokens, server errors) to verify structure.
