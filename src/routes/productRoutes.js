const express  = require('express');
const { body, query } = require('express-validator');
const router   = express.Router();

const {
  createProduct,
  getProducts,
  getProduct,
  updateProduct,
  deleteProduct,
  updateStock,
  getLowStockProducts,
} = require('../controllers/productController');

const { protect, authorize } = require('../middleware/auth');
const validate               = require('../middleware/validate');

// ── Validation rules ───────────────────────────────────────────────────────
const createRules = [
  body('name').trim().notEmpty().withMessage('Product name is required'),
  body('sku').trim().notEmpty().withMessage('SKU is required'),
  body('price')
    .isFloat({ min: 0 })
    .withMessage('Price must be a non-negative number'),
  body('category').trim().notEmpty().withMessage('Category is required'),
  body('initialStock')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Initial stock must be a non-negative integer'),
];

const updateRules = [
  body('price')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Price must be a non-negative number'),
];

const stockRules = [
  body('quantity')
    .isInt({ min: 0 })
    .withMessage('Quantity must be a non-negative integer'),
];

const listRules = [
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be >= 1'),
  query('limit').optional().isInt({ min: 1 }).withMessage('Limit must be >= 1'),
  query('minPrice').optional().isFloat({ min: 0 }).withMessage('minPrice must be >= 0'),
  query('maxPrice').optional().isFloat({ min: 0 }).withMessage('maxPrice must be >= 0'),
];

// ── All routes require login ───────────────────────────────────────────────
router.use(protect);

// ── Special routes first (before /:id to avoid conflicts) ─────────────────
router.get(
  '/inventory/low-stock',
  authorize('admin', 'manager'),
  getLowStockProducts
);

// ── CRUD ───────────────────────────────────────────────────────────────────
router
  .route('/')
  .get(listRules, validate, getProducts)
  .post(authorize('admin', 'manager'), createRules, validate, createProduct);

router
  .route('/:id')
  .get(getProduct)
  .put(authorize('admin', 'manager'), updateRules, validate, updateProduct)
  .delete(authorize('admin'), deleteProduct);

router.patch(
  '/:id/stock',
  authorize('admin', 'manager'),
  stockRules,
  validate,
  updateStock
);

module.exports = router;