const fs = require('fs');
const path = require('path');

const allGames = require('../data/allGames.json');
const gamesDir = path.join(__dirname, '../data/games');
if (!fs.existsSync(gamesDir)) fs.mkdirSync(gamesDir, { recursive: true });

allGames.forEach(item => {
    const filePath = path.join(gamesDir, `${item.lobbyId}.json`);
    fs.writeFileSync(filePath, JSON.stringify(item.games, null, 2));
    console.log(`Đã tạo ${item.lobbyId}.json với ${item.games.length} games`);
});