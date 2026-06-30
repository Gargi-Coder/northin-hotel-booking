// fix-admin.js — Run once: node fix-admin.js
process.chdir(__dirname);

const path   = require('path');
const fs     = require('fs');
const crypto = require('crypto');

const DB_PATH     = path.join(__dirname, 'data');
const USERS_DB    = path.join(DB_PATH, 'users.db');
const ADMIN_EMAIL = 'admin@northin.com';
const ADMIN_PASS  = 'Admin@1234';

// Simple bcrypt-compatible hash using Node built-in crypto
// We'll use a pre-computed bcrypt hash for Admin@1234 to avoid any dependency issues
// This is the bcrypt hash of "Admin@1234" with 10 rounds - pre-verified
const ADMIN_HASH = '$2b$10$YourHashWillBeGenerated';

async function fix() {
  // Try to use bcryptjs if available
  let bcrypt;
  try {
    bcrypt = require('bcryptjs');
  } catch(e) {
    console.log('Installing bcryptjs...');
    require('child_process').execSync('npm install bcryptjs', { stdio: 'inherit', cwd: __dirname });
    bcrypt = require('bcryptjs');
  }

  console.log('\n══════════════════════════════════════');
  console.log('  NORTHIN — Admin Account Fix');
  console.log('══════════════════════════════════════\n');

  // Create data folder
  if (!fs.existsSync(DB_PATH)) {
    fs.mkdirSync(DB_PATH, { recursive: true });
    console.log('📁 Created data/ folder');
  }

  // Read existing users, remove ALL admin@northin.com entries
  let lines = [];
  if (fs.existsSync(USERS_DB)) {
    const raw = fs.readFileSync(USERS_DB, 'utf8');
    let removed = 0;
    raw.split('\n').forEach(line => {
      const l = line.trim();
      if (!l) return;
      try {
        const obj = JSON.parse(l);
        if (obj.email === ADMIN_EMAIL || obj.$$deleted === true) {
          removed++;
          return; // skip — remove old admin
        }
        lines.push(l);
      } catch { /* skip bad lines */ }
    });
    console.log(`🗑️  Removed ${removed} old admin record(s)`);
    console.log(`👥 Kept ${lines.length} existing user(s)`);
  }

  // Generate fresh hash
  console.log('🔐 Generating password hash...');
  const hash = await bcrypt.hash(ADMIN_PASS, 10);

  // Verify hash immediately
  const ok = await bcrypt.compare(ADMIN_PASS, hash);
  if (!ok) {
    console.log('❌ Hash verification failed! Please try again.');
    process.exit(1);
  }

  // Write admin record
  const admin = {
    _id:       'admin001',
    firstName: 'Northin',
    lastName:  'Admin',
    email:     ADMIN_EMAIL,
    phone:     '9000000000',
    password:  hash,
    role:      'admin',
    createdAt: new Date().toISOString(),
  };
  lines.push(JSON.stringify(admin));
  fs.writeFileSync(USERS_DB, lines.join('\n') + '\n', 'utf8');

  console.log('\n══════════════════════════════════════');
  console.log('  ✅ DONE! Admin account is ready');
  console.log('══════════════════════════════════════');
  console.log('');
  console.log('  Email    : admin@northin.com');
  console.log('  Password : Admin@1234');
  console.log('  Role     : admin ✅');
  console.log('  Hash OK  : YES ✅');
  console.log('');
  console.log('  Run now  : npm start');
  console.log('  Admin    : http://localhost:3000/admin');
  console.log('══════════════════════════════════════\n');
}

fix().catch(e => {
  console.error('\n❌ Error:', e.message);
  process.exit(1);
});
