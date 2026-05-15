const path      = require('path');
const fs        = require('fs');
const { Sequelize } = require('sequelize');
const sequelize = require('../config/database');

async function runMigrations() {
  await sequelize.query(`
    CREATE TABLE IF NOT EXISTS SequelizeMeta (
      name VARCHAR(255) NOT NULL UNIQUE PRIMARY KEY
    )
  `);

  const [ran] = await sequelize.query('SELECT name FROM SequelizeMeta');
  const ranNames = new Set(ran.map((r) => r.name));

  const queryInterface = sequelize.getQueryInterface();

  const files = fs
    .readdirSync(__dirname)
    .filter((f) => /^\d{3}.*\.js$/.test(f))
    .sort();

  for (const file of files) {
    if (ranNames.has(file)) continue;
    const { up } = require(path.join(__dirname, file));
    console.log(`Running migration: ${file}`);
    await up(queryInterface, Sequelize);
    await sequelize.query('INSERT INTO SequelizeMeta (name) VALUES (?)', {
      replacements: [file],
    });
    console.log(`Completed: ${file}`);
  }
}

module.exports = runMigrations;
