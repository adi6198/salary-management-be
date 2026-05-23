const { exec } = require('child_process');

const runMigrations = () => {
  return new Promise((resolve, reject) => {
    const migrate = exec(
      'npx sequelize-cli db:migrate',
      { env: process.env },
      (err, stdout, stderr) => {
        if (err) {
          console.error('Migration failed:', stderr);
          reject(err);
        } else {
          console.log('Migration output:', stdout);
          resolve();
        }
      }
    );
  });
};

module.exports = runMigrations;
