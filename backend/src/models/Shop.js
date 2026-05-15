const { DataTypes } = require('sequelize');
const sequelize     = require('../config/database');

const Shop = sequelize.define('Shop', {
  id:              { type: DataTypes.INTEGER,      primaryKey: true, autoIncrement: true },
  owner_id:        { type: DataTypes.INTEGER,      allowNull: false },
  name:            { type: DataTypes.STRING,        allowNull: false },
  address:         { type: DataTypes.TEXT },
  place_id:        { type: DataTypes.STRING },
  google_maps_url: { type: DataTypes.TEXT },
  description:     { type: DataTypes.TEXT },
  services:        { type: DataTypes.TEXT },
  logo_url:        { type: DataTypes.TEXT('medium') },
  brand_color:     { type: DataTypes.STRING(7) },
  qr_token:        { type: DataTypes.STRING(100),   allowNull: false, unique: true },
  is_active:       { type: DataTypes.BOOLEAN,       defaultValue: true },
}, {
  tableName:  'shops',
  timestamps: true,
  createdAt:  'created_at',
  updatedAt:  false,
});

module.exports = Shop;
