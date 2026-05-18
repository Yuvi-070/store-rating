const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const { PrismaClient } = require('@prisma/client');
require('dotenv').config();

const authRoutes = require('./routes/auth');
const adminRoutes = require('./routes/admin');
const userRoutes = require('./routes/user');
const storeOwnerRoutes = require('./routes/storeOwner');

const app = express();
const PORT = process.env.PORT || 5000;
const prisma = new PrismaClient();

async function seedAdmin() {
  try {
    const adminExists = await prisma.user.findUnique({
      where: { email: 'admin' }
    });
    if (!adminExists) {
      const hashedPassword = await bcrypt.hash('admin', 10);
      await prisma.user.create({
        data: {
          name: 'System Administrator',
          email: 'admin',
          password: hashedPassword,
          role: 'ADMIN',
          address: 'System HQ'
        }
      });
      console.log('Default Admin seeded successfully (Username: admin, Password: admin)');
    }
  } catch (err) {
    console.error('Error seeding default admin:', err);
  }
}

seedAdmin();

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
