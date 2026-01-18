/**
 * Concurrency test suite - Validates bulletproof coupon logic under concurrent operations
 * Tests mutation safety, race conditions, and deterministic behavior
 */
import {
  CouponService,
  OrderService
} from '../services/index.js';
import {
  CouponRepository,
  OrderRepository,
  CartRepository,
  ProductRepository
} from '../repositories/index.js';
import { Cart, Order } from '../domain/models.js';

describe('Concurrency Safety - Bulletproof Coupon Logic', () => {
  let couponService, orderService, couponRepository, orderRepository, cartRepository;

  beforeEach(() => {
    couponRepository = new CouponRepository();
    orderRepository = new OrderRepository();
    cartRepository = new CartRepository();
    couponService = new CouponService(couponRepository, orderRepository);
    orderService = new OrderService(orderRepository, cartRepository, couponService);
  });

  test('should handle concurrent coupon generation attempts safely', async () => {
    // Set up 3 orders
    for (let i = 0; i < 3; i++) {
      orderRepository.save(new Order(`CUST-${i}`));
    }

    // Simulate 5 concurrent attempts to generate coupon on the same Nth order
    const results = await Promise.all([
      couponService.generateIfEligible(),
      couponService.generateIfEligible(),
      couponService.generateIfEligible(),
      couponService.generateIfEligible(),
      couponService.generateIfEligible()
    ]);

    // Should generate exactly one coupon, others should fail
    const successCount = results.filter(r => r.success).length;
    const failCount = results.filter(r => !r.success).length;

    expect(successCount).toBe(1);
    expect(failCount).toBe(4);

    // Should have exactly one coupon in repository
    const allCoupons = await couponRepository.findAll();
    expect(allCoupons.length).toBe(1);
  });

  test('should prevent double-usage of coupon under concurrent checkouts', async () => {
    // Generate coupon
    for (let i = 0; i < 3; i++) {
      const cart = new Cart(`CUST-${i}`);
      cart.addItem({ id: 'PROD001', name: 'Item', price: 100, quantity: 1 });
      cartRepository.save(cart);
      await orderService.checkout(`CUST-${i}`);
    }

    await couponService.generateIfEligible();
    const coupons = await couponRepository.findAll();
    const couponCode = coupons[0].code;

    // Prepare multiple carts with same coupon
    for (let i = 0; i < 5; i++) {
      const cart = new Cart(`CUST-CONCURRENT-${i}`);
      cart.addItem({ id: 'PROD001', name: 'Item', price: 100, quantity: 1 });
      cartRepository.save(cart);
    }

    // Attempt concurrent checkouts with same coupon
    const checkoutResults = await Promise.all([
      orderService.checkout('CUST-CONCURRENT-0', couponCode),
      orderService.checkout('CUST-CONCURRENT-1', couponCode),
      orderService.checkout('CUST-CONCURRENT-2', couponCode),
      orderService.checkout('CUST-CONCURRENT-3', couponCode),
      orderService.checkout('CUST-CONCURRENT-4', couponCode)
    ]);

    // Only one should succeed with discount
    const successWithDiscount = checkoutResults.filter(
      r => r.success && r.order.discountApplied > 0
    ).length;

    // Others should either fail or succeed without discount
    expect(successWithDiscount).toBe(1);
  });

  test('should maintain consistency across rapid coupon generation cycles', async () => {
    // Simulate 10 rapid order cycles with coupon generation
    const results = [];

    for (let cycle = 0; cycle < 10; cycle++) {
      // Add 3 orders
      for (let i = 0; i < 3; i++) {
        const cart = new Cart(`CUST-${cycle}-${i}`);
        cart.addItem({ id: 'PROD001', name: 'Item', price: 100, quantity: 1 });
        cartRepository.save(cart);
        await orderService.checkout(`CUST-${cycle}-${i}`);
      }

      // Try to generate coupon
      const result = await couponService.generateIfEligible();
      results.push(result);
    }

    // Should generate exactly 10 coupons (one per 3 orders)
    const successCount = results.filter(r => r.success).length;
    expect(successCount).toBe(10);

    // Should have exactly 10 coupons
    const allCoupons = await couponRepository.findAll();
    expect(allCoupons.length).toBe(10);

    // Each previous coupon should be expired
    const validCoupons = await couponRepository.findValid(orderRepository.getOrderCount());
    expect(validCoupons.length).toBe(1); // Only the latest one
  });

  test('should enforce one-time usage of coupon deterministically', async () => {
    // Create first coupon
    for (let i = 0; i < 3; i++) {
      const cart = new Cart(`CUST-${i}`);
      cart.addItem({ id: 'PROD001', name: 'Item', price: 100, quantity: 1 });
      cartRepository.save(cart);
      await orderService.checkout(`CUST-${i}`);
    }

    await couponService.generateIfEligible();
    const coupon = (await couponRepository.findAll())[0];

    // Validate coupon is valid
    let validation = await couponService.validateCoupon(coupon.code);
    expect(validation.valid).toBe(true);

    // Use coupon in checkout
    const cart = new Cart('CUST-USE');
    cart.addItem({ id: 'PROD001', name: 'Item', price: 100, quantity: 1 });
    cartRepository.save(cart);
    const result = await orderService.checkout('CUST-USE', coupon.code);
    expect(result.success).toBe(true);

    // Attempt to reuse same coupon should fail
    validation = await couponService.validateCoupon(coupon.code);
    expect(validation.valid).toBe(false);
    expect(validation.message).toContain('already been used');
  });

  test('should automatically expire previous coupon when new one is generated', async () => {
    // Generate first coupon at order 3
    for (let i = 0; i < 3; i++) {
      const cart = new Cart(`CUST-${i}`);
      cart.addItem({ id: 'PROD001', name: 'Item', price: 100, quantity: 1 });
      cartRepository.save(cart);
      await orderService.checkout(`CUST-${i}`);
    }
    await couponService.generateIfEligible();
    const coupon1 = (await couponRepository.findAll())[0];

    // Verify coupon1 is valid
    let validation1 = await couponService.validateCoupon(coupon1.code);
    expect(validation1.valid).toBe(true);

    // Generate second coupon at order 6
    for (let i = 3; i < 6; i++) {
      const cart = new Cart(`CUST-${i}`);
      cart.addItem({ id: 'PROD001', name: 'Item', price: 100, quantity: 1 });
      cartRepository.save(cart);
      await orderService.checkout(`CUST-${i}`);
    }
    await couponService.generateIfEligible();

    // Coupon1 should now be invalid (expired)
    validation1 = await couponService.validateCoupon(coupon1.code);
    expect(validation1.valid).toBe(false);
    expect(validation1.message).toContain('expired');
  });

  test('should generate coupon deterministically on Nth order boundary', async () => {
    const nthOrder = 5;
    couponService.nthOrder = nthOrder;

    for (let order = 1; order <= 15; order++) {
      const cart = new Cart(`CUST-${order}`);
      cart.addItem({ id: 'PROD001', name: 'Item', price: 100, quantity: 1 });
      cartRepository.save(cart);
      await orderService.checkout(`CUST-${order}`);

      if (order % nthOrder === 0) {
        const result = await couponService.generateIfEligible();
        expect(result.success).toBe(true);
      }
    }

    // Should have exactly 3 coupons (at orders 5, 10, 15)
    const coupons = await couponRepository.findAll();
    expect(coupons.length).toBe(3);
  });

  test('should maintain lock safety during rapid repository access', async () => {
    const promises = [];

    // Simulate 50 concurrent repository operations
    for (let i = 0; i < 50; i++) {
      promises.push(
        (async () => {
          const coupon = await couponRepository.findByCode('TEST');
          return coupon === null ? 'not-found' : 'found';
        })()
      );
    }

    const results = await Promise.all(promises);
    // All should complete without deadlock
    expect(results.length).toBe(50);
  });
});
