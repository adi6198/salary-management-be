const { sequelize } = require('../models');
const { groupBy } = require('lodash');

/**
 * Get all departments with optional active filtering.
 * @returns {Promise<Array<object>>} Departments list
 */
const salarySummaryByCountry = async () => {
  let [data] = await sequelize.query(
    `select MIN(salary_usd) as min_salary,
      MAX(salary_usd) as max_salary,
      AVG(salary_usd) as average_salary,
      country,
      count(id) as headcount
    from employees e
    where e.is_active = true
    group by country;`
  );

  return data;
};

/**
 * Get all departments with optional active filtering.
 * @returns {Promise<Array<object>>} Departments list
 */
const averageSalaryByDepartment = async () => {
  let [data] = await sequelize.query(
    `select d.name,
      AVG(salary_usd) as average_salary,
      COUNT(e.id) as headcount
    from employees e
    inner join departments d on d.id = e.department_id 
    where e.is_active = true
    group by d.name;`
  );

  return data;
};

/**
 * Get all departments with optional active filtering.
 * @returns {Promise<Array<object>>} Departments list
 */
const averageSalaryByDepartmentCountry = async () => {
  let [[data], [departments]] = await Promise.all([
    sequelize.query(
      `select d.name,
        country,
        AVG(salary_usd) as average_salary,
        COUNT(e.id) as headcount
      from employees e
      inner join departments d on d.id = e.department_id 
      where e.is_active = true
      group by d.name, country;`
    ),
    sequelize.query(
      `select d.name
      from departments d
      where d.is_active = true;`
    )
  ]);
  let dataGroupedByCountry = groupBy(data, 'country');
  let groupedData = [];
  let objectToPush = {
    country: '',
  };
  for (let dept of departments) {
    objectToPush[`${dept.name}`] = {
      average_salary: 0,
      headcount: 0,
    };
  }
  for (let country in dataGroupedByCountry) {
    let object = structuredClone(objectToPush);
    object.country = country;
    for (let row of dataGroupedByCountry[country]) {
      object[`${row.name}`].average_salary = row.average_salary;
      object[`${row.name}`].headcount = row.headcount;
    }
    groupedData.push(object);
  }

  return groupedData;
};

/**
 * Get all departments with optional active filtering.
 * @returns {Promise<Array<object>>} Departments list
 */
const averageSalaryByJobTitle = async () => {
  let [data] = await sequelize.query(
    `select jt.name,
      AVG(salary_usd) as average_salary,
      COUNT(e.id) as headcount
    from employees e
    inner join job_titles jt on jt.id = e.job_title_id
    where e.is_active = true
    group by jt.name;`
  );

  return data;
};

/**
 * Get all departments with optional active filtering.
 * @returns {Promise<Array<object>>} Departments list
 */
const averageSalaryByJobTitleCountry = async () => {
  let [[data], [jobTitles]] = await Promise.all([
    sequelize.query(
      `select jt.name,
        country,
        AVG(salary_usd) as average_salary,
        COUNT(e.id) as headcount
      from employees e
      inner join job_titles jt on jt.id = e.job_title_id
      where e.is_active = true
      group by jt.name, country;` 
    ),
    sequelize.query(
      `select jt.name
      from job_titles jt
      where jt.is_active = true;`
    )
  ]);
  let dataGroupedByCountry = groupBy(data, 'country');
  let groupedData = [];
  let objectToPush = {
    country: '',
  };
  for (let jobTitle of jobTitles) {
    objectToPush[`${jobTitle.name}`] = {
      average_salary: 0,
      headcount: 0,
    };
  }
  for (let country in dataGroupedByCountry) {
    let object = structuredClone(objectToPush);
    object.country = country;
    for (let row of dataGroupedByCountry[country]) {
      object[`${row.name}`].average_salary = row.average_salary;
      object[`${row.name}`].headcount = row.headcount;
    }
    groupedData.push(object);
  }

  return groupedData;
};

module.exports = {
  averageSalaryByDepartment,
  averageSalaryByDepartmentCountry,
  averageSalaryByJobTitle,
  averageSalaryByJobTitleCountry,
  salarySummaryByCountry,
};
