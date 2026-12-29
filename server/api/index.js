require('dotenv').config();
const app = require('../src/app');
const connectDB = require('../src/config/db');

module.exports = async (req, res) => {
  try {
    await connectDB();
    return app(req, res);
  } catch (err) {
    console.error('Database connection error in Vercel handler:', err);
    return res.status(500).json({
      success: false,
      message: 'Database connection failed. Check MONGO_URI in Vercel environment variables.',
    });
  }
};
