module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.addColumn('shop_owners', 'plan', {
      type:         Sequelize.ENUM('free', 'pro'),
      defaultValue: 'free',
      allowNull:    false,
    });
  },
};
