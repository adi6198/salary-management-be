const departmentService = require('../../../src/services/department.service');
const { Department } = require('../../mocks/sequelizeMock');

jest.mock('../../../src/models', () => ({
  Department: require('../../mocks/sequelizeMock').Department
}));

describe('Department Service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getDepartments', () => {
    it('should retrieve list of departments ordered by name ASC', async () => {
      const mockRows = [
        { id: 'dept-1', name: 'Engineering', is_active: true },
        { id: 'dept-2', name: 'Finance', is_active: true }
      ];

      jest.spyOn(Department, 'findAll').mockResolvedValue(mockRows);

      const result = await departmentService.getDepartments({});

      expect(result).toEqual(mockRows);
      expect(Department.findAll).toHaveBeenCalledWith({
        where: { is_active: true },
        order: [['name', 'ASC']]
      });
    });

    it('should filter by is_active false', async () => {
      jest.spyOn(Department, 'findAll').mockResolvedValue([]);

      await departmentService.getDepartments({ is_active: 'false' });

      expect(Department.findAll).toHaveBeenCalledWith({
        where: { is_active: false },
        order: [['name', 'ASC']]
      });
    });

    it('should filter by is_active true', async () => {
      jest.spyOn(Department, 'findAll').mockResolvedValue([]);

      await departmentService.getDepartments({ is_active: 'true' });

      expect(Department.findAll).toHaveBeenCalledWith({
        where: { is_active: true },
        order: [['name', 'ASC']]
      });
    });

    it('should not filter by is_active if all is passed', async () => {
      jest.spyOn(Department, 'findAll').mockResolvedValue([]);

      await departmentService.getDepartments({ is_active: 'all' });

      expect(Department.findAll).toHaveBeenCalledWith({
        where: {},
        order: [['name', 'ASC']]
      });
    });
  });
});
