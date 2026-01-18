/**
 * Coupon domain model
 * Represents a discount coupon with expiry logic
 */
export class Coupon {
  constructor(code, discountPercentage, issuedAtOrder) {
    this.code = code;
    this.discountPercentage = discountPercentage;
    this.issuedAtOrder = issuedAtOrder;
    this.usedAtOrder = null;
    this.expiresAtOrder = null;
  }

  /**
   * Check if coupon is currently valid for use
   * @param {number} currentOrderCount - Current order count in system
   * @returns {boolean}
   */
  isValid(currentOrderCount) {
    // Not yet used
    if (this.usedAtOrder === null && this.expiresAtOrder === null) {
      return true;
    }
    // Already used
    if (this.usedAtOrder !== null) {
      return false;
    }
    // Expired (next Nth coupon has been generated)
    if (this.expiresAtOrder !== null && currentOrderCount >= this.expiresAtOrder) {
      return false;
    }
    return true;
  }

  /**
   * Mark coupon as used
   * @param {number} orderCount - Order number at which it was used
   */
  markAsUsed(orderCount) {
    this.usedAtOrder = orderCount;
  }

  /**
   * Mark coupon as expired (next Nth coupon generated)
   * @param {number} expiresAtOrder - Order number when it expires
   */
  markAsExpired(expiresAtOrder) {
    this.expiresAtOrder = expiresAtOrder;
  }
}

/**
 * Order domain model
 * Represents a customer order with line items
 */
export class Order {
  constructor(customerId, items = []) {
    this.customerId = customerId;
    this.items = items;
    this.subtotal = 0;
    this.discountApplied = 0;
    this.discountCouponCode = null;
    this.total = 0;
  }

  /**
   * Calculate order subtotal from items
   * @returns {number}
   */
  calculateSubtotal() {
    this.subtotal = this.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    return this.subtotal;
  }

  /**
   * Apply discount to order
   * @param {number} discountPercentage - Discount percentage
   */
  applyDiscount(discountPercentage, couponCode) {
    this.discountApplied = (this.subtotal * discountPercentage) / 100;
    this.discountCouponCode = couponCode;
  }

  /**
   * Calculate final total
   * @returns {number}
   */
  calculateTotal() {
    this.total = this.subtotal - this.discountApplied;
    return this.total;
  }
}

/**
 * Cart domain model
 * Represents a shopping cart for a customer
 */
export class Cart {
  constructor(customerId) {
    this.customerId = customerId;
    this.items = [];
    this.appliedCoupon = null;
  }

  /**
   * Add item to cart
   * @param {Object} item - Item to add { id, name, price, quantity }
   */
  addItem(item) {
    const existingItem = this.items.find(i => i.id === item.id);
    if (existingItem) {
      existingItem.quantity += item.quantity || 1;
    } else {
      this.items.push({ ...item, quantity: item.quantity || 1 });
    }
  }

  /**
   * Remove item from cart
   * @param {string} itemId - Item ID to remove
   * @returns {boolean} - True if item was removed
   */
  removeItem(itemId) {
    const initialLength = this.items.length;
    this.items = this.items.filter(item => item.id !== itemId);
    return this.items.length < initialLength;
  }

  /**
   * Apply coupon code to cart
   * @param {string} couponCode
   */
  applyCoupon(couponCode) {
    this.appliedCoupon = couponCode;
  }

  /**
   * Clear applied coupon
   */
  clearCoupon() {
    this.appliedCoupon = null;
  }

  /**
   * Get cart summary
   * @returns {Object}
   */
  getSummary() {
    const subtotal = this.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    return {
      items: this.items,
      itemCount: this.items.length,
      totalQuantity: this.items.reduce((sum, item) => sum + item.quantity, 0),
      subtotal,
      appliedCoupon: this.appliedCoupon
    };
  }
}
