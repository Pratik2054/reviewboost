module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.addColumn('reviews', 'owner_reply', {
      type:      Sequelize.TEXT,
      allowNull: true,
    });
  },
};
