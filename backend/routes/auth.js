const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { pool } = require('../config/db');
const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'supersecretkey123';

router.post('/register', async (req, res) => {
  const { name, email, address, password, role } = req.body;
  try {
    if (!name || name.length < 20 || name.length > 60) {
      return res.status(400).json({ error: 'Name must be between 20 and 60 characters.' });
    }
    if (address && address.length > 400) {
      return res.status(400).json({ error: 'Address cannot exceed 400 characters.' });
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ error: 'Invalid email format.' });
    }
    const passwordRegex = /^(?=.*[A-Z])(?=.*[!@#$&*]).{8,16}$/;
    if (!passwordRegex.test(password)) {
      return res.status(400).json({ error: 'Password must be 8-16 characters long and include at least one uppercase letter and one special character.' });
    }
    
    // Check existing user
    const [existingRows] = await pool.query('SELECT * FROM \`User\` WHERE \`email\` = ?', [email]);
    if (existingRows.length > 0) {
      return res.status(400).json({ error: 'Email already in use.' });
    }
    
    const hashedPassword = await bcrypt.hash(password, 10);
    
    // Insert User
    const [userResult] = await pool.query(
      'INSERT INTO \`User\` (\`name\`, \`email\`, \`password\`, \`address\`, \`role\`) VALUES (?, ?, ?, ?, ?)',
      [name, email, hashedPassword, address || null, role || 'NORMAL']
    );
    const userId = userResult.insertId;

    if (role === 'STORE_OWNER') {
      // Auto Store creation
      await pool.query(
        'INSERT INTO \`Store\` (\`name\`, \`email\`, \`address\`, \`ownerId\`) VALUES (?, ?, ?, ?)',
        [`${name}'s Store`, email, address || 'Not provided', userId]
      );
    }
    
    res.status(201).json({ message: 'User registered successfully', userId });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  try {
    const [rows] = await pool.query('SELECT * FROM \`User\` WHERE \`email\` = ?', [email]);
    if (rows.length === 0) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }
    const user = rows[0];
    
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }
    
    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: '24h' }
    );
    res.json({ token, role: user.role, name: user.name });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/change-password', async (req, res) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Unauthorized' });
  const { newPassword } = req.body;
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const passwordRegex = /^(?=.*[A-Z])(?=.*[!@#$&*]).{8,16}$/;
    if (!passwordRegex.test(newPassword)) {
      return res.status(400).json({ error: 'Password must be 8-16 characters long and include at least one uppercase letter and one special character.' });
    }
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    
    await pool.query(
      'UPDATE \`User\` SET \`password\` = ? WHERE \`id\` = ?',
      [hashedPassword, decoded.id]
    );
    
    res.json({ message: 'Password updated successfully' });
  } catch (error) {
    res.status(401).json({ error: 'Invalid or expired token' });
  }
});

module.exports = router;
