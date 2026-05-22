const SequelizeMock = require('sequelize-mock');
const dbMock = new SequelizeMock();

const UserMock = dbMock.define('User');
UserMock.findByPk = function(id) { return Promise.resolve(null); };

const DepartmentMock = dbMock.define('Department');
DepartmentMock.findByPk = function(id) { return Promise.resolve(null); };

const JobTitleMock = dbMock.define('JobTitle');
JobTitleMock.findByPk = function(id) { return Promise.resolve(null); };

module.exports = {
  User: UserMock,
  Department: DepartmentMock,
  JobTitle: JobTitleMock,
  sequelize: dbMock
};
