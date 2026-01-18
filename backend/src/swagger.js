import swaggerJsdoc from 'swagger-jsdoc';

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'E-Commerce API',
      version: '1.0.0',
      description: 'Production-grade e-commerce API with coupon management system',
      contact: {
        name: 'API Support',
      },
    },
    servers: [
      {
        url: 'http://localhost:3001/api',
        description: 'Development server',
      },
    ],
    components: {
      schemas: {
        Product: {
          type: 'object',
          properties: {
            id: { type: 'string', example: 'PROD001' },
            name: { type: 'string', example: 'Laptop' },
            price: { type: 'number', example: 999.99 },
            description: { type: 'string', example: 'High-performance laptop' },
          },
        },
        CartItem: {
          type: 'object',
          properties: {
            id: { type: 'string', example: 'PROD001' },
            name: { type: 'string', example: 'Laptop' },
            price: { type: 'number', example: 999.99 },
            quantity: { type: 'integer', example: 2 },
          },
        },
        Cart: {
          type: 'object',
          properties: {
            customerId: { type: 'string', example: 'CUST-001' },
            items: {
              type: 'array',
              items: { $ref: '#/components/schemas/CartItem' },
            },
            subtotal: { type: 'number', example: 1999.98 },
            discountApplied: { type: 'number', example: 199.99 },
            total: { type: 'number', example: 1799.99 },
          },
        },
        Order: {
          type: 'object',
          properties: {
            orderNumber: { type: 'integer', example: 1 },
            items: {
              type: 'array',
              items: { $ref: '#/components/schemas/CartItem' },
            },
            subtotal: { type: 'number', example: 1999.98 },
            discountApplied: { type: 'number', example: 199.99 },
            discountCoupon: { type: 'string', example: 'SAVE10-ABC123' },
            total: { type: 'number', example: 1799.99 },
          },
        },
        Coupon: {
          type: 'object',
          properties: {
            code: { type: 'string', example: 'SAVE10-ABC123' },
            discountPercentage: { type: 'number', example: 10 },
            issuedAtOrder: { type: 'integer', example: 3 },
            usedAtOrder: { type: 'integer', nullable: true, example: null },
            expiresAtOrder: { type: 'integer', nullable: true, example: null },
          },
        },
        Error: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: false },
            message: { type: 'string', example: 'Error message' },
          },
        },
      },
    },
    tags: [
      { name: 'Products', description: 'Product catalog operations' },
      { name: 'Cart', description: 'Shopping cart management' },
      { name: 'Checkout', description: 'Order checkout and placement' },
      { name: 'Coupons', description: 'Coupon validation and management' },
      { name: 'Admin', description: 'Administrative operations' },
    ],
  },
  apis: ['./src/routes/*.js'],
};

export const swaggerSpec = swaggerJsdoc(options);
