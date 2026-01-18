import express from 'express';
import swaggerUi from 'swagger-ui-express';
import { createRoutes } from './routes/index.js';
import { swaggerSpec } from './swagger.js';
import { requestLogger, errorHandler } from './middleware/index.js';
import {
  CouponRepository,
  OrderRepository,
  CartRepository,
  ProductRepository
} from './repositories/index.js';
import {
  CouponService,
  OrderService,
  CartService
} from './services/index.js';

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(requestLogger);

// CORS middleware for frontend communication
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(200);
  }
  next();
});

// Initialize repositories
const couponRepository = new CouponRepository();
const orderRepository = new OrderRepository();
const cartRepository = new CartRepository();
const productRepository = new ProductRepository();

// Initialize services
const couponService = new CouponService(couponRepository, orderRepository);
const orderService = new OrderService(orderRepository, cartRepository, couponService);
const cartService = new CartService(cartRepository, productRepository);

// Create and use routes
const routes = createRoutes(cartService, orderService, couponService, productRepository);
app.use('/api', routes);

// API Documentation
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
  customCss: '.swagger-ui .topbar { display: none }',
  customSiteTitle: 'E-Commerce API Documentation',
}));

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'OK' });
});

// Error handling middleware
app.use(errorHandler);

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Endpoint not found'
  });
});

app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`📚 API Documentation: http://localhost:${PORT}/api/docs (if available)`);
});

export default app;
export { cartService, orderService, couponService, orderRepository, couponRepository, cartRepository, productRepository };
