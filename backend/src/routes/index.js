import express from 'express';
import {
  CartController,
  CheckoutController,
  AdminController,
  ProductController
} from '../controllers/index.js';
import {
  validateCartAddItem,
  validateCartRemoveItem,
  validateCheckout,
  validateApplyCoupon,
  validateGetCart
} from '../middleware/index.js';

export function createRoutes(cartService, orderService, couponService, productRepository) {
  const router = express.Router();

  // Initialize controllers
  const cartController = new CartController(cartService, couponService);
  const checkoutController = new CheckoutController(orderService);
  const adminController = new AdminController(couponService, orderService);
  const productController = new ProductController(productRepository);

  /**
   * @swagger
   * /products:
   *   get:
   *     summary: Get all products
   *     tags: [Products]
   *     responses:
   *       200:
   *         description: List of all products
   *         content:
   *           application/json:
   *             schema:
   *               type: object
   *               properties:
   *                 success:
   *                   type: boolean
   *                 products:
   *                   type: array
   *                   items:
   *                     $ref: '#/components/schemas/Product'
   */
  router.get('/products', (req, res) => productController.getProducts(req, res));

  /**
   * @swagger
   * /cart:
   *   get:
   *     summary: Get customer cart
   *     tags: [Cart]
   *     parameters:
   *       - in: query
   *         name: customerId
   *         required: true
   *         schema:
   *           type: string
   *         description: Customer ID
   *     responses:
   *       200:
   *         description: Customer cart
   *         content:
   *           application/json:
   *             schema:
   *               type: object
   *               properties:
   *                 success:
   *                   type: boolean
   *                 cart:
   *                   $ref: '#/components/schemas/Cart'
   */
  router.get('/cart', validateGetCart, (req, res) => cartController.getCart(req, res));

  /**
   * @swagger
   * /cart/items:
   *   post:
   *     summary: Add item to cart
   *     tags: [Cart]
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required:
   *               - customerId
   *               - productId
   *               - quantity
   *             properties:
   *               customerId:
   *                 type: string
   *                 example: CUST-001
   *               productId:
   *                 type: string
   *                 example: PROD001
   *               quantity:
   *                 type: integer
   *                 example: 2
   *     responses:
   *       201:
   *         description: Item added to cart
   *       400:
   *         description: Invalid request
   */
  router.post('/cart/items', validateCartAddItem, (req, res) => cartController.addItem(req, res));

  /**
   * @swagger
   * /cart/items/{id}:
   *   delete:
   *     summary: Remove item from cart
   *     tags: [Cart]
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
   *         schema:
   *           type: string
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required:
   *               - customerId
   *             properties:
   *               customerId:
   *                 type: string
   *     responses:
   *       200:
   *         description: Item removed
   *       404:
   *         description: Item not found
   */
  router.delete('/cart/items/:id', validateCartRemoveItem, (req, res) => cartController.removeItem(req, res));

  /**
   * @swagger
   * /cart/apply-coupon:
   *   post:
   *     summary: Apply coupon to cart
   *     tags: [Coupons]
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required:
   *               - customerId
   *               - couponCode
   *             properties:
   *               customerId:
   *                 type: string
   *                 example: CUST-001
   *               couponCode:
   *                 type: string
   *                 example: SAVE10-ABC123
   *     responses:
   *       200:
   *         description: Coupon applied successfully
   *       400:
   *         description: Invalid or expired coupon
   */
  router.post('/cart/apply-coupon', validateApplyCoupon, (req, res) => cartController.applyCoupon(req, res));

  /**
   * @swagger
   * /checkout:
   *   post:
   *     summary: Checkout and place order
   *     tags: [Checkout]
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required:
   *               - customerId
   *             properties:
   *               customerId:
   *                 type: string
   *                 example: CUST-001
   *               couponCode:
   *                 type: string
   *                 example: SAVE10-ABC123
   *     responses:
   *       201:
   *         description: Order placed successfully
   *         content:
   *           application/json:
   *             schema:
   *               type: object
   *               properties:
   *                 success:
   *                   type: boolean
   *                 order:
   *                   $ref: '#/components/schemas/Order'
   *                 couponGenerated:
   *                   type: boolean
   *                 message:
   *                   type: string
   *       400:
   *         description: Invalid request
   */
  router.post('/checkout', validateCheckout, (req, res) => checkoutController.checkout(req, res));

  /**
   * @swagger
   * /admin/coupons/generate-if-eligible:
   *   post:
   *     summary: Generate coupon if eligible (every nth order)
   *     tags: [Admin]
   *     responses:
   *       201:
   *         description: Coupon generated
   *         content:
   *           application/json:
   *             schema:
   *               type: object
   *               properties:
   *                 success:
   *                   type: boolean
   *                 coupon:
   *                   $ref: '#/components/schemas/Coupon'
   *                 message:
   *                   type: string
   *       400:
   *         description: Not eligible for coupon generation
   */
  router.post('/admin/coupons/generate-if-eligible', (req, res) => adminController.generateCoupon(req, res));

  /**
   * @swagger
   * /admin/stats:
   *   get:
   *     summary: Get admin statistics
   *     tags: [Admin]
   *     responses:
   *       200:
   *         description: System statistics
   *         content:
   *           application/json:
   *             schema:
   *               type: object
   *               properties:
   *                 success:
   *                   type: boolean
   *                 orderStats:
   *                   type: object
   *                 couponStats:
   *                   type: object
   */
  router.get('/admin/stats', (req, res) => adminController.getStats(req, res));

  return router;
}
