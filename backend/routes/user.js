const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { verifyToken, verifyRole } = require('../middleware/authMiddleware');
const router = express.Router();
const prisma = new PrismaClient();
router.use(verifyToken);
router.use(verifyRole(['NORMAL', 'ADMIN'])); 
router.get('/stores', async (req, res) => {
  const { search, sortBy = 'name', sortOrder = 'asc' } = req.query;
  const userId = req.user.id;
  try {
    const stores = await prisma.store.findMany({
      where: search ? {
        OR: [
          { name: { contains: search } },
          { address: { contains: search } }
        ]
      } : {},
      include: {
        ratings: {
          where: { userId: userId } 
        }
      },
      orderBy: {
        [sortBy]: sortOrder
      }
    });
    const formattedStores = stores.map(store => ({
      id: store.id,
      name: store.name,
      address: store.address,
      overallRating: store.rating,
      myRating: store.ratings.length > 0 ? store.ratings[0].score : null
    }));
    res.json(formattedStores);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});
router.post('/stores/:storeId/rate', async (req, res) => {
  const storeId = parseInt(req.params.storeId);
  const userId = req.user.id;
  const { score } = req.body;
  if (score < 1 || score > 5) {
    return res.status(400).json({ error: 'Score must be between 1 and 5' });
  }
  try {
    await prisma.rating.upsert({
      where: {
        userId_storeId: { userId, storeId }
      },
      update: { score },
      create: { userId, storeId, score }
    });
    const aggregate = await prisma.rating.aggregate({
      where: { storeId },
      _avg: { score: true }
    });
    await prisma.store.update({
      where: { id: storeId },
      data: { rating: aggregate._avg.score || 0 }
    });
    res.json({ message: 'Rating submitted successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});
module.exports = router;
