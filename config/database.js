// config/database.js — NeDB (file-based, no install needed)
const Datastore = require('nedb-promises');
const path = require('path');
const fs = require('fs');

const DB_PATH = process.env.DB_PATH || './data';
if (!fs.existsSync(DB_PATH)) fs.mkdirSync(DB_PATH, { recursive: true });

const db = {
  users:    Datastore.create({ filename: path.join(DB_PATH, 'users.db'),    autoload: true }),
  bookings: Datastore.create({ filename: path.join(DB_PATH, 'bookings.db'), autoload: true }),
  rooms:    Datastore.create({ filename: path.join(DB_PATH, 'rooms.db'),    autoload: true }),
  payments: Datastore.create({ filename: path.join(DB_PATH, 'payments.db'), autoload: true }),
};

// Unique index on user email
db.users.ensureIndex({ fieldName: 'email', unique: true });

module.exports = db;
