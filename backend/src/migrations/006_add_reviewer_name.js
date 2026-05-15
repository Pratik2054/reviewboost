module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.addColumn('reviews', 'reviewer_name', {
      type:         Sequelize.STRING(100),
      allowNull:    true,
      defaultValue: null,
      after:        'shop_id',
    });
  },
  down: async (queryInterface) => {
    await queryInterface.removeColumn('reviews', 'reviewer_name');
  },
};
