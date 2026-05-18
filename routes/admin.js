// routes/admin.js
const bcrypt = require('bcrypt');

module.exports = (db) => {
  const router = require('express').Router();

  // Middleware kiểm tra đăng nhập admin
  const requireAdmin = (req, res, next) => {
    if (req.session && req.session.admin) return next();
    else res.status(401).json({ success: false, message: 'Unauthorized' });
  };

  // Đăng nhập admin (gọi từ form login)
  router.post('/login', (req, res) => {
    const { username, password } = req.body;
    db.get(`SELECT * FROM admins WHERE username = ?`, [username], (err, admin) => {
      if (err || !admin) return res.status(401).json({ success: false, message: 'Sai tài khoản hoặc mật khẩu' });
      if (bcrypt.compareSync(password, admin.password_hash)) {
        req.session.admin = { id: admin.id, username: admin.username };
        res.json({ success: true, redirect: '/admin/dashboard' });
      } else {
        res.status(401).json({ success: false, message: 'Sai tài khoản hoặc mật khẩu' });
      }
    });
  });

  // Đăng xuất
  router.post('/logout', (req, res) => {
    req.session.destroy();
    res.json({ success: true });
  });

  // API lấy danh sách người dùng (có thể phân trang)
  router.get('/users', requireAdmin, (req, res) => {
    db.all(`SELECT id, username, is_vip, created_at FROM users ORDER BY id DESC`, (err, rows) => {
      if (err) return res.status(500).json({ success: false, message: err.message });
      res.json({ success: true, users: rows });
    });
  });

  // API lấy chi tiết 1 user (kèm coins theo brand)
  router.get('/users/:id', requireAdmin, (req, res) => {
    const userId = req.params.id;
    db.get(`SELECT * FROM users WHERE id = ?`, [userId], (err, user) => {
      if (err || !user) return res.status(404).json({ success: false, message: 'User not found' });
      db.all(`SELECT brand_name, coins FROM user_coins WHERE user_id = ?`, [userId], (err, coins) => {
        if (err) return res.status(500).json({ success: false, message: err.message });
        user.coins = coins;
        res.json({ success: true, user });
      });
    });
  });

  // API cập nhật token cho user (thêm/bớt)
  router.post('/users/:id/coins', requireAdmin, (req, res) => {
    const userId = req.params.id;
    const { brandName, delta } = req.body; // delta có thể âm hoặc dương
    if (!brandName || delta === undefined) return res.status(400).json({ success: false, message: 'Thiếu brandName hoặc delta' });

    db.get(`SELECT coins FROM user_coins WHERE user_id = ? AND brand_name = ?`, [userId, brandName], (err, row) => {
      let current = row ? row.coins : 0;
      let newCoins = current + delta;
      if (newCoins < 0) newCoins = 0;
      if (row) {
        db.run(`UPDATE user_coins SET coins = ? WHERE user_id = ? AND brand_name = ?`, [newCoins, userId, brandName]);
      } else {
        db.run(`INSERT INTO user_coins (user_id, brand_name, coins) VALUES (?, ?, ?)`, [userId, brandName, newCoins]);
      }
      res.json({ success: true, newCoins });
    });
  });

  // API xóa user
  router.delete('/users/:id', requireAdmin, (req, res) => {
    db.run(`DELETE FROM users WHERE id = ?`, [req.params.id], function(err) {
      if (err) return res.status(500).json({ success: false, message: err.message });
      res.json({ success: true });
    });
  });

  // API lấy log phân tích
  router.get('/logs', requireAdmin, (req, res) => {
    db.all(`
      SELECT logs.*, users.username 
      FROM analysis_logs logs 
      JOIN users ON logs.user_id = users.id 
      ORDER BY logs.created_at DESC
      LIMIT 100
    `, (err, rows) => {
      if (err) return res.status(500).json({ success: false, message: err.message });
      res.json({ success: true, logs: rows });
    });
  });

  return router;
};