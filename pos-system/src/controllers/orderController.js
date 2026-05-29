const mongoose  = require('mongoose');
const Order     = require('../models/Order');
const Inventory = require('../models/Inventory');
const Product   = require('../models/Product');

// ── @route  POST /api/orders ───────────────────────────────────────────────
// ── @access Private | all roles (cashier, manager, admin)
const createOrder = async (req, res, next) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { items, totalAmount, discount = 0, finalAmount, paymentMethod = 'cash', note } = req.body;

    if (!items || !items.length) {
      return res.status(400).json({ success: false, message: 'Order must have at least one item.' });
    }

    // ── Step 1: Validate all products exist and have sufficient stock ──────
    const productIds = items.map((i) => i.product);

    const inventories = await Inventory.find({
      product: { $in: productIds },
    }).session(session);

    const inventoryMap = {};
    inventories.forEach((inv) => {
      inventoryMap[inv.product.toString()] = inv;
    });

    for (const item of items) {
      const inv = inventoryMap[item.product];
      if (!inv) {
        await session.abortTransaction();
        return res.status(400).json({
          success: false,
          message: `Inventory record not found for product: ${item.product}`,
        });
      }
      if (inv.quantity < item.quantity) {
        await session.abortTransaction();
        // Fetch product name for a clear error message
        const product = await Product.findById(item.product).select('name');
        return res.status(400).json({
          success: false,
          message: `Insufficient stock for "${product?.name}". Available: ${inv.quantity}, Requested: ${item.quantity}`,
        });
      }
    }

    // ── Step 2: Deduct stock atomically ────────────────────────────────────
    for (const item of items) {
      await Inventory.findOneAndUpdate(
        { product: item.product },
        {
          $inc: { quantity: -item.quantity },
          lastUpdatedBy: req.user._id,
        },
        { session, new: true }
      );
    }

    // ── Step 3: Create the order ───────────────────────────────────────────
    const [order] = await Order.create(
      [
        {
          cashier:       req.user._id,
          items,
          totalAmount,
          discount,
          finalAmount,
          paymentMethod,
          note,
        },
      ],
      { session }
    );

    await session.commitTransaction();

    // Populate for response
    const populated = await Order.findById(order._id)
      .populate('cashier', 'name email role')
      .populate('items.product', 'name sku price');

    res.status(201).json({ success: true, data: populated });
  } catch (err) {
    await session.abortTransaction();
    next(err);
  } finally {
    session.endSession();
  }
};

// ── @route  GET /api/orders ────────────────────────────────────────────────
// ── @access Private | manager, admin
const getOrders = async (req, res, next) => {
  try {
    const page  = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(50, parseInt(req.query.limit) || 20);
    const skip  = (page - 1) * limit;

    const filter = {};
    if (req.query.status)        filter.status        = req.query.status;
    if (req.query.paymentMethod) filter.paymentMethod = req.query.paymentMethod;

    // Cashiers can only see their own orders
    if (req.user.role === 'cashier') {
      filter.cashier = req.user._id;
    }

    const [orders, total] = await Promise.all([
      Order.find(filter)
        .populate('cashier', 'name email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Order.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      data: orders,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        hasNext: page < Math.ceil(total / limit),
        hasPrev: page > 1,
      },
    });
  } catch (err) {
    next(err);
  }
};

// ── @route  GET /api/orders/:id ────────────────────────────────────────────
// ── @access Private | cashier (own), manager, admin
const getOrderById = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('cashier', 'name email role')
      .populate('items.product', 'name sku price category');

    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }

    // Cashier can only view their own
    if (
      req.user.role === 'cashier' &&
      order.cashier._id.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    res.status(200).json({ success: true, data: order });
  } catch (err) {
    next(err);
  }
};

// ── @route  GET /api/orders/stats/summary ─────────────────────────────────
// ── @access Private | manager, admin
// Returns dashboard stats: today revenue, total orders, top products
const getOrderStats = async (req, res, next) => {
  try {
    const now       = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekStart  = new Date(todayStart);
    weekStart.setDate(weekStart.getDate() - 6);

    // Today's stats
    const [todayStats] = await Order.aggregate([
      { $match: { createdAt: { $gte: todayStart }, status: 'completed' } },
      {
        $group: {
          _id:      null,
          revenue:  { $sum: '$finalAmount' },
          count:    { $sum: 1 },
          avgOrder: { $avg: '$finalAmount' },
        },
      },
    ]);

    // Last 7 days daily breakdown
    const dailyRevenue = await Order.aggregate([
      { $match: { createdAt: { $gte: weekStart }, status: 'completed' } },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$createdAt' },
          },
          revenue: { $sum: '$finalAmount' },
          orders:  { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    // Top 5 products by revenue
    const topProducts = await Order.aggregate([
      { $match: { status: 'completed' } },
      { $unwind: '$items' },
      {
        $group: {
          _id:      '$items.product',
          revenue:  { $sum: '$items.subtotal' },
          unitsSold:{ $sum: '$items.quantity' },
        },
      },
      { $sort: { revenue: -1 } },
      { $limit: 5 },
      {
        $lookup: {
          from:         'products',
          localField:   '_id',
          foreignField: '_id',
          as:           'product',
        },
      },
      { $unwind: '$product' },
      {
        $project: {
          _id: 0,
          productId:  '$_id',
          name:       '$product.name',
          sku:        '$product.sku',
          revenue:    1,
          unitsSold:  1,
        },
      },
    ]);

    // Payment method breakdown
    const paymentBreakdown = await Order.aggregate([
      { $match: { createdAt: { $gte: weekStart }, status: 'completed' } },
      {
        $group: {
          _id:     '$paymentMethod',
          count:   { $sum: 1 },
          revenue: { $sum: '$finalAmount' },
        },
      },
    ]);

    res.status(200).json({
      success: true,
      data: {
        today: {
          revenue:  todayStats?.revenue  ?? 0,
          orders:   todayStats?.count    ?? 0,
          avgOrder: todayStats?.avgOrder ?? 0,
        },
        dailyRevenue,
        topProducts,
        paymentBreakdown,
      },
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { createOrder, getOrders, getOrderById, getOrderStats };
