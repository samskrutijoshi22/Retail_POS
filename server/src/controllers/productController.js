const Product   = require('../models/Product');
const Inventory = require('../models/Inventory');

// ── @route  POST /api/products ────────────────────────────────────────────
// ── @access Private | manager, admin
const createProduct = async (req, res, next) => {
  try {
    const { name, sku, description, price, category, initialStock = 0 } = req.body;

    // Create product
    const product = await Product.create({
      name,
      sku,
      description,
      price,
      category,
    });

    // Automatically create inventory record for this product
    const inventory = await Inventory.create({
      product:       product._id,
      quantity:      initialStock,
      lastUpdatedBy: req.user._id,
    });

    res.status(201).json({
      success: true,
      data: {
        ...product.toObject(),
        stock: inventory.quantity,
      },
    });
  } catch (err) {
    // Duplicate SKU
    if (err.code === 11000) {
      return res.status(400).json({
        success: false,
        message: `SKU '${req.body.sku}' already exists.`,
      });
    }
    next(err);
  }
};

// ── @route  GET /api/products ─────────────────────────────────────────────
// ── @access Private | all roles
// ── Query params: page, limit, search, category, minPrice, maxPrice, sortBy
const getProducts = async (req, res, next) => {
  try {
    const {
      page     = 1,
      limit    = 10,
      search,
      category,
      minPrice,
      maxPrice,
      sortBy   = 'createdAt',
      order    = 'desc',
    } = req.query;

    // ── Build filter object ──────────────────────────────────────────────
    const filter = { isActive: true };

    // Full-text search on name + description
    if (search) {
      filter.$text = { $search: search };
    }

    if (category) {
      filter.category = { $regex: category, $options: 'i' };
    }

    if (minPrice || maxPrice) {
      filter.price = {};
      if (minPrice) filter.price.$gte = Number(minPrice);
      if (maxPrice) filter.price.$lte = Number(maxPrice);
    }

    // ── Pagination math ──────────────────────────────────────────────────
    const pageNum  = Math.max(1, parseInt(page));
    const limitNum = Math.min(50, Math.max(1, parseInt(limit))); // cap at 50
    const skip     = (pageNum - 1) * limitNum;

    // ── Sort ─────────────────────────────────────────────────────────────
    const sortOrder = order === 'asc' ? 1 : -1;
    const sortObj   = search
      ? { score: { $meta: 'textScore' } }   // rank by relevance when searching
      : { [sortBy]: sortOrder };

    // ── Execute query + count in parallel ────────────────────────────────
    const [products, total] = await Promise.all([
      Product.find(filter)
        .sort(sortObj)
        .skip(skip)
        .limit(limitNum)
        .lean(),                              // plain JS objects — faster
      Product.countDocuments(filter),
    ]);

    // ── Attach stock levels ───────────────────────────────────────────────
    const productIds  = products.map((p) => p._id);
    const inventories = await Inventory.find({ product: { $in: productIds } })
      .select('product quantity')
      .lean();

    // Map productId → quantity for O(1) lookup
    const stockMap = {};
    inventories.forEach((inv) => {
      stockMap[inv.product.toString()] = inv.quantity;
    });

    const productsWithStock = products.map((p) => ({
      ...p,
      stock: stockMap[p._id.toString()] ?? 0,
    }));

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
      data: productsWithStock,
    });
  } catch (err) {
    next(err);
  }
};

// ── @route  GET /api/products/:id ─────────────────────────────────────────
// ── @access Private | all roles
const getProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id).lean();

    if (!product || !product.isActive) {
      return res.status(404).json({ success: false, message: 'Product not found.' });
    }

    // Fetch inventory
    const inventory = await Inventory.findOne({ product: product._id })
      .select('quantity lowStockThreshold')
      .lean();

    res.status(200).json({
      success: true,
      data: {
        ...product,
        stock:             inventory?.quantity ?? 0,
        lowStockThreshold: inventory?.lowStockThreshold ?? 10,
        isLowStock:        (inventory?.quantity ?? 0) <= (inventory?.lowStockThreshold ?? 10),
      },
    });
  } catch (err) {
    next(err);
  }
};

// ── @route  PUT /api/products/:id ─────────────────────────────────────────
// ── @access Private | manager, admin
const updateProduct = async (req, res, next) => {
  try {
    // Fields allowed to update — never let _id or __v through
    const { name, description, price, category, isActive } = req.body;
    const updates = {};
    if (name        !== undefined) updates.name        = name;
    if (description !== undefined) updates.description = description;
    if (price       !== undefined) updates.price       = price;
    if (category    !== undefined) updates.category    = category;
    if (isActive    !== undefined) updates.isActive    = isActive;

    const product = await Product.findByIdAndUpdate(
      req.params.id,
      updates,
      { new: true, runValidators: true }
    ).lean();

    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found.' });
    }

    const inventory = await Inventory.findOne({ product: product._id })
      .select('quantity')
      .lean();

    res.status(200).json({
      success: true,
      data: { ...product, stock: inventory?.quantity ?? 0 },
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(400).json({ success: false, message: 'SKU already exists.' });
    }
    next(err);
  }
};

// ── @route  DELETE /api/products/:id ─────────────────────────────────────
// ── @access Private | admin only
// ── Soft delete — sets isActive: false, never removes data
const deleteProduct = async (req, res, next) => {
  try {
    const product = await Product.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true }
    );

    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found.' });
    }

    res.status(200).json({
      success: true,
      message: `Product '${product.name}' has been deactivated.`,
    });
  } catch (err) {
    next(err);
  }
};

// ── @route  PATCH /api/products/:id/stock ────────────────────────────────
// ── @access Private | manager, admin
// ── Manual stock adjustment (receiving stock, corrections)
const updateStock = async (req, res, next) => {
  try {
    const { quantity, lowStockThreshold } = req.body;

    if (quantity === undefined) {
      return res.status(400).json({ success: false, message: 'quantity is required.' });
    }
    if (quantity < 0) {
      return res.status(400).json({ success: false, message: 'quantity cannot be negative.' });
    }

    const inventory = await Inventory.findOneAndUpdate(
      { product: req.params.id },
      {
        quantity,
        lastUpdatedBy: req.user._id,
        ...(lowStockThreshold !== undefined && { lowStockThreshold }),
      },
      { new: true, runValidators: true }
    ).populate('product', 'name sku');

    if (!inventory) {
      return res.status(404).json({ success: false, message: 'Inventory record not found.' });
    }

    res.status(200).json({
      success: true,
      data: inventory,
    });
  } catch (err) {
    next(err);
  }
};

// ── @route  GET /api/products/inventory/low-stock ────────────────────────
// ── @access Private | manager, admin
const getLowStockProducts = async (req, res, next) => {
  try {
    // Items where quantity <= their own lowStockThreshold
    const lowStock = await Inventory.aggregate([
      {
        $match: {
          $expr: { $lte: ['$quantity', '$lowStockThreshold'] },
        },
      },
      {
        $lookup: {
          from:         'products',
          localField:   'product',
          foreignField: '_id',
          as:           'product',
        },
      },
      { $unwind: '$product' },
      { $match: { 'product.isActive': true } },
      {
        $project: {
          _id:               1,
          quantity:          1,
          lowStockThreshold: 1,
          updatedAt:         1,
          'product._id':     1,
          'product.name':    1,
          'product.sku':     1,
          'product.category':1,
          'product.price':   1,
        },
      },
      { $sort: { quantity: 1 } },
    ]);

    res.status(200).json({
      success: true,
      count: lowStock.length,
      data:  lowStock,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  createProduct,
  getProducts,
  getProduct,
  updateProduct,
  deleteProduct,
  updateStock,
  getLowStockProducts,
};