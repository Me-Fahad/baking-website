const express = require('express');
const {
  getAdminOverview,
  getStoreAnalytics,
  getAllUsers,
  updateUserRole,
  deleteUser,
} = require('../controllers/adminController');
const { verifyToken, isAdmin, isSuperAdmin } = require('../middleware/auth');

const adminRouter = express.Router();
adminRouter.use(verifyToken);
adminRouter.get('/overview', isAdmin, getAdminOverview);
adminRouter.get('/analytics', isSuperAdmin, getStoreAnalytics);

const userRouter = express.Router();
userRouter.use(verifyToken, isSuperAdmin);
userRouter.get('/', getAllUsers);
userRouter.patch('/:id/role', updateUserRole);
userRouter.delete('/:id', deleteUser);

module.exports = { adminRouter, userRouter };
