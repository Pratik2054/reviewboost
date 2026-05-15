module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable('reviews', {
      id:                   { type: Sequelize.INTEGER,                     primaryKey: true, autoIncrement: true },
      shop_id:              { type: Sequelize.INTEGER,                     allowNull: false,
                              references: { model: 'shops', key: 'id' },
                              onDelete: 'CASCADE' },
      stars:                { type: Sequelize.TINYINT,                     allowNull: false },
      comment:              { type: Sequelize.TEXT,                        allowNull: false },
      sentiment:            { type: Sequelize.ENUM('positive', 'negative'), allowNull: false },
      redirected_to_google: { type: Sequelize.BOOLEAN,                     defaultValue: false },
      created_at:           { type: Sequelize.DATE,                        defaultValue: Sequelize.fn('NOW') },
    });
    await queryInterface.addIndex('reviews', ['shop_id'],  { name: 'idx_reviews_shop_id' });
    await queryInterface.addIndex('reviews', ['sentiment'], { name: 'idx_reviews_sentiment' });
  },
  down: async (queryInterface) => {
    await queryInterface.dropTable('reviews');
  },
};
