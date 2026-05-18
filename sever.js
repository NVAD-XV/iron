require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const db = require('./db');
 // hoặc đúng tên file
const app = express();
app.set('trust proxy', true);  
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));

// Routes
const authRoutes = require('./routes/auth')(db);
const userRoutes = require('./routes/users')(db);
const gameRoutes = require('./routes/game')(db);
const tokenRoutes = require('./routes/token')(db);

app.use('/api', authRoutes);      // /api/login, /api/register
app.use('/api/users', userRoutes); // /api/users/* (admin)
app.use('/api', gameRoutes);       // /api/user-info, /api/analyze-game,...
app.use('/api', tokenRoutes);       // /api/deduct-token, /api/add-token
// Mặc định
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'login.html'));
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running at http://localhost:${PORT}`));