const dashboardService = require('../../../src/services/dashboard.service');
const { sequelize } = require('../../mocks/sequelizeMock');

jest.mock('../../../src/models', () => ({
  sequelize: require('../../mocks/sequelizeMock').sequelize
}));

describe('Dashboard Service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('salarySummaryByCountry', () => {
    it('should query and return salary summary by country', async () => {
      const mockSummary = [
        { min_salary: 50000, max_salary: 150000, average_salary: 100000, country: 'USA', headcount: 2 },
        { min_salary: 40000, max_salary: 120000, average_salary: 80000, country: 'Canada', headcount: 3 }
      ];

      jest.spyOn(sequelize, 'query').mockResolvedValue([mockSummary, {}]);

      const result = await dashboardService.salarySummaryByCountry();

      expect(result).toEqual(mockSummary);
      expect(sequelize.query).toHaveBeenCalledWith(
        expect.stringContaining('group by country')
      );
    });
  });

  describe('averageSalaryByDepartment', () => {
    it('should query and return average salary by department', async () => {
      const mockAverage = [
        { name: 'Engineering', average_salary: 110000, headcount: 5 },
        { name: 'Sales', average_salary: 75000, headcount: 3 }
      ];

      jest.spyOn(sequelize, 'query').mockResolvedValue([mockAverage, {}]);

      const result = await dashboardService.averageSalaryByDepartment();

      expect(result).toEqual(mockAverage);
      expect(sequelize.query).toHaveBeenCalledWith(
        expect.stringContaining('group by d.name')
      );
    });
  });

  describe('averageSalaryByDepartmentCountry', () => {
    it('should pivot and return average salary grouped by department and country', async () => {
      jest.spyOn(sequelize, 'query').mockImplementation((sql) => {
        if (sql.includes('group by d.name, country')) {
          return Promise.resolve([[
            { name: 'Engineering', country: 'USA', average_salary: 120000, headcount: 2 },
            { name: 'Engineering', country: 'Canada', average_salary: 90000, headcount: 1 },
            { name: 'Marketing', country: 'USA', average_salary: 80000, headcount: 1 }
          ], {}]);
        }
        if (sql.includes('from departments d')) {
          return Promise.resolve([[
            { name: 'Engineering' },
            { name: 'Marketing' }
          ], {}]);
        }
        return Promise.resolve([[], {}]);
      });

      const result = await dashboardService.averageSalaryByDepartmentCountry();

      expect(result).toEqual([
        {
          country: 'USA',
          'Engineering': { average_salary: 120000, headcount: 2 },
          'Marketing': { average_salary: 80000, headcount: 1 }
        },
        {
          country: 'Canada',
          'Engineering': { average_salary: 90000, headcount: 1 },
          'Marketing': { average_salary: 0, headcount: 0 }
        }
      ]);
    });
  });

  describe('averageSalaryByJobTitle', () => {
    it('should query and return average salary by job title', async () => {
      const mockAverage = [
        { name: 'Software Engineer', average_salary: 100000, headcount: 4 },
        { name: 'HR Manager', average_salary: 80000, headcount: 1 }
      ];

      jest.spyOn(sequelize, 'query').mockResolvedValue([mockAverage, {}]);

      const result = await dashboardService.averageSalaryByJobTitle();

      expect(result).toEqual(mockAverage);
      expect(sequelize.query).toHaveBeenCalledWith(
        expect.stringContaining('group by jt.name')
      );
    });
  });

  describe('averageSalaryByJobTitleCountry', () => {
    it('should pivot and return average salary grouped by job title and country', async () => {
      jest.spyOn(sequelize, 'query').mockImplementation((sql) => {
        if (sql.includes('group by jt.name, country')) {
          return Promise.resolve([[
            { name: 'Software Engineer', country: 'USA', average_salary: 130000, headcount: 3 },
            { name: 'Product Manager', country: 'USA', average_salary: 110000, headcount: 1 }
          ], {}]);
        }
        if (sql.includes('from job_titles jt')) {
          return Promise.resolve([[
            { name: 'Software Engineer' },
            { name: 'Product Manager' }
          ], {}]);
        }
        return Promise.resolve([[], {}]);
      });

      const result = await dashboardService.averageSalaryByJobTitleCountry();

      expect(result).toEqual([
        {
          country: 'USA',
          'Software Engineer': { average_salary: 130000, headcount: 3 },
          'Product Manager': { average_salary: 110000, headcount: 1 }
        }
      ]);
    });
  });
});
