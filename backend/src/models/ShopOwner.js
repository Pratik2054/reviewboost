const { DataTypes } = require('sequelize');
const sequelize     = require('../config/database');

const ShopOwner = sequelize.define('ShopOwner', {
  id:       { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  name:     { type: DataTypes.STRING,  allowNull: false },
  email:    { type: DataTypes.STRING,  allowNull: false, unique: true },
  password: { type: DataTypes.STRING,  allowNull: false },
  phone:    { type: DataTypes.STRING(20) },
  plan:     { type: DataTypes.ENUM('free', 'pro'), defaultValue: 'free', allowNull: false },
}, {
  tableName:  'shop_owners',
  timestamps: true,
  createdAt:  'created_at',
  updatedAt:  false,
});

module.exports = ShopOwner;
