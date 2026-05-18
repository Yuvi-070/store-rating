const express = require('express');
const bcrypt = require('bcryptjs');
const { PrismaClient } = require('@prisma/client');
const { verifyToken, verifyRole } = require('../middleware/authMiddleware');

const router = express.Router();
const prisma = new PrismaClient();

// Apply middleware to all routes in this file
router.use(verifyToken);
router.use(verifyRole(['ADMIN']));

// 1. Dashboard Stats
router.get('/dashboard', async (req, res) => {
  try {
    const totalUsers = await prisma.user.count();
    const totalStores = await prisma.store.count();
    const totalRatings = await prisma.rating.count();

    res.json({ totalUsers, totalStores, totalRatings });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// 2. Add new user
router.post('/users', async (req, res) => {
  const { name, email, password, address, role } = req.body;
  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = await prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
        address,
        role: role || 'NORMAL',
      }
    });
    res.status(201).json({ message: 'User created', userId: newUser.id });
  } catch (error) {
    res.status(500).json({ error: 'Failed to create user' });
  }
});

// 3. Add new store
router.post('/stores', async (req, res) => {
  const { name, email, address, ownerId } = req.body;
  try {
    const newStore = await prisma.store.create({
      data: {
        name,
        email,
        address,
        ownerId: ownerId || null,
      }
    });
    res.status(201).json({ message: 'Store created', storeId: newStore.id });
  } catch (error) {
    res.status(500).json({ error: 'Failed to create store' });
  }
});

// 4. Get list of stores (with filters and sorting)
router.get('/stores', async (req, res) => {
  const { search, sortBy = 'name', sortOrder = 'asc' } = req.query;
  
  try {
    const stores = await prisma.store.findMany({
      where: search ? {
        OR: [
          { name: { contains: search } },
          { email: { contains: search } },
          { address: { contains: search } }
        ]
      } : {},
      orderBy: {
        [sortBy]: sortOrder
      }
    });
    res.json(stores);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// 5. Get list of users (with filters and sorting)
router.get('/users', async (req, res) => {
  const { search, role, sortBy = 'name', sortOrder = 'asc' } = req.query;
  
  try {
    const users = await prisma.user.findMany({
      where: {
        AND: [
          search ? {
            OR: [
              { name: { contains: search } },
              { email: { contains: search } },
              { address: { contains: search } }
            ]
          } : {},
          role ? { role: role } : {}
        ]
      },
      include: {
        store: true // To get store rating if the user is a STORE_OWNER
      },
      orderBy: {
        [sortBy]: sortOrder
      }
    });

    // Formatting output to show store rating if store owner
    const formattedUsers = users.map(user => ({
      id: user.id,
      name: user.name,
      email: user.email,
      address: user.address,
      role: user.role,
      storeRating: user.store ? user.store.rating : null
    }));

    res.json(formattedUsers);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
