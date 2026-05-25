const fs = require('fs').promises;
const path = require('path');
const crypto = require('crypto');
const { Employee, Department, JobTitle, User, AuditLog, sequelize } = require('../src/models');

async function seed() {
  const firstNamesPath = path.resolve(__dirname, '../database/data/first_names.txt');
  const lastNamesPath = path.resolve(__dirname, '../database/data/last_names.txt');

  const firstNamesContent = await fs.readFile(firstNamesPath, 'utf8');
  const firstNames = firstNamesContent
    .split(/\r?\n/)
    .map(name => name.trim())
    .filter(Boolean);

  const lastNamesContent = await fs.readFile(lastNamesPath, 'utf8');
  const lastNames = lastNamesContent
    .split(/\r?\n/)
    .map(name => name.trim())
    .filter(Boolean);

  // Fetch all active departments and job titles
  const departments = await Department.findAll({ where: { is_active: true } });
  const jobTitles = await JobTitle.findAll({ where: { is_active: true } });

  if (departments.length === 0 || jobTitles.length === 0) {
    throw new Error('Ensure departments and job titles are seeded first.');
  }

  // Fetch admin user ID
  const adminUser = await User.findOne({ where: { role: 'HR_MANAGER' } });
  if (!adminUser) {
    throw new Error('Ensure at least one HR_MANAGER user is seeded to associate with audit logs.');
  }
  const changedBy = adminUser.id;
  console.log(`Using admin user ID: ${changedBy} for audit logs.`);

  // Determine starting employee code number
  const lastEmployee = await Employee.findOne({
    attributes: ['employee_code'],
    order: [
      [sequelize.fn('LENGTH', sequelize.col('employee_code')), 'DESC'],
      ['employee_code', 'DESC']
    ]
  });

  let startNum = 1;
  if (lastEmployee && lastEmployee.employee_code) {
    const match = lastEmployee.employee_code.match(/^EMP-(\d+)$/);
    if (match) {
      startNum = parseInt(match[1], 10) + 1;
    }
  }
  console.log(`Starting employee code sequence at: EMP-${startNum}`);

  const GENDERS = ['MALE', 'FEMALE', 'OTHER', 'PREFER_NOT_TO_SAY'];
  const EMPLOYMENT_TYPES = ['FULL_TIME', 'PART_TIME', 'CONTRACT', 'INTERN'];
  
  const locations = [
    { country: 'US', city: 'San Francisco', state: 'California', currency: 'USD', localMin: 60000, localMax: 180000, toUsd: 1 },
    { country: 'GB', city: 'London', state: 'Greater London', currency: 'GBP', localMin: 40000, localMax: 100000, toUsd: 1.25 },
    { country: 'DE', city: 'Berlin', state: 'Berlin', currency: 'EUR', localMin: 45000, localMax: 95000, toUsd: 1.1 },
    { country: 'IN', city: 'Mumbai', state: 'Maharashtra', currency: 'INR', localMin: 800000, localMax: 3000000, toUsd: 1 / 83 },
    { country: 'JP', city: 'Tokyo', state: 'Tokyo', currency: 'JPY', localMin: 5000000, localMax: 15000000, toUsd: 1 / 150 }
  ];

  const IGNORED_FIELDS = new Set([
    'id', 'created_at', 'updated_at', 'deleted_at', 
    'createdAt', 'updatedAt', 'employee_code', 'password_hash'
  ]);

  const employeesToInsert = [];
  const auditLogsToInsert = [];

  let idx = 0;
  for (let i = 0; i < firstNames.length; i++) {
    for (let j = 0; j < lastNames.length; j++) {
      const firstName = firstNames[i];
      const lastName = lastNames[j];
      const fullName = `${firstName} ${lastName}`;
      const codeNum = startNum + idx;
      const employeeCode = `EMP-${codeNum}`;
      const email = `${firstName.toLowerCase()}.${lastName.toLowerCase()}.${codeNum}@company.com`;
      const id = crypto.randomUUID();

      // Random details
      const gender = GENDERS[Math.floor(Math.random() * GENDERS.length)];
      const employmentType = EMPLOYMENT_TYPES[Math.floor(Math.random() * EMPLOYMENT_TYPES.length)];
      const dept = departments[Math.floor(Math.random() * departments.length)];
      const job = jobTitles[Math.floor(Math.random() * jobTitles.length)];

      const dobYear = 1970 + Math.floor(Math.random() * 35); // 1970 to 2004
      const dobMonth = String(1 + Math.floor(Math.random() * 12)).padStart(2, '0');
      const dobDay = String(1 + Math.floor(Math.random() * 28)).padStart(2, '0');
      const dateOfBirth = `${dobYear}-${dobMonth}-${dobDay}`;

      const hireYear = 2015 + Math.floor(Math.random() * 11); // 2015 to 2025
      const hireMonth = String(1 + Math.floor(Math.random() * 12)).padStart(2, '0');
      const hireDay = String(1 + Math.floor(Math.random() * 28)).padStart(2, '0');
      const hireDate = `${hireYear}-${hireMonth}-${hireDay}`;

      const loc = locations[Math.floor(Math.random() * locations.length)];
      const localSalary = loc.localMin + Math.floor(Math.random() * (loc.localMax - loc.localMin));
      const usdSalary = Math.round(localSalary * loc.toUsd * 100) / 100;

      const phone = `555-${String(idx % 10000).padStart(4, '0')}`;

      // 5% deactivation chance
      const isActive = Math.random() >= 0.05;
      let deactivationReason = null;
      let deactivatedOn = null;
      if (!isActive) {
        const deactReasons = ['RESIGNED', 'TERMINATED', 'END_OF_CONTRACT'];
        deactivationReason = deactReasons[Math.floor(Math.random() * deactReasons.length)];
        // Deactivated after hire date
        const deactYear = Math.min(2026, parseInt(hireYear) + Math.floor(Math.random() * 3));
        const deactMonth = String(1 + Math.floor(Math.random() * 12)).padStart(2, '0');
        const deactDay = String(1 + Math.floor(Math.random() * 28)).padStart(2, '0');
        deactivatedOn = `${deactYear}-${deactMonth}-${deactDay}`;
      }

      const employeeRecord = {
        id,
        employee_code: employeeCode,
        full_name: fullName,
        email,
        phone,
        gender,
        date_of_birth: dateOfBirth,
        hire_date: hireDate,
        department_id: dept.id,
        job_title_id: job.id,
        country: loc.country,
        city: loc.city,
        state: loc.state,
        salary_local: localSalary,
        currency: loc.currency,
        salary_usd: usdSalary,
        employment_type: employmentType,
        is_active: isActive,
        deactivation_reason: deactivationReason,
        deactivated_on: deactivatedOn,
        created_at: new Date(),
        updated_at: new Date()
      };

      // Generate changes array for audit log (CREATED action)
      const changes = [];
      for (const [key, val] of Object.entries(employeeRecord)) {
        if (!IGNORED_FIELDS.has(key)) {
          changes.push({
            field: key,
            oldValue: null,
            newValue: val
          });
        }
      }

      const auditRecord = {
        id: crypto.randomUUID(),
        employee_id: id,
        action: 'CREATED',
        change_reason: 'Initial employee creation (large seed)',
        changes: changes,
        changed_by: changedBy,
        created_at: new Date()
      };

      employeesToInsert.push(employeeRecord);
      auditLogsToInsert.push(auditRecord);

      idx++;
    }
  }

  console.log(`Generated ${employeesToInsert.length} employee records and ${auditLogsToInsert.length} audit logs. Starting transaction...`);

  const BATCH_SIZE = 500;
  await sequelize.transaction(async (t) => {
    for (let offset = 0; offset < employeesToInsert.length; offset += BATCH_SIZE) {
      const employeeBatch = employeesToInsert.slice(offset, offset + BATCH_SIZE);
      const auditBatch = auditLogsToInsert.slice(offset, offset + BATCH_SIZE);

      await Employee.bulkCreate(employeeBatch, { transaction: t });
      await AuditLog.bulkCreate(auditBatch, { transaction: t });

      console.log(`Inserted batch ${offset / BATCH_SIZE + 1} (${offset + employeeBatch.length}/10000)`);
    }
  });

  console.log('Seeding completed successfully!');
}

seed()
  .then(() => process.exit(0))
  .catch(err => {
    console.error('Seeding failed:', err);
    process.exit(1);
  });
