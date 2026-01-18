/**
 * In-memory repository for coupons
 * Thread-safe implementation using locks for concurrent operations
 */
export class CouponRepository {
  constructor() {
    this.coupons = new Map(); // code -> Coupon
    this.isLocked = false;
    this.lockQueue = [];
  }

  /**
   * Acquire lock for thread-safe operations
   * Simulates mutex behavior in Node.js single-threaded environment
   */
  async acquireLock() {
    console.log('[Lock] Attempting to acquire lock. Current state:', { isLocked: this.isLocked, queueLength: this.lockQueue.length });
    return new Promise((resolve) => {
      if (!this.isLocked) {
        this.isLocked = true;
        console.log('[Lock] Lock acquired immediately');
        resolve();
      } else {
        console.log('[Lock] Lock busy, adding to queue');
        this.lockQueue.push(resolve);
      }
    });
  }

  /**
   * Release lock and wake up next waiter
   */
  releaseLock() {
    console.log('[Lock] Releasing lock. Queue length:', this.lockQueue.length);
    if (this.lockQueue.length > 0) {
      const nextWaiter = this.lockQueue.shift();
      console.log('[Lock] Passing lock to next waiter');
      nextWaiter();
    } else {
      this.isLocked = false;
      console.log('[Lock] Lock fully released');
    }
  }

  /**
   * Save coupon to repository
   * Note: Does not acquire lock - caller must manage locking
   * @param {Coupon} coupon
   */
  save(coupon) {
    this.coupons.set(coupon.code, coupon);
  }

  /**
   * Find coupon by code
   * @param {string} code
   * @returns {Coupon|null}
   */
  async findByCode(code) {
    return this.coupons.get(code) || null;
  }

  /**
   * Get all coupons
   * @returns {Array<Coupon>}
   */
  async findAll() {
    return Array.from(this.coupons.values());
  }

  /**
   * Get valid (unused, not expired) coupons
   * @param {number} currentOrderCount
   * @returns {Array<Coupon>}
   */
  async findValid(currentOrderCount) {
    return Array.from(this.coupons.values()).filter(coupon =>
      coupon.isValid(currentOrderCount)
    );
  }
}

/**
 * In-memory repository for orders
 * Maintains order history for stats calculation
 */
export class OrderRepository {
  constructor() {
    this.orders = [];
    this.orderCounter = 0;
  }

  /**
   * Save order and increment counter
   * @param {Order} order
   * @returns {number} - Order sequence number
   */
  save(order) {
    this.orderCounter++;
    order.sequenceNumber = this.orderCounter;
    this.orders.push(order);
    return this.orderCounter;
  }

  /**
   * Get all orders
   * @returns {Array<Order>}
   */
  findAll() {
    return this.orders;
  }

  /**
   * Get total order count
   * @returns {number}
   */
  getOrderCount() {
    return this.orderCounter;
  }
}

/**
 * In-memory repository for carts
 * Maps customer ID to cart
 */
export class CartRepository {
  constructor() {
    this.carts = new Map();
  }

  /**
   * Save or update cart
   * @param {Cart} cart
   */
  save(cart) {
    this.carts.set(cart.customerId, cart);
  }

  /**
   * Find cart by customer ID
   * @param {string} customerId
   * @returns {Cart|null}
   */
  findByCustomerId(customerId) {
    return this.carts.get(customerId) || null;
  }

  /**
   * Delete cart
   * @param {string} customerId
   */
  delete(customerId) {
    this.carts.delete(customerId);
  }
}

/**
 * In-memory repository for products
 * Mock product catalog
 */
export class ProductRepository {
  constructor() {
    this.products = new Map([
      ['PROD001', { id: 'PROD001', name: 'Laptop', price: 999.99 }],
      ['PROD002', { id: 'PROD002', name: 'Mouse', price: 29.99 }],
      ['PROD003', { id: 'PROD003', name: 'Keyboard', price: 79.99 }],
      ['PROD004', { id: 'PROD004', name: 'Monitor', price: 299.99 }],
      ['PROD005', { id: 'PROD005', name: 'USB-C Cable', price: 14.99 }]
    ]);
  }

  /**
   * Find product by ID
   * @param {string} productId
   * @returns {Object|null}
   */
  findById(productId) {
    return this.products.get(productId) || null;
  }

  /**
   * Get all products
   * @returns {Array<Object>}
   */
  findAll() {
    return Array.from(this.products.values());
  }
}
