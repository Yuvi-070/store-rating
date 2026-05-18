const express = require('express');
const { pool } = require('../config/db');
const { verifyToken, verifyRole } = require('../middleware/authMiddleware');
const router = express.Router();

router.use(verifyToken);
router.use(verifyRole(['ADMIN']));

router.get('/dashboard', async (req, res) => {
  try {
    const [[usersRow]] = await pool.query('SELECT COUNT(*) as count FROM \`User\`');
    const [[storesRow]] = await pool.query('SELECT COUNT(*) as count FROM \`Store\`');
    const [[ratingsRow]] = await pool.query('SELECT COUNT(*) as count FROM \`Rating\`');
    res.json({
      totalUsers: usersRow.count,
      totalStores: storesRow.count,
      totalRatings: ratingsRow.count
    });
  } catch (error) {
    console.error('Admin stats error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

router.post('/users', async (req, res) => {
  const { name, email, password, address, role } = req.body;
  try {
    // Plaintext password insert
    const [result] = await pool.query(
      'INSERT INTO \`User\` (\`name\`, \`email\`, \`password\`, \`address\`, \`role\`) VALUES (?, ?, ?, ?, ?)',
      [name, email, password, address || null, role || 'NORMAL']
    );
    res.status(201).json({ message: 'User created', userId: result.insertId });
  } catch (error) {
    console.error('Admin user create error:', error);
    res.status(500).json({ error: 'Failed to create user' });
  }
});

router.post('/stores', async (req, res) => {
  const { name, email, address, ownerId, password } = req.body;
  try {
    let finalOwnerId = ownerId ? parseInt(ownerId) : null;
    
    // If no existing owner is selected, auto-create one
    if (!finalOwnerId) {
      // Check if a user with this email already exists
      const [existingUsers] = await pool.query('SELECT \`id\` FROM \`User\` WHERE \`email\` = ?', [email]);
      if (existingUsers.length > 0) {
        finalOwnerId = existingUsers[0].id;
        // Update password if provided
        if (password) {
          await pool.query('UPDATE \`User\` SET \`password\` = ? WHERE \`id\` = ?', [password, finalOwnerId]);
        }
      } else {
        // Create a brand new STORE_OWNER user
        const passwordRegex = /^(?=.*[A-Z])(?=.*[!@#$&*]).{8,16}$/;
        if (password && !passwordRegex.test(password)) {
          return res.status(400).json({ error: 'Password must be 8-16 chars, include 1 uppercase and 1 special character.' });
        }
        const [userResult] = await pool.query(
          'INSERT INTO \`User\` (\`name\`, \`email\`, \`password\`, \`address\`, \`role\`) VALUES (?, ?, ?, ?, ?)',
          [`${name} Owner`, email, password || 'StoreOwner123!', address, 'STORE_OWNER']
        );
        finalOwnerId = userResult.insertId;
      }
    } else {
      // If an existing owner was selected, update their password if provided
      if (password) {
        const passwordRegex = /^(?=.*[A-Z])(?=.*[!@#$&*]).{8,16}$/;
        if (!passwordRegex.test(password)) {
          return res.status(400).json({ error: 'Password must be 8-16 chars, include 1 uppercase and 1 special character.' });
        }
        await pool.query('UPDATE \`User\` SET \`password\` = ? WHERE \`id\` = ?', [password, finalOwnerId]);
      }
    }

    // Double check if this owner is already assigned to another store
    const [existingStores] = await pool.query('SELECT \`id\` FROM \`Store\` WHERE \`ownerId\` = ?', [finalOwnerId]);
    if (existingStores.length > 0) {
      return res.status(400).json({ error: 'Selected owner already has an active store registered.' });
    }

    const [result] = await pool.query(
      'INSERT INTO \`Store\` (\`name\`, \`email\`, \`address\`, \`ownerId\`) VALUES (?, ?, ?, ?)',
      [name, email, address, finalOwnerId]
    );
    res.status(201).json({ message: 'Store created', storeId: result.insertId });
  } catch (error) {
    console.error('Admin store create error:', error);
    res.status(500).json({ error: 'Failed to create store' });
  }
});

router.get('/stores', async (req, res) => {
  const { search, sortBy = 'name', sortOrder = 'asc' } = req.query;
  try {
    let sql = 'SELECT * FROM \`Store\` WHERE 1=1';
    const params = [];
    
    if (search) {
      sql += ' AND (\`name\` LIKE ? OR \`email\` LIKE ? OR \`address\` LIKE ?)';
      const searchWild = `%${search}%`;
      params.push(searchWild, searchWild, searchWild);
    }
    
    const allowedSort = ['name', 'email', 'address', 'rating'];
    const sortBySanitized = allowedSort.includes(sortBy) ? sortBy : 'name';
    const sortOrderSanitized = ['asc', 'desc'].includes(sortOrder.toLowerCase()) ? sortOrder.toLowerCase() : 'asc';
    
    sql += ` ORDER BY \`${sortBySanitized}\` ${sortOrderSanitized}`;
    
    const [stores] = await pool.query(sql, params);
    res.json(stores);
  } catch (error) {
    console.error('Admin stores fetch error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

router.get('/users', async (req, res) => {
  const { search, role, sortBy = 'name', sortOrder = 'asc' } = req.query;
  try {
    let sql = `
      SELECT u.id, u.name, u.email, u.address, u.role, s.rating as storeRating
      FROM \`User\` u
      LEFT JOIN \`Store\` s ON u.id = s.ownerId
      WHERE 1=1
    `;
    const params = [];
    
    if (search) {
      sql += ' AND (u.\`name\` LIKE ? OR u.\`email\` LIKE ? OR u.\`address\` LIKE ?)';
      const searchWild = `%${search}%`;
      params.push(searchWild, searchWild, searchWild);
    }
    
    if (role) {
      sql += ' AND u.\`role\` = ?';
      params.push(role);
    }
    
    const allowedSort = ['name', 'email', 'role'];
    const sortBySanitized = allowedSort.includes(sortBy) ? sortBy : 'name';
    const sortOrderSanitized = ['asc', 'desc'].includes(sortOrder.toLowerCase()) ? sortOrder.toLowerCase() : 'asc';
    
    sql += ` ORDER BY u.\`${sortBySanitized}\` ${sortOrderSanitized}`;
    
    const [users] = await pool.query(sql, params);
    res.json(users);
  } catch (error) {
    console.error('Admin users fetch error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

router.delete('/users/:id', async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) return res.status(400).json({ error: 'Invalid ID' });
  try {
    const [[userRow]] = await pool.query('SELECT \`email\` FROM \`User\` WHERE \`id\` = ?', [id]);
    if (userRow && userRow.email === 'admin') {
      return res.status(400).json({ error: 'Cannot delete the system administrator!' });
    }
    
    await pool.query('DELETE FROM \`User\` WHERE \`id\` = ?', [id]);
    res.json({ message: 'User deleted successfully' });
  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({ error: 'Failed to delete user' });
  }
});

router.delete('/stores/:id', async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) return res.status(400).json({ error: 'Invalid ID' });
  try {
    await pool.query('DELETE FROM \`Store\` WHERE \`id\` = ?', [id]);
    res.json({ message: 'Store deleted successfully' });
  } catch (error) {
    console.error('Delete store error:', error);
    res.status(500).json({ error: 'Failed to delete store' });
  }
});

module.exports = router;
