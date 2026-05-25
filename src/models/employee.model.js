const { Model } = require('sequelize');
const { GENDERS, EMPLOYMENT_TYPES, DEACTIVATION_REASONS } = require('../utils/constants');

module.exports = (sequelize, DataTypes) => {
  class Employee extends Model {
    static associate(models) {
      if (models.Department) {
        Employee.belongsTo(models.Department, {
          foreignKey: 'department_id',
          as: 'department'
        });
      }
      if (models.JobTitle) {
        Employee.belongsTo(models.JobTitle, {
          foreignKey: 'job_title_id',
          as: 'jobTitle'
        });
      }
      if (models.AuditLog) {
        Employee.hasMany(models.AuditLog, {
          foreignKey: 'employee_id',
          as: 'auditLogs'
        });
      }
    }
  }

  Employee.init({
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      allowNull: false
    },
    employee_code: {
      type: DataTypes.STRING(20),
      allowNull: false,
      unique: true
    },
    full_name: {
      type: DataTypes.STRING(200),
      allowNull: false
    },
    email: {
      type: DataTypes.STRING(255),
      allowNull: false,
      unique: true,
      validate: {
        isEmail: true
      }
    },
    phone: {
      type: DataTypes.STRING(20),
      allowNull: false
    },
    gender: {
      type: DataTypes.ENUM(...GENDERS),
      allowNull: false
    },
    date_of_birth: {
      type: DataTypes.DATEONLY,
      allowNull: false
    },
    hire_date: {
      type: DataTypes.DATEONLY,
      allowNull: false
    },
    department_id: {
      type: DataTypes.UUID,
      allowNull: false
    },
    job_title_id: {
      type: DataTypes.UUID,
      allowNull: false
    },
    country: {
      type: DataTypes.STRING(100),
      allowNull: false,
      validate: {
        len: [2, 2]
      }
    },
    city: {
      type: DataTypes.STRING(100),
      allowNull: false
    },
    state: {
      type: DataTypes.STRING(100),
      allowNull: false
    },
    salary_local: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: false
    },
    currency: {
      type: DataTypes.STRING(3),
      allowNull: false
    },
    salary_usd: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: false
    },
    employment_type: {
      type: DataTypes.ENUM(...EMPLOYMENT_TYPES),
      allowNull: false
    },
    is_active: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true
    },
    deactivation_reason: {
      type: DataTypes.ENUM(...DEACTIVATION_REASONS),
      allowNull: true
    },
    deactivated_on: {
      type: DataTypes.DATEONLY,
      allowNull: true
    }
  }, {
    sequelize,
    modelName: 'Employee',
    tableName: 'employees',
    underscored: true,
  });

  return Employee;
};
