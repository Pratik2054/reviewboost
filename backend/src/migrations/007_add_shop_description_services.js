module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.addColumn('shops', 'description', { type: Sequelize.TEXT, allowNull: true });
    await queryInterface.addColumn('shops', 'services',    { type: Sequelize.TEXT, allowNull: true });
  },
  down: async (queryInterface) => {
    await queryInterface.removeColumn('shops', 'description');
    await queryInterface.removeColumn('shops', 'services');
  },
};
