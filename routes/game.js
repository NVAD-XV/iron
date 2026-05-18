const fs = require('fs');
const path = require('path');

// Đọc dữ liệu game từ file JSON (nếu có)
let gamesMap = {};

// Đọc nohu
const nohuPath = path.join(__dirname, '../data/allGames.json');
if (fs.existsSync(nohuPath)) {
  const nohuGames = JSON.parse(fs.readFileSync(nohuPath, 'utf8'));
  nohuGames.forEach(item => { gamesMap[item.lobbyId] = item.games; });
}

// Đọc banca (nếu có)
const bancaPath = path.join(__dirname, '../data/allGamesBanca.json');
if (fs.existsSync(bancaPath)) {
  const bancaGames = JSON.parse(fs.readFileSync(bancaPath, 'utf8'));
  bancaGames.forEach(item => { gamesMap[item.lobbyId] = item.games; });
}

console.log(`✅ Đã tải game cho ${Object.keys(gamesMap).length} lobby`);

module.exports = (db) => {
  const router = require('express').Router();
  const auth = require('./auth')(db);
  
  // Tất cả các route trong này đều yêu cầu token
  router.use(auth.verifyToken);

  // 1. Lấy thông tin user
router.get('/user-info', (req, res) => {
  const userId = req.user.id;
  db.get(`SELECT id, username, coins, token, is_vip, assigned_brand, total_deposit FROM users WHERE id = ?`, [userId], (err, user) => {
    if (err) return res.status(500).json({ success: false, message: err.message });
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    
    // Tính toán tiến trình VIP (ví dụ ngưỡng 3,000,000 VND)
    const VIP_THRESHOLD = 3000000;
    const currentDeposit = user.total_deposit || 0;
    const isVip = user.is_vip === 1;
    const progressPercent = isVip ? 100 : Math.min(100, (currentDeposit / VIP_THRESHOLD) * 100);
    
    res.json({
      success: true,
      userInfo: {
        username: user.username,
        coins_by_brand: { [user.assigned_brand || 'default']: user.coins },
        is_vip: user.is_vip,
        token_balance: user.token
      },
      vipData: {
        isVip: isVip,
        currentDeposit: currentDeposit,
        threshold: VIP_THRESHOLD,
        progressPercent: progressPercent
      }
    });
  });
});

  // 2. Trừ token phí hack
router.post('/deduct-recurring-token', (req, res) => {
    const userId = req.user.id;
    const { amount } = req.body;
    const cost = (typeof amount === 'number' && !isNaN(amount)) ? amount : 10; // ← đọc từ body
    
    db.get(`SELECT token FROM users WHERE id = ?`, [userId], (err, row) => {
        if (err || !row) return res.status(500).json({ success: false, message: 'User error' });
        if (row.token < cost) return res.status(400).json({ success: false, message: `Tài khoản không đủ token` });
        const newToken = row.token - cost;
        db.run(`UPDATE users SET token = ? WHERE id = ?`, [newToken, userId], (err2) => {
            if (err2) return res.status(500).json({ success: false, message: err2.message });
            res.json({ success: true, newCoinBalance: newToken, deducted: cost });
        });
    });
});

  // 3. Phân tích game (demo)
  router.post('/analyze-game', (req, res) => {
    res.json({ success: true, result: { game: 'Fish Game', suggestion: Math.random() > 0.5 ? 'TÀI' : 'XỈU', timestamp: new Date() } });
  });

  router.post('/analyze-special-game', (req, res) => {
    res.json({ success: true, result: { game: 'Special Game', suggestion: Math.random() > 0.5 ? 'CAO' : 'THẤP', timestamp: new Date() } });
  });

  // 4. Lấy danh sách brand (sảnh lớn) kèm tỷ lệ
router.get('/brands-with-rates', (req, res) => {
    const username = req.query.username;
    if (!username) return res.status(400).json({ success: false, message: 'Missing username' });
    
    // Hàm random số thập phân 1 chữ số trong khoảng [min, max]
    const randomPercent = (min, max) => {
        let value = Math.random() * (max - min) + min;
        return Math.round(value * 10) / 10; // làm tròn 1 chữ số
    };
    
    const brands = [
      { name: 'LK68', logo: 'lk68.gif', percentage: randomPercent(90.1, 99.9) }, // luôn > 90%
      { name: '78WIN', logo: '78win.png', percentage: randomPercent(70, 85) },
      { name: 'MM88', logo: 'mm88.png', percentage: randomPercent(70, 85) },
      { name: 'AU88', logo: 'au88.png', percentage: randomPercent(65, 85) },
      { name: 'OK8386', logo: 'ok8386.png', percentage: randomPercent(70, 85) },
      { name: 'RR88', logo: 'rr88.png', percentage: randomPercent(70, 85) },
      { name: 'XX88', logo: 'xx88.png', percentage: randomPercent(70, 85) },
      { name: 'QH88', logo: 'qh88.png', percentage: randomPercent(75, 85) },
      { name: 'F8BET', logo: 'f8bet.png', percentage: randomPercent(65, 85) },
      { name: 'SHBET', logo: 'shbet.png', percentage: randomPercent(65, 85) },
      { name: '188BET', logo: '188bet.png', percentage: randomPercent(60, 85) },
      { name: 'FLY88', logo: 'fly88.png', percentage: randomPercent(70, 85) },
      { name: 'QQ88', logo: 'qq88.png', percentage: randomPercent(70, 85) },
      { name: 'U888', logo: 'u888.png', percentage: randomPercent(70, 85) },
      { name: 'BL555', logo: 'bl555.png', percentage: randomPercent(65, 85) },
      { name: '8KBET', logo: '8kbet.png', percentage: randomPercent(75, 85) }
    ];
    res.json({ success: true, brands });
});

  // 5. Lấy danh sách lobby (sảnh con) theo category
  router.get('/lobbies', (req, res) => {
    const { category } = req.query;
    const bancaLobbies = [
      { "_id": "692068248140e638177db92d", "name": "JILI BẮN CÁ", "logo_url": "/uploads/logo-1763994445890-482927860.gif", "position": 1, "category": "banca" },
      { "_id": "692068398140e638177db930", "name": "FC BẮN CÁ", "logo_url": "/uploads/logo-1763995077765-682109860.gif", "position": 2, "category": "banca" },
      { "_id": "692068558140e638177db933", "name": "TP BẮN CÁ", "logo_url": "/uploads/logo-1763995062495-100033886.gif", "position": 3, "category": "banca" },
      { "_id": "692068698140e638177db936", "name": "JDB BẮN CÁ", "logo_url": "/uploads/logo-1763995180713-426274804.gif", "position": 4, "category": "banca" },
      { "_id": "6920688a8140e638177db939", "name": "KA BẮN CÁ", "logo_url": "/uploads/logo-1763995131245-730409877.gif", "position": 5, "category": "banca" },
      { "_id": "692068ac8140e638177db93c", "name": "CQ9 BẮN CÁ", "logo_url": "/uploads/logo-1763995155214-673185891.gif", "position": 6, "category": "banca" },
      { "_id": "692068e98140e638177db93f", "name": "FTG BẮN CÁ", "logo_url": "/uploads/logo-1763845840105-207354126.gif", "position": 7, "category": "banca" },
      { "_id": "692069048140e638177db942", "name": "SG BẮN CÁ", "logo_url": "/uploads/logo-1763995057065-325989503.gif", "position": 8, "category": "banca" },
      { "_id": "692069348140e638177db945", "name": "YL BẮN CÁ", "logo_url": "/uploads/logo-1763995147030-414751602.gif", "position": 9, "category": "banca" },
      { "_id": "692069548140e638177db948", "name": "DRS BẮN CÁ", "logo_url": "/uploads/logo-1763995164054-87630607.gif", "position": 10, "category": "banca" },
      { "_id": "692069678140e638177db94b", "name": "AW BẮN CÁ", "logo_url": "/uploads/logo-1763995140446-294279430.gif", "position": 11, "category": "banca" },
      { "_id": "692069758140e638177db94e", "name": "RSG BẮN CÁ", "logo_url": "/uploads/logo-1763995109416-216617595.gif", "position": 12, "category": "banca" },
      { "_id": "692069898140e638177db951", "name": "LUCKY 365 BẮN CÁ", "logo_url": "/uploads/logo-1763995069478-557477685.gif", "position": 13, "category": "banca" },
      { "_id": "692069968140e638177db954", "name": "RTG BẮN CÁ", "logo_url": "/uploads/logo-1763995050333-278105046.gif", "position": 14, "category": "banca" },
      { "_id": "692069a38140e638177db957", "name": "SWG BẮN CÁ", "logo_url": "/uploads/logo-1763995174120-882021338.gif", "position": 15, "category": "banca" },
      { "_id": "692069bd8140e638177db95a", "name": "FAST SPIN BẮN CÁ", "logo_url": "/uploads/logo-1763995044207-199446790.gif", "position": 16, "category": "banca" },
      { "_id": "692069ca8140e638177db95d", "name": "VA BẮN CÁ", "logo_url": "/uploads/logo-1763995169297-713643318.gif", "position": 17, "category": "banca" }
    ];
    const nohuLobbies = [
      { "_id": "69108331cbe7054e6700b146", "name": "PG GAME", "logo_url": "/uploads/logo-69108331cbe7054e6700b146.gif", "position": 0, "category": "nohu" },
      { "_id": "6910855acbe7054e6700b184", "name": "JILI ĐIỆN TỬ ", "logo_url": "/uploads/lobby-logo-6910855acbe7054e6700b184-1763476244786.gif", "position": 1, "category": "nohu" },
      { "_id": "6910a7d179d4b76064e15a39", "name": "FC ĐIỆN TỬ", "logo_url": "/uploads/lobby-logo-6910a7d179d4b76064e15a39-1763476244882.gif", "position": 2, "category": "nohu" },
      { "_id": "6911c66ddfd505431784d430", "name": "ASKEME SLOT ĐIỆN TỬ", "logo_url": "/uploads/lobby-logo-6911c66ddfd505431784d430-1763476246259.gif", "position": 3, "category": "nohu" },
      { "_id": "69131489e04c68db09480e21", "name": "SMARTSOFT ĐIỆN TỬ", "logo_url": "/uploads/lobby-logo-69131489e04c68db09480e21-1763476248615.gif", "position": 4, "category": "nohu" },
      { "_id": "6910b211853dc429ee339edb", "name": "AMEBA ĐIỆN TỬ", "logo_url": "/uploads/lobby-logo-6910b211853dc429ee339edb-1763476245094.gif", "position": 5, "category": "nohu" },
      { "_id": "6910b28c853dc429ee339ee5", "name": "AVATAR UX ĐIỆN TỬ", "logo_url": "/uploads/lobby-logo-6910b28c853dc429ee339ee5-1763476245427.gif", "position": 6, "category": "nohu" },
      { "_id": "6910b2e4853dc429ee339ee8", "name": "ACEWIN ĐIỆN TỬ", "logo_url": "/uploads/lobby-logo-6910b2e4853dc429ee339ee8-1763476245530.gif", "position": 7, "category": "nohu" },
      { "_id": "6911c549dfd505431784d417", "name": "BIGPOT ĐIỆN TỬ", "logo_url": "/uploads/lobby-logo-6911c549dfd505431784d417-1763476245632.gif", "position": 8, "category": "nohu" },
      { "_id": "6911c580dfd505431784d41b", "name": "BT GAMING ĐIỆN TỬ", "logo_url": "/uploads/lobby-logo-6911c580dfd505431784d41b-1763476245725.gif", "position": 9, "category": "nohu" },
      { "_id": "6912f6b3e04c68db09480af0", "name": "RICH88 ĐIỆN TỬ", "logo_url": "/uploads/lobby-logo-6912f6b3e04c68db09480af0-1763476248106.gif", "position": 10, "category": "nohu" },
      { "_id": "6911c5a6dfd505431784d41f", "name": "CQ9 GAMING ĐIỆN TỬ", "logo_url": "/uploads/lobby-logo-6911c5a6dfd505431784d41f-1763476245818.gif", "position": 11, "category": "nohu" },
      { "_id": "6911c5d8dfd505431784d422", "name": "DRAGOON SOFT ĐIỆN TỬ", "logo_url": "/uploads/lobby-logo-6911c5d8dfd505431784d422-1763476245933.gif", "position": 12, "category": "nohu" },
      { "_id": "6911c5f9dfd505431784d425", "name": "FAST SPIN ĐIỆN TỬ", "logo_url": "/uploads/lobby-logo-6911c5f9dfd505431784d425-1763476246035.gif", "position": 13, "category": "nohu" },
      { "_id": "6911fb23dfd505431784dc73", "name": "FUNTA GAMING ĐIỆN TỬ", "logo_url": "/uploads/lobby-logo-6911fb23dfd505431784dc73-1763476246871.gif", "position": 14, "category": "nohu" },
      { "_id": "6911c61edfd505431784d42b", "name": "GEMINI ĐIỆN TỬ", "logo_url": "/uploads/lobby-logo-6911c61edfd505431784d42b-1763476246168.gif", "position": 15, "category": "nohu" },
      { "_id": "6911c68edfd505431784d433", "name": "GAME PLAY ĐIỆN TỬ", "logo_url": "/uploads/lobby-logo-6911c68edfd505431784d433-1763476246350.gif", "position": 16, "category": "nohu" },
      { "_id": "6911ec5bdfd505431784d8cb", "name": "JDB ĐIỆN TỬ", "logo_url": "/uploads/lobby-logo-6911ec5bdfd505431784d8cb-1763476246545.gif", "position": 17, "category": "nohu" },
      { "_id": "6911ec6edfd505431784d8ce", "name": "KA GAMING ĐIỆN TỬ", "logo_url": "/uploads/lobby-logo-6911ec6edfd505431784d8ce-1763476246654.gif", "position": 18, "category": "nohu" },
      { "_id": "6911ec81dfd505431784d8d1", "name": "LUCKY 365 ĐIỆN TỬ", "logo_url": "/uploads/lobby-logo-6911ec81dfd505431784d8d1-1763476246772.gif", "position": 19, "category": "nohu" },
      { "_id": "691222c0dfd505431784e263", "name": "MEGAWING ĐIỆN TỬ", "logo_url": "/uploads/lobby-logo-691222c0dfd505431784e263-1763476247355.gif", "position": 20, "category": "nohu" },
      { "_id": "69120ea5dfd505431784dfdc", "name": "MEGA ENTERTAINMENT ĐIỆN TỬ", "logo_url": "/uploads/lobby-logo-69120ea5dfd505431784dfdc-1763476246966.gif", "position": 21, "category": "nohu" },
      { "_id": "691210c6dfd505431784e068", "name": "MASCOT GAMING ĐIỆN TỬ", "logo_url": "/uploads/lobby-logo-691210c6dfd505431784e068-1763476247057.gif", "position": 22, "category": "nohu" },
      { "_id": "691211b5dfd505431784e088", "name": "MICROGAMING ĐIỆN TỬ", "logo_url": "/uploads/lobby-logo-691211b5dfd505431784e088-1763476247162.gif", "position": 23, "category": "nohu" },
      { "_id": "6911c6cedfd505431784d439", "name": "GLODEN BAY ĐIỆN TỬ", "logo_url": "/uploads/lobby-logo-6911c6cedfd505431784d439-1763476246445.gif", "position": 24, "category": "nohu" },
      { "_id": "6910b1fd853dc429ee339ed8", "name": "TP ĐIỆN TỬ", "logo_url": "/uploads/lobby-logo-6910b1fd853dc429ee339ed8-1763476244981.gif", "position": 25, "category": "nohu" },
      { "_id": "69132a2be04c68db0948121f", "name": "YOU LIAN GAMING ĐIỆN TỬ", "logo_url": "/uploads/lobby-logo-69132a2be04c68db0948121f-1763476249554.gif", "position": 26, "category": "nohu" },
      { "_id": "69121fc9dfd505431784e203", "name": "LUCKY MONACO ĐIỆN TỬ", "logo_url": "/uploads/lobby-logo-69121fc9dfd505431784e203-1763476247252.gif", "position": 27, "category": "nohu" },
      { "_id": "6910b26c853dc429ee339ee2", "name": "BNG ĐIỆN TỬ", "logo_url": "/uploads/lobby-logo-6910b26c853dc429ee339ee2-1763476245311.gif", "position": 28, "category": "nohu" },
     // { "_id": "69131663e04c68db09480e7a", "name": "PLAYSTAR ĐIỆN TỬ", "logo_url": "/uploads/lobby-logo-69131663e04c68db09480e7a-1763476248715.gif", "position": 29, "category": "nohu" },
      { "_id": "6913179de04c68db09480eab", "name": "SAG ĐIỆN TỬ", "logo_url": "/uploads/lobby-logo-6913179de04c68db09480eab-1763476249031.gif", "position": 30, "category": "nohu" },
      { "_id": "691232e04d816b574c483256", "name": "NETENT BETTER GAMING ĐIỆN TỬ", "logo_url": "/uploads/lobby-logo-691232e04d816b574c483256-1763476247481.gif", "position": 31, "category": "nohu" },
      { "_id": "6910b234853dc429ee339ede", "name": "ASIA GAMING", "logo_url": "/uploads/lobby-logo-6910b234853dc429ee339ede-1763476245198.gif", "position": 32, "category": "nohu" },
      { "_id": "691238344d816b574c48331a", "name": "DB SLOT ĐIỆN TỬ", "logo_url": "/uploads/lobby-logo-691238344d816b574c48331a-1763476247571.gif", "position": 33, "category": "nohu" },
      { "_id": "6912f71be04c68db09480af7", "name": "RTG ĐIỆN TỬ", "logo_url": "/uploads/lobby-logo-6912f71be04c68db09480af7-1763476248292.gif", "position": 34, "category": "nohu" },
      { "_id": "69123a814d816b574c483391", "name": "PLAYGO ĐIỆN TỬ", "logo_url": "/uploads/lobby-logo-69123a814d816b574c483391-1763476247672.gif", "position": 35, "category": "nohu" },
//      { "_id": "69132535e04c68db094810fc", "name": "WAZDAN ĐIỆN TỬ", "logo_url": "/uploads/lobby-logo-69132535e04c68db094810fc-1763476249347.gif", "position": 36, "category": "nohu" },
      { "_id": "69123dae4d816b574c48342f", "name": "PP ĐIỆN TỬ", "logo_url": "/uploads/lobby-logo-69123dae4d816b574c48342f-1763476247804.gif", "position": 37, "category": "nohu" },
      { "_id": "6912f647e04c68db09480ae6", "name": "PLAYSON ĐIỆN TỬ", "logo_url": "/uploads/lobby-logo-6912f647e04c68db09480ae6-1763476247925.gif", "position": 38, "category": "nohu" },
      { "_id": "6912f67fe04c68db09480aea", "name": "RELA GAMING ĐIỆN TỬ", "logo_url": "/uploads/lobby-logo-6912f67fe04c68db09480aea-1763476248015.gif", "position": 39, "category": "nohu" },
      { "_id": "6912f6e9e04c68db09480af4", "name": "ROYAL SLOT GAMING ĐIỆN TỬ", "logo_url": "/uploads/lobby-logo-6912f6e9e04c68db09480af4-1763476248192.gif", "position": 40, "category": "nohu" },
      { "_id": "691316bfe04c68db09480e80", "name": "SPRIBE ĐIỆN TỬ", "logo_url": "/uploads/lobby-logo-691316bfe04c68db09480e80-1763476248939.gif", "position": 41, "category": "nohu" },
      { "_id": "6912ff39e04c68db09480bf9", "name": "SKYWIND", "logo_url": "/uploads/lobby-logo-6912ff39e04c68db09480bf9-1763476248388.gif", "position": 42, "category": "nohu" },
//      { "_id": "69131681e04c68db09480e7d", "name": "SPADEGAMING ĐIỆN TỬ", "logo_url": "/uploads/lobby-logo-69131681e04c68db09480e7d-1763476248834.gif", "position": 43, "category": "nohu" }, 
      { "_id": "69132216e04c68db09480fd5", "name": "VIRTUAL TECH ĐIỆN TỬ", "logo_url": "/uploads/lobby-logo-69132216e04c68db09480fd5-1763476249123.gif", "position": 44, "category": "nohu" },
      { "_id": "69132521e04c68db094810f6", "name": "WM ĐIỆN TỬ", "logo_url": "/uploads/lobby-logo-69132521e04c68db094810f6-1763476249255.gif", "position": 45, "category": "nohu" },
      { "_id": "691329fbe04c68db09481213", "name": "YELLOW BAT ĐIỆN TỬ ", "logo_url": "/uploads/lobby-logo-691329fbe04c68db09481213-1763476249459.gif", "position": 46, "category": "nohu" },
      { "_id": "6912ff78e04c68db09480bfd", "name": "UPG ĐIỆN TỬ", "logo_url": "/uploads/lobby-logo-6912ff78e04c68db09480bfd-1763476248491.gif", "position": 47, "category": "nohu" }
    ];
    let result = [];
    if (category === 'banca') result = bancaLobbies;
    else if (category === 'nohu') result = nohuLobbies;
    else result = [...bancaLobbies, ...nohuLobbies];
    res.json({ success: true, lobbies: result });
  });

  // 6. Lấy danh sách game theo lobby_id (QUAN TRỌNG)
router.get('/games-with-rates', (req, res) => {
  const lobbyId = req.query.lobby_id;
  if (!lobbyId) return res.status(400).json({ success: false, message: 'Missing lobby_id' });
  
  const games = gamesMap[lobbyId] || [];
  
  // Danh sách các game _id cần có tỷ lệ cao (>=90%)
  const highRateGameIds = ['691084bccbe7054e6700b16e']; // Có thể thêm nhiều id khác nếu cần
  
  const gamesWithRandomRate = games.map(game => {
    let winRate;
    if (highRateGameIds.includes(game._id)) {
      // Tỷ lệ từ 90% đến 99%
      winRate = Math.floor(Math.random() * 10) + 90; // 90..99
    } else {
      // Tỷ lệ từ 40% đến 99%
      winRate = Math.floor(Math.random() * 60) + 40; // 40..99
    }
    return {
      ...game,
      winRate: winRate
    };
  });
  
  res.json({ success: true, games: gamesWithRandomRate });
});

  return router;
};