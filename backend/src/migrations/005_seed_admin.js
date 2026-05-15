// Default admin: admin@productreview.com / admin123 — change after first login
module.exports = {
  up: async (queryInterface) => {
    await queryInterface.bulkInsert('admins', [{
      name:       'Super Admin',
      email:      'admin@productreview.com',
      password:   '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy',
      created_at: new Date(),
    }], { ignoreDuplicates: true });
  },
  down: async (queryInterface) => {
    await queryInterface.bulkDelete('admins', { email: 'admin@productreview.com' });
  },
};
