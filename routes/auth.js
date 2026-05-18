const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');

// Helper lấy địa chỉ IP thực từ request (chuẩn, xử lý proxy)
function getClientIp(req) {
  // Lấy IP từ header do proxy gửi (ưu tiên theo thứ tự)
  let ip = req.headers['cf-connecting-ip'] ||    // Cloudflare
           req.headers['x-real-ip'] ||          // Nginx
           req.headers['x-forwarded-for']?.split(',').shift() ||
           req.socket.remoteAddress;
  
  // Nếu không có IP thì trả về default
  if (!ip) return '0.0.0.0';
  
  // Xử lý IPv6 loopback/localhost
  if (ip === '::1' || ip === '::ffff:127.0.0.1') ip = '127.0.0.1';
  
  // Nếu IP có dạng IPv6-mapped IPv4 (::ffff:192.168.1.1) thì lấy phần IPv4
  if (ip.startsWith('::ffff:')) ip = ip.substring(7);
  
  return ip;
}

module.exports = (db) => {
  const router = require('express').Router();

  // ========== ĐĂNG KÝ (không cần token) ==========
  const registerHandler = (req, res) => {
    // ĐÃ THÊM TRƯỜNG email
    const { username, password, phone, email } = req.body;
    if (!username || !password) {
      return res.json({ success: false, message: 'Vui lòng nhập đầy đủ thông tin' });
    }
    if (username.length < 6 || username.length > 20) {
      return res.json({ success: false, message: 'Tên đăng nhập phải từ 6-20 ký tự' });
    }
    if (password.length < 6 || password.length > 20) {
      return res.json({ success: false, message: 'Mật khẩu phải từ 6-20 ký tự' });
    }
    if (phone && phone.length > 20) {
      return res.json({ success: false, message: 'SĐT tối đa 20 số' });
    }
    // Kiểm tra email cơ bản (không bắt buộc phải có email, nhưng nếu có thì kiểm tra độ dài)
    if (email && email.length > 100) {
      return res.json({ success: false, message: 'Email quá dài' });
    }

    const hashed = bcrypt.hashSync(password, 10);
    const registrationIp = getClientIp(req);

    // THÊM cột email vào câu lệnh INSERT
    db.run(`INSERT INTO users (username, phone, email, password_hash, role, status, registration_ip) VALUES (?, ?, ?, ?, 'user', 'active', ?)`,
      [username, phone || null, email || null, hashed, registrationIp],
      function(err) {
        if (err) {
          if (err.message.includes('UNIQUE')) return res.json({ success: false, message: 'Tên đăng nhập đã tồn tại' });
          return res.json({ success: false, message: 'Lỗi database: ' + err.message });
        }
        res.json({ success: true, message: 'Đăng ký thành công! Vui lòng đăng nhập.' });
      });
  };

  router.post('/register', registerHandler);
  router.post('/register.php', registerHandler);

  // ========== ĐĂNG NHẬP (không cần token) ==========
  const loginHandler = (req, res) => {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.json({ success: false, message: 'Vui lòng nhập đầy đủ thông tin' });
    }

    db.get(`SELECT * FROM users WHERE username = ?`, [username], (err, user) => {
      if (err) return res.json({ success: false, message: 'Lỗi server' });
      if (!user) return res.json({ success: false, message: 'Sai tên đăng nhập hoặc mật khẩu' });
      if (!bcrypt.compareSync(password, user.password_hash)) {
        return res.json({ success: false, message: 'Sai tên đăng nhập hoặc mật khẩu' });
      }
      if (user.status !== 'active') {
        return res.json({ success: false, message: 'Tài khoản bị khóa hoặc chưa kích hoạt' });
      }

      const token = jwt.sign(
        { id: user.id, username: user.username, role: user.role },
        process.env.JWT_SECRET,
        { expiresIn: '8h' }
      );

      // Cập nhật last_ip khi đăng nhập thành công
      const loginIp = getClientIp(req);
      db.run(`UPDATE users SET last_ip = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`, [loginIp, user.id]);

      res.json({
        success: true,
        message: 'Đăng nhập thành công',
        userId: user.id,
        isAdmin: (user.role === 'admin' || user.role === 'superadmin'),
        isSuperAdmin: (user.role === 'superadmin'),
        token: token
      });
    });
  };

  router.post('/login', loginHandler);
  router.post('/login.php', loginHandler);

  // ========== MIDDLEWARE XÁC THỰC (dùng cho các route cần token) ==========
  const verifyToken = (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader) return res.status(401).json({ error: 'Unauthorized' });
    const token = authHeader.split(' ')[1];
    jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
      if (err) return res.status(401).json({ error: 'Invalid token' });
      req.user = decoded;
      next();
    });
  };

  const requireAdmin = (req, res, next) => {
    if (req.user && (req.user.role === 'admin' || req.user.role === 'superadmin')) {
      next();
    } else {
      res.status(403).json({ error: 'Require admin privileges' });
    }
  };

  // Gắn middleware vào router để các route khác (users.js, game.js) sử dụng
  router.verifyToken = verifyToken;
  router.requireAdmin = requireAdmin;

  return router;
};

// Export riêng hàm getClientIp để dùng chung ở các module khác (ví dụ user.js)
module.exports.getClientIp = getClientIp;