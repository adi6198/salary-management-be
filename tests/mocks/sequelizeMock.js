const SequelizeMock = require('sequelize-mock');
const dbMock = new SequelizeMock();

dbMock.fn = function(name, ...args) { return { fn: name, args }; };
dbMock.col = function(colName) { return { col: colName }; };
dbMock.query = jest.fn();

const UserMock = dbMock.define('User');
UserMock.sequelize = dbMock;
UserMock.findByPk = function(id) { return Promise.resolve(null); };

const DepartmentMock = dbMock.define('Department');
DepartmentMock.sequelize = dbMock;
DepartmentMock.findByPk = function(id) { return Promise.resolve(null); };

const JobTitleMock = dbMock.define('JobTitle');
JobTitleMock.sequelize = dbMock;
JobTitleMock.findByPk = function(id) { return Promise.resolve(null); };

const EmployeeMock = dbMock.define('Employee');
EmployeeMock.sequelize = dbMock;
EmployeeMock.findByPk = function(id) { return Promise.resolve(null); };

const AuditLogMock = dbMock.define('AuditLog');
AuditLogMock.sequelize = dbMock;
AuditLogMock.findByPk = function(id) { return Promise.resolve(null); };

dbMock.transaction = jest.fn().mockImplementation(async (callback) => {
  const transaction = { 
    commit: jest.fn(), 
    rollback: jest.fn(),
    LOCK: { UPDATE: 'UPDATE' }
  };
  return await callback(transaction);
});

module.exports = {
  User: UserMock,
  Department: DepartmentMock,
  JobTitle: JobTitleMock,
  Employee: EmployeeMock,
  AuditLog: AuditLogMock,
  sequelize: dbMock
};
