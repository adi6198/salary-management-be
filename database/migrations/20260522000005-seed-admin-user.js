'use strict';
const bcrypt = require('bcryptjs');
const crypto = require('crypto');

module.exports = {
  up: async (queryInterface, Sequelize) => {
    const password = process.env.SEED_ADMIN_PASSWORD || 'admin123';
    const passwordHash = bcrypt.hashSync(password, 10);

    await queryInterface.bulkInsert('users', [{
      id: crypto.randomUUID(),
      email: 'admin@company.com',
      password_hash: passwordHash,
      first_name: 'Admin',
      last_name: 'User',
      role: 'HR_MANAGER',
      is_active: true,
      created_at: new Date(),
      updated_at: new Date()
    }], {});
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.bulkDelete('users', { email: 'admin@company.com' }, {});
  }
};
