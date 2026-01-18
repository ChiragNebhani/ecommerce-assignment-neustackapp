/**
 * API service for backend communication
 */
import axios from 'axios';

const API_BASE_URL = 'http://localhost:3001/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

export const productService = {
  getAll: () => api.get('/products'),
};

export const cartService = {
  get: (customerId) => api.get('/cart', { params: { customerId } }),
  addItem: (customerId, productId, quantity) =>
    api.post('/cart/items', { customerId, productId, quantity }),
  removeItem: (customerId, itemId) =>
    api.delete(`/cart/items/${itemId}`, { data: { customerId, itemId } }),
  applyCoupon: (customerId, couponCode) =>
    api.post('/cart/apply-coupon', { customerId, couponCode })
};

export const checkoutService = {
  checkout: (customerId, couponCode) =>
    api.post('/checkout', { customerId, couponCode })
};

export const adminService = {
  generateCoupon: () => api.post('/admin/coupons/generate-if-eligible'),
  getStats: () => api.get('/admin/stats')
};
