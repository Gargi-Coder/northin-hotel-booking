require('dotenv').config();
const db     = require('./database');
const bcrypt = require('bcryptjs');

const rooms = [
  { id:'room_001', name:'Classic Room',    price:15800, size:'32 m²', beds:'1 King Bed',  view:'City View',       maxGuests:2, available:true },
  { id:'room_002', name:'Deluxe Suite',    price:28900, size:'58 m²', beds:'1 King Bed',  view:'Pool View',       maxGuests:2, available:true },
  { id:'room_003', name:'Executive Suite', price:41200, size:'95 m²', beds:'2 Bedrooms',  view:'Skyline View',    maxGuests:4, available:true },
  { id:'room_004', name:'Penthouse Suite', price:99999, size:'280 m²',beds:'Full Floor',   view:'360° Panoramic',  maxGuests:6, available:true },
  { id:'room_005', name:'Garden Villa',    price:23100, size:'72 m²', beds:'1 King Bed',  view:'Private Garden',  maxGuests:2, available:true },
  { id:'room_006', name:'Heritage Room',   price:18400, size:'44 m²', beds:'1 Queen Bed', view:'Heritage Wing',   maxGuests:2, available:true },
];

async function seed() {
  // Seed rooms
  const existingRooms = await db.rooms.find({});
  if (existingRooms.length === 0) {
    for (const r of rooms) await db.rooms.insert(r);
    console.log(`✅ Seeded ${rooms.length} rooms (₹ INR)`);
  }

  // Always ensure admin account exists with correct role
  const adminEmail    = process.env.ADMIN_EMAIL    || 'admin@northin.com';
  const adminPassword = process.env.ADMIN_PASSWORD || 'Admin@1234';

  const existing = await db.users.findOne({ email: adminEmail });

  if (!existing) {
    // Create new admin
    const hashed = await bcrypt.hash(adminPassword, 12);
    await db.users.insert({
      firstName: 'Northin',
      lastName:  'Admin',
      email:     adminEmail,
      phone:     '9000000000',
      password:  hashed,
      role:      'admin',
      createdAt: new Date().toISOString(),
    });
    console.log(`✅ Admin account created: ${adminEmail}`);
  } else if (existing.role !== 'admin') {
    // Fix role if it was registered as guest
    const hashed = await bcrypt.hash(adminPassword, 12);
    await db.users.update(
      { email: adminEmail },
      { $set: { role: 'admin', password: hashed, firstName: 'Northin', lastName: 'Admin' } }
    );
    console.log(`✅ Admin role fixed for: ${adminEmail}`);
  } else {
    console.log(`✅ Admin account OK: ${adminEmail}`);
  }
}

seed().catch(console.error);
module.exports = { seed };
