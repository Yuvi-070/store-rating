const express = require('express');
const cors = require('cors');
require('dotenv').config();

const { initDatabase, pool } = require('./config/db');

const authRoutes = require('./routes/auth');
const adminRoutes = require('./routes/admin');
const userRoutes = require('./routes/user');
const storeOwnerRoutes = require('./routes/storeOwner');

const app = express();
const PORT = process.env.PORT || 5000;

async function bootstrap() {
  try {
    // 1. Initialize Tables (if not exists)
    await initDatabase();
    
    // 2. Seed Default Admin
    const [rows] = await pool.query('SELECT * FROM \`User\` WHERE \`email\` = ?', ['admin']);
    if (rows.length === 0) {
      await pool.query(
        'INSERT INTO \`User\` (\`name\`, \`email\`, \`password\`, \`address\`, \`role\`) VALUES (?, ?, ?, ?, ?)',
        ['System Administrator', 'admin', 'admin', 'System HQ', 'ADMIN']
      );
      console.log('Default Admin seeded successfully (Username: admin, Password: admin)');
    } else {
      // Overwrite any legacy bcrypt hash with plain text 'admin' password
      await pool.query('UPDATE \`User\` SET \`password\` = ? WHERE \`email\` = ?', ['admin', 'admin']);
      console.log('Default Admin verified & updated to plaintext.');
    }
  } catch (err) {
    console.error('Bootstrap error during startup:', err);
  }
}

bootstrap();

app.use(cors());
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/user', userRoutes);
app.use('/api/store-owner', storeOwnerRoutes);

app.get('/', (req, res) => {
  res.send('Store Rating API is running');
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
