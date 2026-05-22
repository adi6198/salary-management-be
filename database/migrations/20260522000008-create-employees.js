'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable('employees', {
      id: {
        type: Sequelize.UUID,
        primaryKey: true,
        allowNull: false,
        defaultValue: Sequelize.literal('gen_random_uuid()')
      },
      employee_code: {
        type: Sequelize.STRING(20),
        allowNull: false,
        unique: true
      },
      first_name: {
        type: Sequelize.STRING(100),
        allowNull: false
      },
      last_name: {
        type: Sequelize.STRING(100),
        allowNull: false
      },
      email: {
        type: Sequelize.STRING(255),
        allowNull: false,
        unique: true
      },
      phone: {
        type: Sequelize.STRING(20),
        allowNull: false
      },
      gender: {
        type: Sequelize.ENUM('MALE', 'FEMALE', 'OTHER', 'PREFER_NOT_TO_SAY'),
        allowNull: false
      },
      date_of_birth: {
        type: Sequelize.DATEONLY,
        allowNull: false
      },
      hire_date: {
        type: Sequelize.DATEONLY,
        allowNull: false
      },
      department_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'departments',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT'
      },
      job_title_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'job_titles',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT'
      },
      country: {
        type: Sequelize.STRING(100),
        allowNull: false
      },
      city: {
        type: Sequelize.STRING(100),
        allowNull: false
      },
      salary_local: {
        type: Sequelize.DECIMAL(15, 2),
        allowNull: false
      },
      currency: {
        type: Sequelize.STRING(3),
        allowNull: false
      },
      salary_usd: {
        type: Sequelize.DECIMAL(15, 2),
        allowNull: false
      },
      employment_type: {
        type: Sequelize.ENUM('FULL_TIME', 'PART_TIME', 'CONTRACT', 'INTERN'),
        allowNull: false
      },
      is_active: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true
      },
      deactivation_reason: {
        type: Sequelize.ENUM('RESIGNED', 'TERMINATED', 'END_OF_CONTRACT'),
        allowNull: true
      },
      deactivated_on: {
        type: Sequelize.DATEONLY,
        allowNull: true
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      }
    });

    // Create Indexes
    await queryInterface.addIndex('employees', ['department_id']);
    await queryInterface.addIndex('employees', ['job_title_id']);
    await queryInterface.addIndex('employees', ['is_active']);
    await queryInterface.addIndex('employees', ['country']);
    await queryInterface.addIndex('employees', ['gender']);
    await queryInterface.addIndex('employees', ['employment_type']);
    await queryInterface.addIndex('employees', ['department_id', 'country'], {
      name: 'employees_department_id_country_idx'
    });
    await queryInterface.addIndex('employees', ['job_title_id', 'country'], {
      name: 'employees_job_title_id_country_idx'
    });
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.dropTable('employees');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_employees_gender";');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_employees_employment_type";');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_employees_deactivation_reason";');
  }
};
