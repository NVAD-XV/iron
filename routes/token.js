const jwt = require('jsonwebtoken');
const JWT_SECRET = process.env.JWT_SECRET || 'ironxslot_secret_key';

module.exports = (db) => {
  const router = require('express').Router();

  function verifyToken(authHeader) {
    if (!authHeader) return null;
    const token = authHeader.split(' ')[1];
    try {
      return jwt.verify(token, JWT_SECRET);
    } catch (e) {
      return null;
    }
  }

  router.post('/deduct-recurring-token', (req, res) => {
    const authHeader = req.headers.authorization;
    const decoded = verifyToken(authHeader);
    if (!decoded || !decoded.username) {
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    }

    const username = decoded.username;
    const { brandName, amount } = req.body;
    if (!brandName) {
      return res.status(400).json({ success: false, message: 'Thiếu brandName' });
    }

    // ⭐ QUAN TRỌNG: amount là số token cần trừ, mặc định 10
    const deductAmount = (typeof amount === 'number' && !isNaN(amount)) ? amount : 10;

    db.get(`SELECT id FROM users WHERE username = ?`, [username], (err, user) => {
      if (err) return res.status(500).json({ success: false, message: err.message });
      if (!user) return res.status(404).json({ success: false, message: 'User không tồn tại' });

      db.get(`SELECT coins FROM user_coins WHERE user_id = ? AND brand_name = ?`, [user.id, brandName], (err, row) => {
        let currentCoins = row ? row.coins : 0;
        if (currentCoins < deductAmount) {
          return res.status(400).json({ success: false, message: `Không đủ token (cần ${deductAmount})` });
        }
        const newCoins = currentCoins - deductAmount;
        if (row) {
          db.run(`UPDATE user_coins SET coins = ? WHERE user_id = ? AND brand_name = ?`, [newCoins, user.id, brandName]);
        } else {
          db.run(`INSERT INTO user_coins (user_id, brand_name, coins) VALUES (?, ?, ?)`, [user.id, brandName, newCoins]);
        }
        res.json({ success: true, newCoinBalance: newCoins, deducted: deductAmount });
      });
    });
  });

  return router;
};