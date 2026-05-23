const { AuditLog } = require('../../../tests/mocks/sequelizeMock');
const auditService = require('../../../src/services/audit.service');

// Inject mocks
jest.mock('../../../src/models', () => require('../../../tests/mocks/sequelizeMock'));

describe('Audit Service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('createAuditEntry', () => {
    it('should create an audit log entry', async () => {
      AuditLog.create = jest.fn().mockResolvedValue({ id: 'audit-1' });

      await auditService.createAuditEntry(
        'emp-1',
        'CREATED',
        [{ field: 'name', oldValue: null, newValue: 'John' }],
        'Initial creation',
        'user-1',
        null
      );

      expect(AuditLog.create).toHaveBeenCalledWith({
        employee_id: 'emp-1',
        action: 'CREATED',
        changes: [{ field: 'name', oldValue: null, newValue: 'John' }],
        change_reason: 'Initial creation',
        changed_by: 'user-1'
      }, { transaction: null });
    });

    it('should throw if missing required fields', async () => {
      await expect(
        auditService.createAuditEntry(null, 'CREATED', [], 'Reason', 'user-1')
      ).rejects.toThrow('Missing required fields for audit log');
    });
  });

  describe('getAuditLogsForEmployee', () => {
    it('should return paginated audit logs', async () => {
      AuditLog.findAndCountAll = jest.fn().mockResolvedValue({
        rows: [{ id: 'audit-1' }, { id: 'audit-2' }],
        count: 2
      });

      const result = await auditService.getAuditLogsForEmployee('emp-1', 1, 10);

      expect(result.total).toBe(2);
      expect(result.auditLogs).toHaveLength(2);
      expect(result.page).toBe(1);
      expect(result.totalPages).toBe(1);
      expect(AuditLog.findAndCountAll).toHaveBeenCalledWith(expect.objectContaining({
        where: { employee_id: 'emp-1' },
        limit: 10,
        offset: 0
      }));
    });
  });
});
