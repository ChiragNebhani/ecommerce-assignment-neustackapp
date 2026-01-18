import { Coupon, Order, Cart } from '../domain/models.js';

describe('Coupon Domain Model', () => {
  test('should create a coupon with correct properties', () => {
    const coupon = new Coupon('TEST-CODE', 10, 1);
    expect(coupon.code).toBe('TEST-CODE');
    expect(coupon.discountPercentage).toBe(10);
    expect(coupon.issuedAtOrder).toBe(1);
    expect(coupon.usedAtOrder).toBeNull();
    expect(coupon.expiresAtOrder).toBeNull();
  });

  test('should validate coupon as valid initially', () => {
    const coupon = new Coupon('TEST-CODE', 10, 1);
    expect(coupon.isValid(5)).toBe(true);
  });

  test('should invalidate coupon after use', () => {
    const coupon = new Coupon('TEST-CODE', 10, 1);
    coupon.markAsUsed(3);
    expect(coupon.isValid(5)).toBe(false);
  });

  test('should invalidate coupon after expiry', () => {
    const coupon = new Coupon('TEST-CODE', 10, 1);
    coupon.markAsExpired(6);
    expect(coupon.isValid(7)).toBe(false);
  });

  test('should remain valid before expiry', () => {
    const coupon = new Coupon('TEST-CODE', 10, 1);
    coupon.markAsExpired(6);
    expect(coupon.isValid(5)).toBe(true);
  });
});

describe('Order Domain Model', () => {
  test('should create order with correct properties', () => {
    const order = new Order('CUST-001', [
      { id: 'PROD-001', name: 'Item', price: 100, quantity: 1 }
    ]);
    expect(order.customerId).toBe('CUST-001');
    expect(order.items.length).toBe(1);
  });

  test('should calculate subtotal correctly', () => {
    const order = new Order('CUST-001', [
      { id: 'PROD-001', name: 'Item 1', price: 100, quantity: 2 },
      { id: 'PROD-002', name: 'Item 2', price: 50, quantity: 1 }
    ]);
    order.calculateSubtotal();
    expect(order.subtotal).toBe(250);
  });

  test('should apply discount correctly', () => {
    const order = new Order('CUST-001', [
      { id: 'PROD-001', name: 'Item', price: 100, quantity: 1 }
    ]);
    order.calculateSubtotal();
    order.applyDiscount(10, 'COUPON-001');
    expect(order.discountApplied).toBe(10);
    expect(order.discountCouponCode).toBe('COUPON-001');
  });

  test('should calculate total correctly', () => {
    const order = new Order('CUST-001', [
      { id: 'PROD-001', name: 'Item', price: 100, quantity: 1 }
    ]);
    order.calculateSubtotal();
    order.applyDiscount(10, 'COUPON-001');
    order.calculateTotal();
    expect(order.total).toBe(90);
  });
});

describe('Cart Domain Model', () => {
  test('should create empty cart', () => {
    const cart = new Cart('CUST-001');
    expect(cart.customerId).toBe('CUST-001');
    expect(cart.items.length).toBe(0);
  });

  test('should add item to cart', () => {
    const cart = new Cart('CUST-001');
    cart.addItem({ id: 'PROD-001', name: 'Item', price: 100, quantity: 1 });
    expect(cart.items.length).toBe(1);
    expect(cart.items[0].quantity).toBe(1);
  });

  test('should increment quantity for duplicate item', () => {
    const cart = new Cart('CUST-001');
    cart.addItem({ id: 'PROD-001', name: 'Item', price: 100, quantity: 1 });
    cart.addItem({ id: 'PROD-001', name: 'Item', price: 100, quantity: 2 });
    expect(cart.items.length).toBe(1);
    expect(cart.items[0].quantity).toBe(3);
  });

  test('should remove item from cart', () => {
    const cart = new Cart('CUST-001');
    cart.addItem({ id: 'PROD-001', name: 'Item', price: 100, quantity: 1 });
    const removed = cart.removeItem('PROD-001');
    expect(removed).toBe(true);
    expect(cart.items.length).toBe(0);
  });

  test('should return false when removing non-existent item', () => {
    const cart = new Cart('CUST-001');
    const removed = cart.removeItem('PROD-001');
    expect(removed).toBe(false);
  });

  test('should apply coupon to cart', () => {
    const cart = new Cart('CUST-001');
    cart.applyCoupon('COUPON-001');
    expect(cart.appliedCoupon).toBe('COUPON-001');
  });

  test('should clear applied coupon', () => {
    const cart = new Cart('CUST-001');
    cart.applyCoupon('COUPON-001');
    cart.clearCoupon();
    expect(cart.appliedCoupon).toBeNull();
  });

  test('should return correct cart summary', () => {
    const cart = new Cart('CUST-001');
    cart.addItem({ id: 'PROD-001', name: 'Item 1', price: 100, quantity: 2 });
    cart.addItem({ id: 'PROD-002', name: 'Item 2', price: 50, quantity: 1 });
    cart.applyCoupon('COUPON-001');

    const summary = cart.getSummary();
    expect(summary.itemCount).toBe(2);
    expect(summary.totalQuantity).toBe(3);
    expect(summary.subtotal).toBe(250);
    expect(summary.appliedCoupon).toBe('COUPON-001');
  });
});
