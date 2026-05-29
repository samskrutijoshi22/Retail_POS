// src/routes/orderRoutes.js
// ── Place this in your backend: src/routes/orderRoutes.js

const express = require('express');
const { body } = require('express-validator');
const router  = express.Router();

const {
  createOrder,
  getOrders,
  getOrderById,
  getOrderStats,
} = require('../controllers/orderController');

const { protect, authorize } = require('../middleware/auth');
const validate               = require('../middleware/validate');

// ── Validation rules ───────────────────────────────────────────────────────
const createOrderRules = [
  body('items')
    .isArray({ min: 1 })
    .withMessage('Order must contain at least one item.'),
  body('items.*.product')
    .notEmpty()
    .withMessage('Each item must have a product ID.'),
  body('items.*.quantity')
    .isInt({ min: 1 })
    .withMessage('Quantity must be at least 1.'),
  body('items.*.unitPrice')
    .isFloat({ min: 0 })
    .withMessage('Unit price must be non-negative.'),
  body('items.*.subtotal')
    .isFloat({ min: 0 })
    .withMessage('Subtotal must be non-negative.'),
  body('totalAmount')
    .isFloat({ min: 0 })
    .withMessage('Total amount must be non-negative.'),
  body('finalAmount')
    .isFloat({ min: 0 })
    .withMessage('Final amount must be non-negative.'),
  body('paymentMethod')
    .optional()
    .isIn(['cash', 'card', 'upi', 'other'])
    .withMessage('Invalid payment method.'),
];

// ── All routes require authentication ─────────────────────────────────────
router.use(protect);

// Stats — must come before /:id to avoid route conflict
router.get('/stats/summary', authorize('admin', 'manager'), getOrderStats);

router
  .route('/')
  .get(authorize('admin', 'manager', 'cashier'), getOrders)
  .post(createOrderRules, validate, createOrder);

router.get('/:id', getOrderById);

module.exports = router;