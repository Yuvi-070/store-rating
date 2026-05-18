const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { verifyToken, verifyRole } = require('../middleware/authMiddleware');

const router = express.Router();
const prisma = new PrismaClient();

// Apply middleware to all routes in this file
router.use(verifyToken);
router.use(verifyRole(['STORE_OWNER']));

// Dashboard data for store owner
router.get('/dashboard', async (req, res) => {
  const userId = req.user.id;

  try {
    // Find the store owned by this user
    const store = await prisma.store.findUnique({
      where: { ownerId: userId },
      include: {
        ratings: {
          include: {
            user: {
              select: { name: true, email: true }
            }
          },
          orderBy: { createdAt: 'desc' }
        }
      }
    });

    if (!store) {
      return res.status(404).json({ error: 'No store found for this owner.' });
    }

    const raters = store.ratings.map(rating => ({
      id: rating.id,
      userName: rating.user.name,
      userEmail: rating.user.email,
      score: rating.score,
      date: rating.createdAt
    }));

    res.json({
      storeName: store.name,
      averageRating: store.rating,
      totalRatings: store.ratings.length,
      raters: raters
    });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
