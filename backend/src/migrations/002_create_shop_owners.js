module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable('shop_owners', {
      id:         { type: Sequelize.INTEGER,   primaryKey: true, autoIncrement: true },
      name:       { type: Sequelize.STRING,    allowNull: false },
      email:      { type: Sequelize.STRING,    allowNull: false, unique: true },
      password:   { type: Sequelize.STRING,    allowNull: false },
      phone:      { type: Sequelize.STRING(20) },
      created_at: { type: Sequelize.DATE,      defaultValue: Sequelize.fn('NOW') },
    });
  },
  down: async (queryInterface) => {
    await queryInterface.dropTable('shop_owners');
  },
};
