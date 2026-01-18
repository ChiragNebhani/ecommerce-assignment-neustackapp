/**
 * Validation middleware for request body and parameters
 */
export const validateCartAddItem = (req, res, next) => {
  const { customerId, productId, quantity } = req.body;

  if (!customerId || !productId) {
    return res.status(400).json({
      success: false,
      message: 'Missing required fields: customerId, productId'
    });
  }

  if (quantity && (typeof quantity !== 'number' || quantity < 1)) {
    return res.status(400).json({
      success: false,
      message: 'Quantity must be a positive number'
    });
  }

  next();
};

export const validateCartRemoveItem = (req, res, next) => {
  const { customerId, itemId } = req.body;

  if (!customerId || !itemId) {
    return res.status(400).json({
      success: false,
      message: 'Missing required fields: customerId, itemId'
    });
  }

  next();
};

export const validateCheckout = (req, res, next) => {
  const { customerId } = req.body;

  if (!customerId) {
    return res.status(400).json({
      success: false,
      message: 'Missing required field: customerId'
    });
  }

  next();
};

export const validateApplyCoupon = (req, res, next) => {
  const { customerId, couponCode } = req.body;

  if (!customerId || !couponCode) {
    return res.status(400).json({
      success: false,
      message: 'Missing required fields: customerId, couponCode'
    });
  }

  if (typeof couponCode !== 'string' || couponCode.trim().length === 0) {
    return res.status(400).json({
      success: false,
      message: 'Invalid coupon code'
    });
  }

  next();
};

export const validateGetCart = (req, res, next) => {
  const { customerId } = req.query;

  if (!customerId) {
    return res.status(400).json({
      success: false,
      message: 'Missing required query parameter: customerId'
    });
  }

  next();
};

/**
 * Error handling middleware
 */
export const errorHandler = (err, req, res, next) => {
  console.error('Error:', err);

  // Default error response
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal server error'
  });
};

/**
 * Request logging middleware
 */
export const requestLogger = (req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    console.log(`${req.method} ${req.path} - ${res.statusCode} - ${duration}ms`);
  });
  next();
};
