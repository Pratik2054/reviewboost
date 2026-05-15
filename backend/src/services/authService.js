const bcrypt        = require('bcryptjs');
const jwt           = require('jsonwebtoken');
const { Admin, ShopOwner } = require('../models');

const signToken = (payload) =>
  jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '7d' });

exports.adminLogin = async (email, password) => {
  const admin = await Admin.findOne({ where: { email } });
  if (!admin) return null;

  const match = await bcrypt.compare(password, admin.password);
  if (!match) return null;

  const token = signToken({ id: admin.id, role: 'admin', name: admin.name });
  return { token, user: { id: admin.id, name: admin.name, email: admin.email, role: 'admin' } };
};

exports.ownerRegister = async ({ name, email, password, phone }) => {
  const exists = await ShopOwner.findOne({ where: { email } });
  if (exists) throw Object.assign(new Error('Email already registered'), { status: 409 });

  const hashed = await bcrypt.hash(password, 10);
  const owner  = await ShopOwner.create({ name, email, password: hashed, phone: phone || null });

  const token = signToken({ id: owner.id, role: 'owner', name, plan: owner.plan || 'free' });
  return { token, user: { id: owner.id, name, email, role: 'owner', plan: owner.plan || 'free' } };
};

exports.ownerLogin = async (email, password) => {
  const owner = await ShopOwner.findOne({ where: { email } });
  if (!owner) return null;

  const match = await bcrypt.compare(password, owner.password);
  if (!match) return null;

  const token = signToken({ id: owner.id, role: 'owner', name: owner.name, plan: owner.plan || 'free' });
  return { token, user: { id: owner.id, name: owner.name, email: owner.email, role: 'owner', plan: owner.plan || 'free' } };
};
