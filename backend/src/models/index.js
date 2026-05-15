const Admin     = require('./Admin');
const ShopOwner = require('./ShopOwner');
const Shop      = require('./Shop');
const Review    = require('./Review');

ShopOwner.hasMany(Shop,   { foreignKey: 'owner_id', as: 'shops' });
Shop.belongsTo(ShopOwner, { foreignKey: 'owner_id', as: 'owner' });

Shop.hasMany(Review,   { foreignKey: 'shop_id', as: 'reviews' });
Review.belongsTo(Shop, { foreignKey: 'shop_id', as: 'shop' });

module.exports = { Admin, ShopOwner, Shop, Review };
