'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    const jobTitles = [
      'Software Engineer', 'Senior Software Engineer', 'Staff Engineer', 'Engineering Manager',
      'Product Manager', 'Project Manager', 'Designer', 'Senior Designer', 'Analyst',
      'Senior Analyst', 'Team Lead', 'Director', 'VP', 'Consultant', 'Intern'
    ].map(name => ({
      name,
      is_active: true,
    }));

    await queryInterface.bulkInsert('job_titles', jobTitles, {});
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.bulkDelete('job_titles', null, {});
  }
};
