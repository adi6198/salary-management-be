const dashboardService = require('../services/dashboard.service');
const { sendSuccess } = require('../utils/apiResponse');

const salarySummaryByCountry = async (req, res, next) => {
  try {
    const data = await dashboardService.salarySummaryByCountry();
    return sendSuccess(res, data, null, 200);
  } catch (error) {
    console.error('Error in salarySummaryByCountry', error);
    next(error);
  }
};

const averageSalaryByJobTitleCountry = async (req, res, next) => {
  try {
    const data = await dashboardService.averageSalaryByJobTitleCountry();
    return sendSuccess(res, data, null, 200);
  } catch (error) {
    console.error('Error in averageSalaryByJobTitleCountry', error);
    next(error);
  }
};

const averageSalaryByDepartmentCountry = async (req, res, next) => {
  try {
    const data = await dashboardService.averageSalaryByDepartmentCountry();
    return sendSuccess(res, data, null, 200);
  } catch (error) {
    console.error('Error in averageSalaryByDepartmentCountry', error);
    next(error);
  }
};

const averageSalaryByJobTitle = async (req, res, next) => {
  try {
    const data = await dashboardService.averageSalaryByJobTitle();
    return sendSuccess(res, data, null, 200);
  } catch (error) {
    console.error('Error in averageSalaryByJobTitle', error);
    next(error);
  }
};

const averageSalaryByDepartment = async (req, res, next) => {
  try {
    const data = await dashboardService.averageSalaryByDepartment();
    return sendSuccess(res, data, null, 200);
  } catch (error) {
    console.error('Error in averageSalaryByDepartment', error);
    next(error);
  }
};

module.exports = {
    salarySummaryByCountry,
    averageSalaryByDepartment,
    averageSalaryByDepartmentCountry,
    averageSalaryByJobTitle,
    averageSalaryByJobTitleCountry,
};
