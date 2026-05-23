const generateNextEmployeeCode = require('../../../src/utils/employeeCodeGenerator');
const { Employee } = require('../../mocks/sequelizeMock');

describe('Employee Code Generator', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should return EMP-1 if no employee exists in the database', async () => {
    jest.spyOn(Employee, 'findOne').mockResolvedValue(null);

    const code = await generateNextEmployeeCode(Employee);
    expect(code).toBe('EMP-1');
    expect(Employee.findOne).toHaveBeenCalledTimes(1);
  });

  it('should return EMP-2 if the last employee code is EMP-1', async () => {
    jest.spyOn(Employee, 'findOne').mockResolvedValue({
      employee_code: 'EMP-1'
    });

    const code = await generateNextEmployeeCode(Employee);
    expect(code).toBe('EMP-2');
  });

  it('should correctly increment double digit codes (e.g. EMP-99 to EMP-100)', async () => {
    jest.spyOn(Employee, 'findOne').mockResolvedValue({
      employee_code: 'EMP-99'
    });

    const code = await generateNextEmployeeCode(Employee);
    expect(code).toBe('EMP-100');
  });
});
