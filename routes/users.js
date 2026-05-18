const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');

// Hàm lấy IP client
const { getClientIp } = require('./auth');
module.exports = (db) => {
  const router = require('express').Router();
  const auth = require('./auth')(db);

  router.use(auth.verifyToken);
  router.use(auth.requireAdmin);

  // GET /api/users - thêm registration_ip, last_ip
  router.get('/', (req, res) => {
    let { page = 1, limit = 50, search = '', status = '', role = '' } = req.query;
    page = parseInt(page);
    limit = parseInt(limit);
    const offset = (page - 1) * limit;
    let where = '1=1';
    const params = [];
    if (search) {
      where += ` AND (username LIKE ? OR name LIKE ? OR email LIKE ? OR phone LIKE ?)`;
      const like = `%${search}%`;
      params.push(like, like, like, like);
    }
    if (status) {
      where += ` AND status = ?`;
      params.push(status);
    }
    if (role) {
      if (role === 'vip') where += ` AND is_vip = 1`;
      else if (role === 'admin') where += ` AND role IN ('admin','superadmin')`;
      else if (role === 'user') where += ` AND role = 'user' AND is_vip = 0`;
    }
    const countSql = `SELECT COUNT(*) as total FROM users WHERE ${where}`;
    db.get(countSql, params, (err, countRow) => {
      if (err) return res.status(500).json({ error: err.message });
      const total = countRow.total;
      const sql = `SELECT id, username, name, email, phone, assigned_brand, status, role, is_vip, coins, token, total_deposit,
                          registration_ip, last_ip,
                          datetime(created_at, 'localtime') as created
                   FROM users WHERE ${where} ORDER BY id DESC LIMIT ? OFFSET ?`;
      params.push(limit, offset);
      db.all(sql, params, (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ data: rows, total, page, totalPages: Math.ceil(total / limit), limit });
      });
    });
  });

  // GET /api/users/stats (giữ nguyên)
  router.get('/stats', (req, res) => {
    db.get(`SELECT COUNT(*) as total,
                   SUM(CASE WHEN status='active' THEN 1 ELSE 0 END) as active,
                   SUM(CASE WHEN status='banned' THEN 1 ELSE 0 END) as banned,
                   SUM(CASE WHEN status='pending' THEN 1 ELSE 0 END) as pending,
                   SUM(CASE WHEN is_vip=1 THEN 1 ELSE 0 END) as vip,
                   SUM(coins) as totalCoins,
                   SUM(CASE WHEN date(created_at)=date('now','localtime') THEN 1 ELSE 0 END) as regToday
            FROM users`, (err, row) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json(row);
    });
  });

  // GET /api/users/:id - thêm IP
  router.get('/:id', (req, res) => {
    const id = req.params.id;
    db.get(`SELECT id, username, name, email, phone, assigned_brand, status, role, is_vip, coins, token, total_deposit,
                   registration_ip, last_ip,
                   datetime(created_at, 'localtime') as created FROM users WHERE id = ?`, [id], (err, row) => {
      if (err) return res.status(500).json({ error: err.message });
      if (!row) return res.status(404).json({ error: 'User not found' });
      res.json(row);
    });
  });

  // POST /api/users - thêm registration_ip (lấy từ IP của admin tạo)
  router.post('/', (req, res) => {
    const { username, name, email, phone, password, assigned_brand, status, role, coins, token, total_deposit } = req.body;
    if (!username || !password) return res.status(400).json({ error: 'Username and password required' });
    const hashed = bcrypt.hashSync(password, 10);
    const is_vip = (role === 'vip') ? 1 : 0;
    const finalRole = (role === 'vip' || role === 'user') ? 'user' : role;
    const registration_ip = getClientIp(req); // IP của admin đang tạo user
    db.run(`INSERT INTO users (username, name, email, phone, password_hash, assigned_brand, status, role, is_vip, coins, token, total_deposit, registration_ip)
            VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [username, name, email, phone, hashed, assigned_brand, status, finalRole, is_vip, coins||0, token||0, total_deposit||0, registration_ip],
      function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ id: this.lastID, message: 'Created' });
      });
  });

  // PUT /api/users/:id (không sửa IP)
  router.put('/:id', (req, res) => {
    const id = req.params.id;
    const { username, name, email, phone, password, assigned_brand, status, role, coins, token, total_deposit } = req.body;
    const is_vip = (role === 'vip') ? 1 : 0;
    const finalRole = (role === 'vip' || role === 'user') ? 'user' : role;
    let sql = `UPDATE users SET username=?, name=?, email=?, phone=?, assigned_brand=?, status=?, role=?, is_vip=?, coins=?, token=?, total_deposit=?, updated_at=CURRENT_TIMESTAMP`;
    const params = [username, name, email, phone, assigned_brand, status, finalRole, is_vip, coins, token, total_deposit];
    if (password && password.trim()) {
      sql += `, password_hash=?`;
      params.push(bcrypt.hashSync(password, 10));
    }
    sql += ` WHERE id=?`;
    params.push(id);
    db.run(sql, params, function(err) {
      if (err) return res.status(500).json({ error: err.message });
      if (this.changes === 0) return res.status(404).json({ error: 'User not found' });
      res.json({ message: 'Updated' });
    });
  });

  // DELETE /api/users/:id (giữ nguyên)
  router.delete('/:id', (req, res) => {
    db.run(`DELETE FROM users WHERE id = ?`, [req.params.id], function(err) {
      if (err) return res.status(500).json({ error: err.message });
      if (this.changes === 0) return res.status(404).json({ error: 'User not found' });
      res.json({ message: 'Deleted' });
    });
  });

  // POST /api/users/:id/topup (giữ nguyên)
  router.post('/:id/topup', (req, res) => {
    const id = req.params.id;
    const { add_coins, add_token, add_deposit, note } = req.body;
    db.get(`SELECT coins, token, total_deposit FROM users WHERE id = ?`, [id], (err, row) => {
      if (err || !row) return res.status(404).json({ error: 'User not found' });
      const newCoins = (row.coins||0) + (add_coins||0);
      const newToken = (row.token||0) + (add_token||0);
      const newDeposit = (row.total_deposit||0) + (add_deposit||0);
      db.run(`UPDATE users SET coins=?, token=?, total_deposit=?, updated_at=CURRENT_TIMESTAMP WHERE id=?`,
        [newCoins, newToken, newDeposit, id], (err2) => {
          if (err2) return res.status(500).json({ error: err2.message });
          res.json({ message: 'Topup success', newCoins, newToken, newDeposit });
        });
    });
  });

  // GET /api/users/export/csv - thêm IP vào file xuất
  router.get('/export/csv', (req, res) => {
    let { search = '', status = '', role = '' } = req.query;
    let where = '1=1';
    const params = [];
    if (search) {
      where += ` AND (username LIKE ? OR name LIKE ? OR email LIKE ? OR phone LIKE ?)`;
      const like = `%${search}%`;
      params.push(like, like, like, like);
    }
    if (status) { where += ` AND status = ?`; params.push(status); }
    if (role) {
      if (role === 'vip') where += ` AND is_vip = 1`;
      else if (role === 'admin') where += ` AND role IN ('admin','superadmin')`;
      else if (role === 'user') where += ` AND role = 'user' AND is_vip = 0`;
    }
    const sql = `SELECT username, name, email, phone, assigned_brand, status, role, coins, token, total_deposit, created_at, registration_ip, last_ip FROM users WHERE ${where} ORDER BY id DESC`;
    db.all(sql, params, (err, rows) => {
      if (err) return res.status(500).json({ error: err.message });
      const fields = ['username','name','email','phone','assigned_brand','status','role','coins','token','total_deposit','created_at','registration_ip','last_ip'];
      const csvRows = [fields.join(',')];
      for (const row of rows) {
        const values = fields.map(f => {
          let val = row[f] === null ? '' : row[f];
          if (typeof val === 'string' && (val.includes(',') || val.includes('"'))) val = `"${val.replace(/"/g, '""')}"`;
          return val;
        });
        csvRows.push(values.join(','));
      }
      res.header('Content-Type', 'text/csv');
      res.attachment(`users_${new Date().toISOString().slice(0,19)}.csv`);
      res.send(csvRows.join('\n'));
    });
  });

  return router;
};