const config = require('./config/env');
const redis = require('./config/redis');


require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const app = express();
const PORT = process.env.PORT || 5000;

const productRoutes = require('./routes/productRoutes');
const authRoutes = require('./routes/authRoutes');

// Middleware
app.use(cors());
app.use(express.json());

app.get('/health', async (req, res) => {
  try {
    await redis.set('health', 'ok', 'EX', 60);
    const value = await redis.get('health');

    res.json({
      redis: value,
      status: 'healthy'
    });
  } catch (err) {
    res.status(500).json({
      redis: 'down',
      error: err.message
    });
  }
});



// Routes
app.use('/api/products', productRoutes);
app.use('/api/auth', authRoutes);
app.get('/', (req, res) => {
  res.send('Luxury E-commerce API is running');
});

// Database Connection
mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log('MongoDB connection established'))
  .catch((err) => console.error('MongoDB connection error:', err));

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
