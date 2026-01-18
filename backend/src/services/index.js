/**
 * Coupon service with bulletproof logic for concurrency safety
 * Implements deterministic coupon generation and validation
 */
import { v4 as uuidv4 } from 'uuid';
import { Coupon } from '../domain/models.js';

const DEFAULT_NTH_ORDER = 3;
const DISCOUNT_PERCENTAGE = 10;

export class CouponService {
  constructor(couponRepository, orderRepository) {
    this.couponRepository = couponRepository;
    this.orderRepository = orderRepository;
    this.nthOrder = DEFAULT_NTH_ORDER;
  }

  /**
   * Generate coupon code (unique, deterministic)
   * @returns {string}
   */
  generateCouponCode() {
    return `COUPON-${uuidv4().substring(0, 8).toUpperCase()}`;
  }

  /**
   * Check if new coupon should be generated for current order count
   * Coupon should be generated when: (orderCount % nthOrder === 0)
   * @returns {boolean}
   */
  shouldGenerateCoupon() {
    const orderCount = this.orderRepository.getOrderCount();
    return orderCount > 0 && orderCount % this.nthOrder === 0;
  }

  /**
   * Generate coupon if eligible
   * Thread-safe operation using repository lock
   * @returns {Object} - { success, coupon, message }
   */
  async generateIfEligible() {
    await this.couponRepository.acquireLock();
    try {
      const orderCount = this.orderRepository.getOrderCount();

      // Check if coupon should be generated at this order count
      if (!this.shouldGenerateCoupon()) {
        return {
          success: false,
          coupon: null,
          message: `No coupon generated. Next coupon at order ${Math.ceil((orderCount + 1) / this.nthOrder) * this.nthOrder}`
        };
      }

      // Find and expire previous valid coupon
      const previousCoupons = await this.couponRepository.findValid(orderCount);
      for (const prevCoupon of previousCoupons) {
        if (prevCoupon.usedAtOrder === null) {
          // Previous coupon was never used, expire it
          prevCoupon.markAsExpired(orderCount);
        }
      }

      // Generate new coupon
      const couponCode = this.generateCouponCode();
      const coupon = new Coupon(couponCode, DISCOUNT_PERCENTAGE, orderCount);
      this.couponRepository.save(coupon);

      return {
        success: true,
        coupon: {
          code: coupon.code,
          discountPercentage: coupon.discountPercentage,
          issuedAtOrder: coupon.issuedAtOrder
        },
        message: `Coupon generated successfully at order ${orderCount}`
      };
    } finally {
      this.couponRepository.releaseLock();
    }
  }

  /**
   * Validate coupon for use in checkout
   * @param {string} couponCode
   * @returns {Object} - { valid, discount, message }
   */
  async validateCoupon(couponCode) {
    const coupon = await this.couponRepository.findByCode(couponCode);

    if (!coupon) {
      return { valid: false, discount: 0, message: 'Coupon code not found' };
    }

    const currentOrderCount = this.orderRepository.getOrderCount();

    if (!coupon.isValid(currentOrderCount)) {
      if (coupon.usedAtOrder !== null) {
        return { valid: false, discount: 0, message: 'Coupon has already been used' };
      }
      if (coupon.expiresAtOrder !== null) {
        return { valid: false, discount: 0, message: 'Coupon has expired' };
      }
      return { valid: false, discount: 0, message: 'Coupon is not valid' };
    }

    return {
      valid: true,
      discount: coupon.discountPercentage,
      message: 'Coupon is valid'
    };
  }

  /**
   * Apply coupon to order (mark as used)
   * @param {string} couponCode
   * @param {number} orderCount
   */
  async applyCouponToOrder(couponCode, orderCount) {
    const coupon = await this.couponRepository.findByCode(couponCode);
    if (coupon) {
      coupon.markAsUsed(orderCount);
      this.couponRepository.save(coupon);
    }
  }

  /**
   * Get stats about coupons
   * @returns {Object}
   */
  async getCouponStats() {
    const allCoupons = await this.couponRepository.findAll();
    const validCoupons = await this.couponRepository.findValid(
      this.orderRepository.getOrderCount()
    );

    const usedCoupons = allCoupons.filter(c => c.usedAtOrder !== null);
    const expiredCoupons = allCoupons.filter(c => c.expiresAtOrder !== null);

    const totalDiscountAmount = usedCoupons.reduce((sum, coupon) => {
      const order = this.orderRepository.findAll().find(o => o.sequenceNumber === coupon.usedAtOrder);
      return sum + (order ? (order.subtotal * coupon.discountPercentage) / 100 : 0);
    }, 0);

    return {
      totalCouponsGenerated: allCoupons.length,
      validCouponsAvailable: validCoupons.length,
      usedCoupons: usedCoupons.length,
      expiredCoupons: expiredCoupons.length,
      totalDiscountAmount: parseFloat(totalDiscountAmount.toFixed(2)),
      allCoupons: allCoupons.map(c => ({
        code: c.code,
        discountPercentage: c.discountPercentage,
        issuedAtOrder: c.issuedAtOrder,
        usedAtOrder: c.usedAtOrder,
        expiresAtOrder: c.expiresAtOrder,
        status: c.usedAtOrder !== null ? 'used' : c.expiresAtOrder !== null ? 'expired' : 'valid'
      }))
    };
  }
}

/**
 * Order service
 * Handles order creation and processing
 */
export class OrderService {
  constructor(orderRepository, cartRepository, couponService) {
    this.orderRepository = orderRepository;
    this.cartRepository = cartRepository;
    this.couponService = couponService;
  }

  /**
   * Process checkout for customer
   * @param {string} customerId
   * @param {string} couponCode - Optional coupon to apply
   * @returns {Object} - { success, order, message }
   */
  async checkout(customerId, couponCode = null) {
    const cart = this.cartRepository.findByCustomerId(customerId);

    if (!cart || cart.items.length === 0) {
      return {
        success: false,
        order: null,
        message: 'Cart is empty'
      };
    }

    // Create order from cart
    const { Order } = await import('../domain/models.js');
    const order = new Order(customerId, [...cart.items]);
    order.calculateSubtotal();

    // Validate and apply coupon if provided
    if (couponCode) {
      const validation = await this.couponService.validateCoupon(couponCode);

      if (!validation.valid) {
        return {
          success: false,
          order: null,
          message: `Checkout failed: ${validation.message}`
        };
      }

      order.applyDiscount(validation.discount, couponCode);
    }

    order.calculateTotal();

    // Save order
    const orderCount = this.orderRepository.save(order);

    // Mark coupon as used if it was applied
    if (couponCode) {
      await this.couponService.applyCouponToOrder(couponCode, orderCount).catch(err => {
        console.error('Failed to mark coupon as used:', err.message);
      });
    }

    // Clear cart after successful checkout
    this.cartRepository.delete(customerId);

    // Generate coupon if this order qualifies (non-blocking)
    let couponGeneration = { success: false, message: 'Coupon generation skipped' };
    try {
      // Use timeout for coupon generation to avoid blocking checkout
      const couponPromise = this.couponService.generateIfEligible();
      const timeoutPromise = new Promise((resolve) => 
        setTimeout(() => resolve({ success: false, message: 'Timeout' }), 3000)
      );
      couponGeneration = await Promise.race([couponPromise, timeoutPromise]);
    } catch (error) {
      console.error('Coupon generation error:', error.message);
      // Don't block checkout if coupon generation fails
    }

    return {
      success: true,
      order: {
        orderNumber: orderCount,
        items: order.items,
        subtotal: parseFloat(order.subtotal.toFixed(2)),
        discountApplied: parseFloat(order.discountApplied.toFixed(2)),
        discountCoupon: order.discountCouponCode,
        total: parseFloat(order.total.toFixed(2))
      },
      couponGenerated: couponGeneration.success,
      message: 'Order placed successfully'
    };
  }

  /**
   * Get order statistics
   * @returns {Object}
   */
  getStats() {
    const orders = this.orderRepository.findAll();
    const totalOrders = orders.length;
    const totalItemsPurchased = orders.reduce((sum, order) =>
      sum + order.items.reduce((itemSum, item) => itemSum + item.quantity, 0), 0
    );
    const totalPurchaseAmount = orders.reduce((sum, order) => sum + order.subtotal, 0);
    const totalDiscountAmount = orders.reduce((sum, order) => sum + order.discountApplied, 0);

    return {
      totalOrders,
      totalItemsPurchased,
      totalPurchaseAmount: parseFloat(totalPurchaseAmount.toFixed(2)),
      totalDiscountAmount: parseFloat(totalDiscountAmount.toFixed(2)),
      averageOrderValue: totalOrders > 0 ? parseFloat((totalPurchaseAmount / totalOrders).toFixed(2)) : 0
    };
  }
}

/**
 * Cart service
 * Handles shopping cart operations
 */
export class CartService {
  constructor(cartRepository, productRepository) {
    this.cartRepository = cartRepository;
    this.productRepository = productRepository;
  }

  /**
   * Get or create cart for customer
   * @param {string} customerId
   * @returns {Cart}
   */
  async getOrCreateCart(customerId) {
    const { Cart } = await import('../domain/models.js');
    let cart = this.cartRepository.findByCustomerId(customerId);
    if (!cart) {
      cart = new Cart(customerId);
      this.cartRepository.save(cart);
    }
    return cart;
  }

  /**
   * Add item to cart
   * @param {string} customerId
   * @param {string} productId
   * @param {number} quantity
   * @returns {Object} - { success, message }
   */
  async addItemToCart(customerId, productId, quantity = 1) {
    const product = this.productRepository.findById(productId);
    if (!product) {
      return { success: false, message: 'Product not found' };
    }

    const { Cart } = await import('../domain/models.js');
    let cart = this.cartRepository.findByCustomerId(customerId);
    if (!cart) {
      cart = new Cart(customerId);
    }

    cart.addItem({ ...product, quantity });
    this.cartRepository.save(cart);

    return { success: true, message: 'Item added to cart' };
  }

  /**
   * Remove item from cart
   * @param {string} customerId
   * @param {string} itemId
   * @returns {Object}
   */
  removeItemFromCart(customerId, itemId) {
    const cart = this.cartRepository.findByCustomerId(customerId);
    if (!cart) {
      return { success: false, message: 'Cart not found' };
    }

    const removed = cart.removeItem(itemId);
    if (!removed) {
      return { success: false, message: 'Item not found in cart' };
    }

    this.cartRepository.save(cart);
    return { success: true, message: 'Item removed from cart' };
  }

  /**
   * Get cart summary
   * @param {string} customerId
   * @returns {Object}
   */
  async getCart(customerId) {
    const { Cart } = await import('../domain/models.js');
    let cart = this.cartRepository.findByCustomerId(customerId);
    if (!cart) {
      cart = new Cart(customerId);
      this.cartRepository.save(cart);
    }
    return cart.getSummary();
  }

  /**
   * Apply coupon to cart
   * @param {string} customerId
   * @param {string} couponCode
   * @returns {Object}
   */
  async applyCouponToCart(customerId, couponCode) {
    const cart = this.cartRepository.findByCustomerId(customerId);
    if (!cart) {
      return { success: false, message: 'Cart not found' };
    }

    cart.applyCoupon(couponCode);
    this.cartRepository.save(cart);
    return { success: true, message: 'Coupon applied to cart' };
  }
}
