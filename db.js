const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const bcrypt = require('bcrypt');

const db = new sqlite3.Database(path.join(__dirname, 'database.sqlite'));

db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      phone TEXT,
      password_hash TEXT NOT NULL,
      role TEXT DEFAULT 'user',
      status TEXT DEFAULT 'active',
      name TEXT,
      email TEXT,
      assigned_brand TEXT,
      is_vip INTEGER DEFAULT 0,
      coins INTEGER DEFAULT 0,
      token INTEGER DEFAULT 0,
      total_deposit INTEGER DEFAULT 0,
      registration_ip TEXT,
      last_ip TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `, (err) => {
    if (err) console.error('Lỗi tạo bảng users:', err.message);
    else {
      db.all("PRAGMA table_info(users)", (err, columns) => {
        if (err) return;
        const columnNames = columns.map(c => c.name);
        const requiredColumns = ['password_hash', 'phone', 'role', 'status', 'name', 'email', 'assigned_brand', 'is_vip', 'coins', 'token', 'total_deposit', 'created_at', 'updated_at', 'registration_ip', 'last_ip'];
        requiredColumns.forEach(col => {
          if (!columnNames.includes(col)) {
            let colDef = '';
            switch(col) {
              case 'password_hash': colDef = 'TEXT NOT NULL DEFAULT ""'; break;
              case 'phone': colDef = 'TEXT'; break;
              case 'role': colDef = 'TEXT DEFAULT "user"'; break;
              case 'status': colDef = 'TEXT DEFAULT "active"'; break;
              case 'name': colDef = 'TEXT'; break;
              case 'email': colDef = 'TEXT'; break;
              case 'assigned_brand': colDef = 'TEXT'; break;
              case 'is_vip': colDef = 'INTEGER DEFAULT 0'; break;
              case 'coins': colDef = 'INTEGER DEFAULT 0'; break;
              case 'token': colDef = 'INTEGER DEFAULT 0'; break;
              case 'total_deposit': colDef = 'INTEGER DEFAULT 0'; break;
              case 'created_at': colDef = 'DATETIME DEFAULT CURRENT_TIMESTAMP'; break;
              case 'updated_at': colDef = 'DATETIME DEFAULT CURRENT_TIMESTAMP'; break;
              case 'registration_ip': colDef = 'TEXT'; break;
              case 'last_ip': colDef = 'TEXT'; break;
              default: colDef = 'TEXT';
            }
            db.run(`ALTER TABLE users ADD COLUMN ${col} ${colDef}`, (err2) => {
              if (err2) console.error(`Không thể thêm cột ${col}:`, err2.message);
              else console.log(`Đã thêm cột ${col}`);
            });
          }
        });
      });
    }
  });

  // Tạo tài khoản mặc định (giữ nguyên)
  const adminHash = bcrypt.hashSync('jacky9999', 10);
  db.run(`INSERT OR IGNORE INTO users (username, password_hash, role, status, name) VALUES (?, ?, 'admin', 'active', 'Administrator')`, ['adminjacky', adminHash]);
  const superHash = bcrypt.hashSync('jacky9999', 10);
  db.run(`INSERT OR IGNORE INTO users (username, password_hash, role, status, name) VALUES (?, ?, 'superadmin', 'active', 'Super Admin')`, ['jackyquanly', superHash]);
});

module.exports = db;