const express = require('express');
const { pool } = require('../config/db');
const { verifyToken, verifyRole } = require('../middleware/authMiddleware');
const router = express.Router();

router.use(verifyToken);
router.use(verifyRole(['NORMAL', 'ADMIN'])); 

router.get('/stores', async (req, res) => {
  const { search, sortBy = 'name', sortOrder = 'asc' } = req.query;
  const userId = req.user.id;
  try {
    let sql = `
      SELECT s.id, s.name, s.address, s.rating as overallRating, r.score as myRating
      FROM \`Store\` s
      LEFT JOIN \`Rating\` r ON s.id = r.storeId AND r.userId = ?
      WHERE 1=1
    `;
    const params = [userId];
    
    if (search) {
      sql += ' AND (s.\`name\` LIKE ? OR s.\`address\` LIKE ?)';
      const searchWild = `%${search}%`;
      params.push(searchWild, searchWild);
    }
    
    const allowedSort = ['name', 'address', 'rating'];
    const sortBySanitized = allowedSort.includes(sortBy) ? sortBy : 'name';
    const sortOrderSanitized = ['asc', 'desc'].includes(sortOrder.toLowerCase()) ? sortOrder.toLowerCase() : 'asc';
    
    // Sort mapping to database column name
    const orderColumn = sortBySanitized === 'rating' ? 'rating' : sortBySanitized;
    sql += ` ORDER BY s.\`${orderColumn}\` ${sortOrderSanitized}`;
    
    const [stores] = await pool.query(sql, params);
    
    res.json(stores);
  } catch (error) {
    console.error('User stores fetch error:', error);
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
    // 1. Upsert rating using ON DUPLICATE KEY UPDATE
    await pool.query(
      'INSERT INTO \`Rating\` (\`userId\`, \`storeId\`, \`score\`) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE \`score\` = ?',
      [userId, storeId, score, score]
    );
    
    // 2. Calculate average rating
    const [[aggRow]] = await pool.query(
      'SELECT AVG(\`score\`) as avgScore FROM \`Rating\` WHERE \`storeId\` = ?',
      [storeId]
    );
    const avgScore = aggRow.avgScore || 0;
    
    // 3. Update store average rating
    await pool.query(
      'UPDATE \`Store\` SET \`rating\` = ? WHERE \`id\` = ?',
      [avgScore, storeId]
    );
    
    res.json({ message: 'Rating submitted successfully' });
  } catch (error) {
    console.error('Submit rating error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
