/**
 * Cart controller
 * Handles cart-related HTTP requests
 */
export class CartController {
  constructor(cartService, couponService) {
    this.cartService = cartService;
    this.couponService = couponService;
  }

  /**
   * Add item to cart
   * POST /cart/items
   */
  async addItem(req, res) {
    try {
      const { customerId, productId, quantity } = req.body;

      const result = await this.cartService.addItemToCart(customerId, productId, quantity);
      if (!result.success) {
        return res.status(400).json(result);
      }

      const cart = await this.cartService.getCart(customerId);
      res.status(201).json({
        success: true,
        message: result.message,
        cart
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message
      });
    }
  }

  /**
   * Remove item from cart
   * DELETE /cart/items/:id
   */
  async removeItem(req, res) {
    try {
      const { customerId, itemId } = req.body;

      const result = this.cartService.removeItemFromCart(customerId, itemId);
      if (!result.success) {
        return res.status(404).json(result);
      }

      const cart = await this.cartService.getCart(customerId);
      res.status(200).json({
        success: true,
        message: result.message,
        cart
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message
      });
    }
  }

  /**
   * Get cart
   * GET /cart
   */
  async getCart(req, res) {
    try {
      const { customerId } = req.query;

      const cart = await this.cartService.getCart(customerId);
      res.status(200).json({
        success: true,
        cart
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message
      });
    }
  }

  /**
   * Apply coupon to cart
   * POST /cart/apply-coupon
   */
  async applyCoupon(req, res) {
    try {
      const { customerId, couponCode } = req.body;

      // Validate coupon first
      const validation = await this.couponService.validateCoupon(couponCode);
      if (!validation.valid) {
        return res.status(400).json({
          success: false,
          message: validation.message
        });
      }

      const result = await this.cartService.applyCouponToCart(customerId, couponCode);
      if (!result.success) {
        return res.status(400).json(result);
      }

      const cart = await this.cartService.getCart(customerId);
      res.status(200).json({
        success: true,
        message: result.message,
        discount: validation.discount,
        cart
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message
      });
    }
  }
}

/**
 * Checkout controller
 * Handles order checkout
 */
export class CheckoutController {
  constructor(orderService) {
    this.orderService = orderService;
  }

  /**
   * Process checkout
   * POST /checkout
   */
  async checkout(req, res) {
    try {
      const { customerId, couponCode } = req.body;

      const result = await this.orderService.checkout(customerId, couponCode);
      if (!result.success) {
        return res.status(400).json(result);
      }

      res.status(201).json(result);
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message
      });
    }
  }
}

/**
 * Admin controller
 * Handles admin operations
 */
export class AdminController {
  constructor(couponService, orderService) {
    this.couponService = couponService;
    this.orderService = orderService;
  }

  /**
   * Generate coupon if eligible
   * POST /admin/coupons/generate-if-eligible
   */
  async generateCoupon(req, res) {
    try {
      console.log('[Admin] Generate coupon request received');
      
      // Add 10 second timeout to prevent hanging
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Coupon generation timeout')), 10000)
      );
      
      const resultPromise = this.couponService.generateIfEligible();
      const result = await Promise.race([resultPromise, timeoutPromise]);
      
      console.log('[Admin] Coupon generation result:', result);
      const statusCode = result.success ? 201 : 400;
      res.status(statusCode).json(result);
    } catch (error) {
      console.error('[Admin] Coupon generation error:', error.message);
      res.status(500).json({
        success: false,
        message: error.message
      });
    }
  }

  /**
   * Get admin statistics
   * GET /admin/stats
   */
  async getStats(req, res) {
    try {
      const orderStats = this.orderService.getStats();
      const couponStats = await this.couponService.getCouponStats();

      res.status(200).json({
        success: true,
        orderStats,
        couponStats
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message
      });
    }
  }
}

/**
 * Product controller
 * Handles product listings
 */
export class ProductController {
  constructor(productRepository) {
    this.productRepository = productRepository;
  }

  /**
   * Get all products
   * GET /products
   */
  async getProducts(req, res) {
    try {
      const products = this.productRepository.findAll();
      res.status(200).json({
        success: true,
        products
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message
      });
    }
  }
}
