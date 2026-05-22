const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class JobTitle extends Model {
    static associate(models) {
      if (models.Employee) {
        JobTitle.hasMany(models.Employee, {
          foreignKey: 'job_title_id',
          as: 'employees'
        });
      }
    }
  }

  JobTitle.init({
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      allowNull: false
    },
    name: {
      type: DataTypes.STRING(200),
      allowNull: false,
      unique: true
    },
    is_active: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true
    }
  }, {
    sequelize,
    modelName: 'JobTitle',
    tableName: 'job_titles',
    underscored: true
  });

  return JobTitle;
};
