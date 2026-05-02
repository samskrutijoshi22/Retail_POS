const mongoose = require('mongoose');

const orderItemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: [1, 'Quantity must be at least 1'],
    },
    unitPrice: {
      type: Number,
      required: true,          // snapshot of price at time of sale
    },
    subtotal: {
      type: Number,
      required: true,          // unitPrice × quantity
    },
  },
  { _id: true }               // keep sub-doc IDs for easy reference
);

module.exports = mongoose.model('OrderItem', orderItemSchema);