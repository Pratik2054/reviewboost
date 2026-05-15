module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.addColumn('shops', 'logo_url',    { type: Sequelize.TEXT('medium'), allowNull: true });
    await queryInterface.addColumn('shops', 'brand_color', { type: Sequelize.STRING(7),      allowNull: true });
  },
};
