import {
  CouponRepository,
  OrderRepository,
  CartRepository,
  ProductRepository
} from '../repositories/index.js';
import { Coupon, Order, Cart } from '../domain/models.js';

describe('CouponRepository', () => {
  let repository;

  beforeEach(() => {
    repository = new CouponRepository();
  });

  test('should save and retrieve coupon', async () => {
    const coupon = new Coupon('TEST-001', 10, 1);
    await repository.save(coupon);

    const retrieved = await repository.findByCode('TEST-001');
    expect(retrieved).not.toBeNull();
    expect(retrieved.code).toBe('TEST-001');
  });

  test('should return null for non-existent coupon', async () => {
    const coupon = await repository.findByCode('NON-EXISTENT');
    expect(coupon).toBeNull();
  });

  test('should find all coupons', async () => {
    const coupon1 = new Coupon('TEST-001', 10, 1);
    const coupon2 = new Coupon('TEST-002', 10, 1);

    await repository.save(coupon1);
    await repository.save(coupon2);

    const all = await repository.findAll();
    expect(all.length).toBe(2);
  });

  test('should find valid coupons only', async () => {
    const coupon1 = new Coupon('TEST-001', 10, 1);
    const coupon2 = new Coupon('TEST-002', 10, 1);
    const coupon3 = new Coupon('TEST-003', 10, 1);

    coupon2.markAsUsed(3);
    coupon3.markAsExpired(6);

    await repository.save(coupon1);
    await repository.save(coupon2);
    await repository.save(coupon3);

    const valid = await repository.findValid(5);
    expect(valid.length).toBe(1);
    expect(valid[0].code).toBe('TEST-001');
  });

  test('should handle concurrent access with locks', async () => {
    const coupon = new Coupon('TEST-001', 10, 1);
    const promises = [];

    for (let i = 0; i < 5; i++) {
      promises.push(
        (async () => {
          repository.save(coupon);
          return repository.findByCode('TEST-001');
        })()
      );
    }

    const results = await Promise.all(promises);
    expect(results.every(r => r !== null)).toBe(true);
  });
});

describe('OrderRepository', () => {
  let repository;

  beforeEach(() => {
    repository = new OrderRepository();
  });

  test('should save order and increment counter', () => {
    const order = new Order('CUST-001');
    const orderCount1 = repository.save(order);
    const orderCount2 = repository.save(new Order('CUST-002'));

    expect(orderCount1).toBe(1);
    expect(orderCount2).toBe(2);
  });

  test('should retrieve order count', () => {
    repository.save(new Order('CUST-001'));
    repository.save(new Order('CUST-002'));
    repository.save(new Order('CUST-003'));

    expect(repository.getOrderCount()).toBe(3);
  });

  test('should find all orders', () => {
    repository.save(new Order('CUST-001'));
    repository.save(new Order('CUST-002'));

    const orders = repository.findAll();
    expect(orders.length).toBe(2);
  });

  test('should assign sequence numbers to orders', () => {
    const order1 = new Order('CUST-001');
    const order2 = new Order('CUST-002');

    repository.save(order1);
    repository.save(order2);

    expect(order1.sequenceNumber).toBe(1);
    expect(order2.sequenceNumber).toBe(2);
  });
});

describe('CartRepository', () => {
  let repository;

  beforeEach(() => {
    repository = new CartRepository();
  });

  test('should save and retrieve cart', () => {
    const cart = new Cart('CUST-001');
    repository.save(cart);

    const retrieved = repository.findByCustomerId('CUST-001');
    expect(retrieved).not.toBeNull();
    expect(retrieved.customerId).toBe('CUST-001');
  });

  test('should return null for non-existent cart', () => {
    const cart = repository.findByCustomerId('CUST-001');
    expect(cart).toBeNull();
  });

  test('should update cart', () => {
    const cart = new Cart('CUST-001');
    repository.save(cart);

    cart.addItem({ id: 'PROD-001', name: 'Item', price: 100, quantity: 1 });
    repository.save(cart);

    const retrieved = repository.findByCustomerId('CUST-001');
    expect(retrieved.items.length).toBe(1);
  });

  test('should delete cart', () => {
    const cart = new Cart('CUST-001');
    repository.save(cart);
    repository.delete('CUST-001');

    const retrieved = repository.findByCustomerId('CUST-001');
    expect(retrieved).toBeNull();
  });
});

describe('ProductRepository', () => {
  let repository;

  beforeEach(() => {
    repository = new ProductRepository();
  });

  test('should find product by id', () => {
    const product = repository.findById('PROD001');
    expect(product).not.toBeNull();
    expect(product.name).toBe('Laptop');
  });

  test('should return null for non-existent product', () => {
    const product = repository.findById('NON-EXISTENT');
    expect(product).toBeNull();
  });

  test('should return all products', () => {
    const products = repository.findAll();
    expect(products.length).toBe(5);
  });

  test('should have correct product catalog', () => {
    const products = repository.findAll();
    const names = products.map(p => p.name);
    expect(names).toContain('Laptop');
    expect(names).toContain('Mouse');
    expect(names).toContain('Keyboard');
    expect(names).toContain('Monitor');
    expect(names).toContain('USB-C Cable');
  });
});
