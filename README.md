# Salary Management Backend

This is the backend service for the Salary Management application. It is built with Node.js (v26), Express, Sequelize, and PostgreSQL.

## Requirements

- Node.js (v26)
- PostgreSQL
- Docker (optional)

## Setup Instructions

1. **Clone the repository:**
   ```bash
   git clone <repository-url>
   cd salary-management-be
   ```

2. **Install Dependencies:**
   ```bash
   npm install
   ```

3. **Environment Configuration:**
   Copy the example environment file and configure it with your local database credentials and settings.
   ```bash
   cp .env.example .env
   ```
   Update `.env` as needed (e.g., `DB_USER`, `DB_PASSWORD`, `DB_NAME`).

4. **Database Setup:**
   Ensure PostgreSQL is running and the database specified in `.env` (`DB_NAME`) is created.
   Then, run migrations and seed the database:
   ```bash
   npm run db:migrate
   npm run db:seed
   ```

## Running the Server

### Locally

- **Development Mode** (with auto-reload):
  ```bash
  npm run dev
  ```
- **Production Mode**:
  ```bash
  npm start
  ```

### Using Docker

1. **Build the Docker Image**:
   ```bash
   docker build -t salary-management-be .
   ```
2. **Run the Docker Container**:
   ```bash
   docker run -p 3000:3000 --env-file .env salary-management-be
   ```

## Running Tests

We use Jest for testing. Make sure your test database (`DB_NAME_TEST` from `.env`) is created before running integration tests.

- **Run all tests**:
  ```bash
  npm test
  ```
- **Run unit tests only**:
  ```bash
  npm run test:unit
  ```
- **Run integration tests only**:
  ```bash
  npm run test:int
  ```
- **Generate test coverage report**:
  ```bash
  npm run test:coverage
  ```