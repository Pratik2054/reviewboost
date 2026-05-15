const { Sequelize } = require('sequelize');

const sequelize = new Sequelize(
  process.env.DB_NAME     || 'productreview',
  process.env.DB_USER     || 'pruser',
  process.env.DB_PASSWORD || 'prpassword123',
  {
    host:    process.env.DB_HOST || 'localhost',
    port:    parseInt(process.env.DB_PORT || '3306'),
    dialect: 'mysql',
    logging: false,
  }
);

module.exports = sequelize;
