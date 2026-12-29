const express = require('express');
const {
  getProducts,
  getCategories,
  getProductByIdOrSlug,
  createProduct,
  updateProduct,
  deleteProduct,
  uploadProductImage,
} = require('../controllers/productController');
const { verifyToken, isAdmin } = require('../middleware/auth');
const { upload } = require('../middleware/upload');

const router = express.Router();

router.get('/', getProducts);
router.get('/categories', getCategories);
router.post(
  '/upload-image',
  verifyToken,
  isAdmin,
  upload.single('image'),
  uploadProductImage
);
router.get('/:idOrSlug', getProductByIdOrSlug);

// Admin & Super Admin only
router.post('/', verifyToken, isAdmin, createProduct);
router.put('/:id', verifyToken, isAdmin, updateProduct);
router.delete('/:id', verifyToken, isAdmin, deleteProduct);

module.exports = router;
