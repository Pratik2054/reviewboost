module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.addColumn('shop_owners', 'plan', {
      type:         Sequelize.STRING(4),
      defaultValue: 'free',
      allowNull:    false,
    });
  },
};
