const express = require('express');
const {
  createOrder,
  getMyOrders,
  getOrderById,
  cancelMyOrder,
  getAllOrders,
  updateOrderStatus,
} = require('../controllers/orderController');
const { verifyToken, isAdmin } = require('../middleware/auth');

const router = express.Router();

router.use(verifyToken);

// Customer routes
router.post('/', createOrder);
router.get('/my', getMyOrders);
router.patch('/:id/cancel', cancelMyOrder);

// Admin & Super Admin routes
router.get('/', isAdmin, getAllOrders);
router.patch('/:id/status', isAdmin, updateOrderStatus);

// Shared (owner or admin)
router.get('/:id', getOrderById);

module.exports = router;
