import {
  CouponService,
  OrderService,
  CartService
} from '../services/index.js';
import {
  CouponRepository,
  OrderRepository,
  CartRepository,
  ProductRepository
} from '../repositories/index.js';
import { Coupon, Order, Cart } from '../domain/models.js';

describe('CouponService - Coupon Generation Logic', () => {
  let couponService, couponRepository, orderRepository;

  beforeEach(() => {
    couponRepository = new CouponRepository();
    orderRepository = new OrderRepository();
    couponService = new CouponService(couponRepository, orderRepository);
  });

  test('should not generate coupon when order count is not multiple of N', async () => {
    orderRepository.save(new Order('CUST-001')); // order 1
    orderRepository.save(new Order('CUST-002')); // order 2

    const result = await couponService.generateIfEligible();
    expect(result.success).toBe(false);
  });

  test('should generate coupon on Nth order (3rd)', async () => {
    orderRepository.save(new Order('CUST-001')); // order 1
    orderRepository.save(new Order('CUST-002')); // order 2
    orderRepository.save(new Order('CUST-003')); // order 3

    const result = await couponService.generateIfEligible();
    expect(result.success).toBe(true);
    expect(result.coupon).not.toBeNull();
    expect(result.coupon.discountPercentage).toBe(10);
  });

  test('should generate coupon on 6th order', async () => {
    for (let i = 0; i < 5; i++) {
      orderRepository.save(new Order(`CUST-${i}`));
    }

    let result = await couponService.generateIfEligible();
    expect(result.success).toBe(false); // 5th order

    orderRepository.save(new Order('CUST-05'));
    result = await couponService.generateIfEligible();
    expect(result.success).toBe(true);
  });

  test('should expire previous coupon when new one is generated', async () => {
    // Create and generate first coupon
    for (let i = 0; i < 3; i++) {
      orderRepository.save(new Order(`CUST-${i}`));
    }
    let result = await couponService.generateIfEligible();
    const coupon1 = result.coupon.code;

    // Create more orders and generate second coupon
    for (let i = 3; i < 6; i++) {
      orderRepository.save(new Order(`CUST-${i}`));
    }
    result = await couponService.generateIfEligible();

    // First coupon should now be expired
    const coupon1Data = await couponRepository.findByCode(coupon1);
    expect(coupon1Data.expiresAtOrder).toBe(6);
  });

  test('should validate valid coupon', async () => {
    for (let i = 0; i < 3; i++) {
      orderRepository.save(new Order(`CUST-${i}`));
    }
    const result = await couponService.generateIfEligible();
    const couponCode = result.coupon.code;

    const validation = await couponService.validateCoupon(couponCode);
    expect(validation.valid).toBe(true);
    expect(validation.discount).toBe(10);
  });

  test('should not validate used coupon', async () => {
    for (let i = 0; i < 3; i++) {
      orderRepository.save(new Order(`CUST-${i}`));
    }
    const result = await couponService.generateIfEligible();
    const couponCode = result.coupon.code;

    // Mark coupon as used
    await couponService.applyCouponToOrder(couponCode, 3);

    const validation = await couponService.validateCoupon(couponCode);
    expect(validation.valid).toBe(false);
    expect(validation.message).toContain('already been used');
  });

  test('should not validate expired coupon', async () => {
    for (let i = 0; i < 3; i++) {
      orderRepository.save(new Order(`CUST-${i}`));
    }
    let result = await couponService.generateIfEligible();
    const coupon1 = result.coupon.code;

    // Generate second coupon, which expires the first
    for (let i = 3; i < 6; i++) {
      orderRepository.save(new Order(`CUST-${i}`));
    }
    await couponService.generateIfEligible();

    const validation = await couponService.validateCoupon(coupon1);
    expect(validation.valid).toBe(false);
    expect(validation.message).toContain('expired');
  });

  test('should reject non-existent coupon', async () => {
    const validation = await couponService.validateCoupon('INVALID-CODE');
    expect(validation.valid).toBe(false);
    expect(validation.message).toBe('Coupon code not found');
  });

  test('should get coupon statistics', async () => {
    for (let i = 0; i < 3; i++) {
      orderRepository.save(new Order(`CUST-${i}`));
    }
    await couponService.generateIfEligible();

    const stats = await couponService.getCouponStats();
    expect(stats.totalCouponsGenerated).toBe(1);
    expect(stats.validCouponsAvailable).toBe(1);
    expect(stats.usedCoupons).toBe(0);
  });
});

describe('OrderService - Checkout Flow', () => {
  let orderService, couponService, orderRepository, cartRepository, couponRepository;

  beforeEach(() => {
    couponRepository = new CouponRepository();
    orderRepository = new OrderRepository();
    cartRepository = new CartRepository();
    couponService = new CouponService(couponRepository, orderRepository);
    orderService = new OrderService(orderRepository, cartRepository, couponService);
  });

  test('should not checkout with empty cart', async () => {
    const result = await orderService.checkout('CUST-001');
    expect(result.success).toBe(false);
    expect(result.message).toContain('empty');
  });

  test('should checkout successfully without coupon', async () => {
    const cart = new Cart('CUST-001');
    cart.addItem({ id: 'PROD-001', name: 'Item', price: 100, quantity: 1 });
    cartRepository.save(cart);

    const result = await orderService.checkout('CUST-001');
    expect(result.success).toBe(true);
    expect(result.order.total).toBe(100);
    expect(result.order.discountApplied).toBe(0);
  });

  test('should checkout with valid coupon', async () => {
    // Create 3 orders to generate coupon
    for (let i = 0; i < 3; i++) {
      const cart = new Cart(`CUST-${i}`);
      cart.addItem({ id: 'PROD-001', name: 'Item', price: 100, quantity: 1 });
      cartRepository.save(cart);
      await orderService.checkout(`CUST-${i}`);
    }

    // Coupon should be generated now
    await couponService.generateIfEligible();
    const coupons = await couponRepository.findAll();
    const couponCode = coupons[0].code;

    // Use coupon in next checkout
    const cart = new Cart('CUST-NEW');
    cart.addItem({ id: 'PROD-001', name: 'Item', price: 100, quantity: 1 });
    cartRepository.save(cart);

    const result = await orderService.checkout('CUST-NEW', couponCode);
    expect(result.success).toBe(true);
    expect(result.order.discountApplied).toBe(10);
    expect(result.order.total).toBe(90);
  });

  test('should reject checkout with invalid coupon', async () => {
    const cart = new Cart('CUST-001');
    cart.addItem({ id: 'PROD-001', name: 'Item', price: 100, quantity: 1 });
    cartRepository.save(cart);

    const result = await orderService.checkout('CUST-001', 'INVALID-COUPON');
    expect(result.success).toBe(false);
  });

  test('should clear cart after successful checkout', async () => {
    const cart = new Cart('CUST-001');
    cart.addItem({ id: 'PROD-001', name: 'Item', price: 100, quantity: 1 });
    cartRepository.save(cart);

    await orderService.checkout('CUST-001');

    const cartAfter = cartRepository.findByCustomerId('CUST-001');
    expect(cartAfter).toBeNull();
  });

  test('should get correct order statistics', async () => {
    // Create multiple orders
    for (let i = 0; i < 2; i++) {
      const cart = new Cart(`CUST-${i}`);
      cart.addItem({ id: 'PROD-001', name: 'Item', price: 100, quantity: 2 });
      cartRepository.save(cart);
      await orderService.checkout(`CUST-${i}`);
    }

    const stats = orderService.getStats();
    expect(stats.totalOrders).toBe(2);
    expect(stats.totalItemsPurchased).toBe(4);
    expect(stats.totalPurchaseAmount).toBe(200);
  });

  test('should mark coupon as used after checkout', async () => {
    for (let i = 0; i < 3; i++) {
      const cart = new Cart(`CUST-${i}`);
      cart.addItem({ id: 'PROD-001', name: 'Item', price: 100, quantity: 1 });
      cartRepository.save(cart);
      await orderService.checkout(`CUST-${i}`);
    }

    await couponService.generateIfEligible();
    const coupons = await couponRepository.findAll();
    const couponCode = coupons[0].code;

    const cart = new Cart('CUST-NEW');
    cart.addItem({ id: 'PROD-001', name: 'Item', price: 100, quantity: 1 });
    cartRepository.save(cart);

    await orderService.checkout('CUST-NEW', couponCode);

    const coupon = await couponRepository.findByCode(couponCode);
    expect(coupon.usedAtOrder).toBe(4);
  });
});

describe('CartService - Cart Operations', () => {
  let cartService, cartRepository, productRepository;

  beforeEach(() => {
    cartRepository = new CartRepository();
    productRepository = new ProductRepository();
    cartService = new CartService(cartRepository, productRepository);
  });

  test('should add item to cart', async () => {
    const result = await cartService.addItemToCart('CUST-001', 'PROD001', 1);
    expect(result.success).toBe(true);

    const cart = cartRepository.findByCustomerId('CUST-001');
    expect(cart.items.length).toBe(1);
  });

  test('should reject adding non-existent product', async () => {
    const result = await cartService.addItemToCart('CUST-001', 'INVALID-PROD', 1);
    expect(result.success).toBe(false);
  });

  test('should remove item from cart', async () => {
    await cartService.addItemToCart('CUST-001', 'PROD001', 1);
    const result = cartService.removeItemFromCart('CUST-001', 'PROD001');
    expect(result.success).toBe(true);

    const cart = cartRepository.findByCustomerId('CUST-001');
    expect(cart.items.length).toBe(0);
  });

  test('should get cart summary', async () => {
    await cartService.addItemToCart('CUST-001', 'PROD001', 1);
    const summary = await cartService.getCart('CUST-001');

    expect(summary.itemCount).toBe(1);
    expect(summary.totalQuantity).toBe(1);
    expect(summary.subtotal).toBeGreaterThan(0);
  });

  test('should apply coupon to cart', async () => {
    await cartService.addItemToCart('CUST-001', 'PROD001', 1);
    const result = await cartService.applyCouponToCart('CUST-001', 'COUPON-001');
    expect(result.success).toBe(true);

    const summary = await cartService.getCart('CUST-001');
    expect(summary.appliedCoupon).toBe('COUPON-001');
  });
});
