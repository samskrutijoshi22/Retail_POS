const mongoose  = require('mongoose');
const Order     = require('../models/Order');
const Product   = require('../models/Product');
const Inventory = require('../models/Inventory');

// ── @route  POST /api/orders ──────────────────────────────────────────────
// ── @access Private | all roles
// ── Atomic: order creation + inventory deduction in one transaction
const createOrder = async (req, res, next) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { items, paymentMethod = 'cash', discount = 0, note = '' } = req.body;

    // ── Step 1: Validate all products exist and are active ───────────────
    const productIds = items.map((i) => i.productId);
    const products   = await Product.find({
      _id:      { $in: productIds },
      isActive: true,
    }).session(session).lean();

    if (products.length !== productIds.length) {
      await session.abortTransaction();
      return res.status(400).json({
        success: false,
        message: 'One or more products not found or inactive.',
      });
    }

    const productMap = {};
    products.forEach((p) => { productMap[p._id.toString()] = p; });

    // ── Step 2: Validate stock for each item ─────────────────────────────
    const inventories = await Inventory.find({
      product: { $in: productIds },
    }).session(session);

    const inventoryMap = {};
    inventories.forEach((inv) => {
      inventoryMap[inv.product.toString()] = inv;
    });

    const stockErrors = [];
    for (const item of items) {
      const inv  = inventoryMap[item.productId];
      const prod = productMap[item.productId];

      if (!inv || inv.quantity < item.quantity) {
        stockErrors.push({
          product:   prod?.name || item.productId,
          requested: item.quantity,
          available: inv?.quantity ?? 0,
        });
      }
    }

    if (stockErrors.length > 0) {
      await session.abortTransaction();
      return res.status(400).json({
        success: false,
        message: 'Insufficient stock for one or more items.',
        errors:  stockErrors,
      });
    }

    // ── Step 3: Build order line items + calculate totals ─────────────────
    let totalAmount = 0;
    const orderItems = items.map((item) => {
      const product  = productMap[item.productId];
      const subtotal = product.price * item.quantity;
      totalAmount   += subtotal;

      return {
        product:   product._id,
        quantity:  item.quantity,
        unitPrice: product.price,
        subtotal,
      };
    });

    const finalAmount = Math.max(0, totalAmount - discount);

    // ── Step 4: Create the order ──────────────────────────────────────────
    const [order] = await Order.create(
      [
        {
          cashier:       req.user._id,
          items:         orderItems,
          totalAmount,
          discount,
          finalAmount,
          paymentMethod,
          note,
        },
      ],
      { session }
    );

    // ── Step 5: Decrement inventory for each item (atomic) ────────────────
    const stockUpdates = items.map((item) =>
      Inventory.findOneAndUpdate(
        { product: item.productId },
        {
          $inc:  { quantity: -item.quantity },
          $set:  { lastUpdatedBy: req.user._id },
        },
        { new: true, session, runValidators: true }
      )
    );

    await Promise.all(stockUpdates);

    // ── Step 6: Commit everything ─────────────────────────────────────────
    await session.commitTransaction();

    // Populate for response
    const populated = await Order.findById(order._id)
      .populate('cashier',       'name email role')
      .populate('items.product', 'name sku category');

    res.status(201).json({
      success: true,
      data:    populated,
    });
  } catch (err) {
    await session.abortTransaction();
    next(err);
  } finally {
    session.endSession();
  }
};

// ── @route  GET /api/orders ───────────────────────────────────────────────
// ── @access Private | manager, admin
const getOrders = async (req, res, next) => {
  try {
    const {
      page          = 1,
      limit         = 10,
      status,
      cashierId,
      startDate,
      endDate,
      paymentMethod,
    } = req.query;

    const filter = {};
    if (status)        filter.status        = status;
    if (cashierId)     filter.cashier       = cashierId;
    if (paymentMethod) filter.paymentMethod = paymentMethod;

    if (startDate || endDate) {
      filter.createdAt = {};
      if (startDate) filter.createdAt.$gte = new Date(startDate);
      if (endDate)   filter.createdAt.$lte = new Date(endDate);
    }

    const pageNum  = Math.max(1, parseInt(page));
    const limitNum = Math.min(50, Math.max(1, parseInt(limit)));
    const skip     = (pageNum - 1) * limitNum;

    const [orders, total] = await Promise.all([
      Order.find(filter)
        .populate('cashier', 'name email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      Order.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      pagination: {
        total,
        page:       pageNum,
        limit:      limitNum,
        totalPages: Math.ceil(total / limitNum),
        hasNext:    pageNum < Math.ceil(total / limitNum),
        hasPrev:    pageNum > 1,
      },
      data: orders,
    });
  } catch (err) {
    next(err);
  }
};

// ── @route  GET /api/orders/:id ───────────────────────────────────────────
// ── @access Private | cashier (own only), manager, admin
const getOrder = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('cashier',       'name email role')
      .populate('items.product', 'name sku price category');

    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }

    // Cashiers can only see their own orders
    if (
      req.user.role === 'cashier' &&
      order.cashier._id.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to view this order.',
      });
    }

    res.status(200).json({ success: true, data: order });
  } catch (err) {
    next(err);
  }
};

// ── @route  PATCH /api/orders/:id/cancel ─────────────────────────────────
// ── @access Private | manager, admin
// ── Cancels order AND restores inventory (also atomic)
const cancelOrder = async (req, res, next) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const order = await Order.findById(req.params.id).session(session);

    if (!order) {
      await session.abortTransaction();
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }

    if (order.status !== 'completed') {
      await session.abortTransaction();
      return res.status(400).json({
        success: false,
        message: `Cannot cancel an order with status '${order.status}'.`,
      });
    }

    // Restore inventory for each item
    const restoreUpdates = order.items.map((item) =>
      Inventory.findOneAndUpdate(
        { product: item.product },
        {
          $inc: { quantity: item.quantity },
          $set: { lastUpdatedBy: req.user._id },
        },
        { session }
      )
    );

    await Promise.all(restoreUpdates);

    order.status = 'cancelled';
    await order.save({ session });

    await session.commitTransaction();

    res.status(200).json({
      success: true,
      message: `Order ${order.orderNumber} cancelled. Inventory restored.`,
      data:    order,
    });
  } catch (err) {
    await session.abortTransaction();
    next(err);
  } finally {
    session.endSession();
  }
};

// ── @route  GET /api/orders/summary/daily ────────────────────────────────
// ── @access Private | manager, admin
const getDailySummary = async (req, res, next) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);

    const summary = await Order.aggregate([
      {
        $match: {
          createdAt: { $gte: today, $lt: tomorrow },
          status:    'completed',
        },
      },
      {
        $group: {
          _id:          null,
          totalOrders:  { $sum: 1 },
          totalRevenue: { $sum: '$finalAmount' },
          totalItems:   { $sum: { $size: '$items' } },
          avgOrderVal:  { $avg: '$finalAmount' },
          byPayment: {
            $push: {
              method: '$paymentMethod',
              amount: '$finalAmount',
            },
          },
        },
      },
      {
        $project: {
          _id:          0,
          totalOrders:  1,
          totalRevenue: { $round: ['$totalRevenue', 2] },
          totalItems:   1,
          avgOrderVal:  { $round: ['$avgOrderVal',  2] },
          byPayment:    1,
        },
      },
    ]);

    res.status(200).json({
      success: true,
      date:    today.toISOString().split('T')[0],
      data:    summary[0] || { totalOrders: 0, totalRevenue: 0, totalItems: 0 },
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { createOrder, getOrders, getOrder, cancelOrder, getDailySummary };
