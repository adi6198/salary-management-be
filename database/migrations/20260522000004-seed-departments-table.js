'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    const departments = [
      'Engineering', 'Marketing', 'Sales', 'HR', 'Finance', 'Operations', 'Legal', 'Support'
    ].map(name => ({
      name,
      is_active: true,
    }));

    await queryInterface.bulkInsert('departments', departments, {});
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.bulkDelete('departments', null, {});
  }
};
