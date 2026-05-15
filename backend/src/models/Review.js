const { DataTypes } = require('sequelize');
const sequelize     = require('../config/database');

const Review = sequelize.define('Review', {
  id:                   { type: DataTypes.INTEGER,                     primaryKey: true, autoIncrement: true },
  shop_id:              { type: DataTypes.INTEGER,                     allowNull: false },
  reviewer_name:        { type: DataTypes.STRING(100),                 allowNull: true },
  stars:                { type: DataTypes.TINYINT,                     allowNull: false },
  comment:              { type: DataTypes.TEXT,                        allowNull: false },
  sentiment:            { type: DataTypes.ENUM('positive', 'negative'), allowNull: false },
  redirected_to_google: { type: DataTypes.BOOLEAN,                     defaultValue: false },
  owner_reply:          { type: DataTypes.TEXT,                         allowNull: true },
}, {
  tableName:  'reviews',
  timestamps: true,
  createdAt:  'created_at',
  updatedAt:  false,
});

module.exports = Review;
