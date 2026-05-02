const express = require('express');
const { body, query } = require('express-validator');
const router  = express.Router();

const {
  createOrder,
  getOrders,
  getOrder,
  cancelOrder,
  getDailySummary,
} = require('../controllers/orderController');

const { protect, authorize } = require('../middleware/auth');
const validate               = require('../middleware/validate');

const createOrderRules = [
  body('items')
    .isArray({ min: 1 })
    .withMessage('Order must have at least one item'),
  body('items.*.productId')
    .notEmpty()
    .withMessage('Each item must have a productId'),
  body('items.*.quantity')
    .isInt({ min: 1 })
    .withMessage('Each item quantity must be at least 1'),
  body('paymentMethod')
    .optional()
    .isIn(['cash', 'card', 'upi', 'other'])
    .withMessage('Invalid payment method'),
  body('discount')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Discount cannot be negative'),
];

router.use(protect);

// Special routes first
router.get('/summary/daily', authorize('admin', 'manager'), getDailySummary);

router
  .route('/')
  .post(createOrderRules, validate, createOrder)
  .get(authorize('admin', 'manager'), getOrders);

router.get('/:id', getOrder);
router.patch('/:id/cancel', authorize('admin', 'manager'), cancelOrder);

module.exports = router;
