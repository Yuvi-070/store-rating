const express = require('express');
const { pool } = require('../config/db');
const { verifyToken, verifyRole } = require('../middleware/authMiddleware');
const router = express.Router();

router.use(verifyToken);
router.use(verifyRole(['STORE_OWNER']));

router.get('/dashboard', async (req, res) => {
  const userId = req.user.id;
  try {
    // 1. Fetch store
    const [storeRows] = await pool.query('SELECT * FROM \`Store\` WHERE \`ownerId\` = ?', [userId]);
    if (storeRows.length === 0) {
      return res.status(404).json({ error: 'No store found for this owner.' });
    }
    const store = storeRows[0];
    
    // 2. Fetch related ratings and rating user details
    const [ratingRows] = await pool.query(
      `SELECT r.id, r.score, r.createdAt as date, u.name as userName, u.email as userEmail
       FROM \`Rating\` r
       JOIN \`User\` u ON r.userId = u.id
       WHERE r.storeId = ?
       ORDER BY r.createdAt DESC`,
      [store.id]
    );
    
    res.json({
      storeName: store.name,
      averageRating: store.rating,
      totalRatings: ratingRows.length,
      raters: ratingRows
    });
  } catch (error) {
    console.error('Store owner dashboard error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
