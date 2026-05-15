module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable('shops', {
      id:              { type: Sequelize.INTEGER,      primaryKey: true, autoIncrement: true },
      owner_id:        { type: Sequelize.INTEGER,      allowNull: false,
                         references: { model: 'shop_owners', key: 'id' },
                         onDelete: 'CASCADE' },
      name:            { type: Sequelize.STRING,        allowNull: false },
      address:         { type: Sequelize.TEXT },
      place_id:        { type: Sequelize.STRING },
      google_maps_url: { type: Sequelize.TEXT },
      qr_token:        { type: Sequelize.STRING(100),   allowNull: false, unique: true },
      is_active:       { type: Sequelize.BOOLEAN,       defaultValue: true },
      created_at:      { type: Sequelize.DATE,          defaultValue: Sequelize.fn('NOW') },
    });
    await queryInterface.addIndex('shops', ['owner_id'], { name: 'idx_shops_owner_id' });
  },
  down: async (queryInterface) => {
    await queryInterface.dropTable('shops');
  },
};
