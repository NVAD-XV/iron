// routes/analyze.js
module.exports = (db) => {
  const router = require('express').Router();

  const analyzeHandler = (req, res, gameType) => {
    const { username, winRate, brandName, currentBalance } = req.body;
    if (!username) return res.status(400).json({ success: false, message: 'Missing username' });

    // Tìm user_id
    db.get(`SELECT id FROM users WHERE username = ?`, [username], (err, user) => {
      if (err || !user) return res.status(404).json({ success: false, message: 'User not found' });

      // Giả lập kết quả phân tích (random)
      const suggestion = Math.random() > 0.5 ? 'TÀI' : 'XỈU';
      const result = {
        game: gameType,
        winRate: winRate || 50,
        suggestion: suggestion,
        timestamp: new Date().toISOString()
      };

      // Lưu log vào bảng analysis_logs
      db.run(`INSERT INTO analysis_logs (user_id, brand_name, game_type, win_rate, result) VALUES (?, ?, ?, ?, ?)`,
        [user.id, brandName, gameType, winRate, suggestion], (err) => {
          if (err) console.error(err);
        });

      res.json({ success: true, result: result });
    });
  };

  router.post('/analyze-game', (req, res) => analyzeHandler(req, res, 'Fish Game'));
  router.post('/analyze-special-game', (req, res) => analyzeHandler(req, res, 'Special Game'));

  return router;
};