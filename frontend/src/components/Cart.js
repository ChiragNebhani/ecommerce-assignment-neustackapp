import React, { useState, useEffect } from 'react';
import { cartService, checkoutService } from '../services/api.js';
import { Button, Input, EmptyState, SkeletonLoader, Badge } from './UIComponents.js';
import './Cart.css';

/**
 * Cart Component
 * Premium checkout flow with smooth interactions
 */
export function Cart({ customerId, onCheckoutSuccess, showToast }) {
  const [cart, setCart] = useState(null);
  const [couponCode, setCouponCode] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [discountApplied, setDiscountApplied] = useState(0);
  const [checkingOut, setCheckingOut] = useState(false);
  const [couponApplying, setCouponApplying] = useState(false);

  useEffect(() => {
    fetchCart();
  }, [customerId]);

  const fetchCart = async () => {
    try {
      const response = await cartService.get(customerId);
      setCart(response.data.cart);
      setError(null);
    } catch (err) {
      setError('Failed to load cart');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveItem = async (itemId) => {
    try {
      await cartService.removeItem(customerId, itemId);
      await fetchCart();
      showToast && showToast('Item removed from cart', 'success');
    } catch (err) {
      showToast && showToast('Failed to remove item', 'error');
    }
  };

  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) {
      showToast && showToast('Please enter a coupon code', 'error');
      return;
    }

    setCouponApplying(true);
    try {
      const response = await cartService.applyCoupon(customerId, couponCode);
      setDiscountApplied(response.data.discount);
      showToast && showToast(`${response.data.discount}% discount applied!`, 'success');
      setCouponCode('');
    } catch (err) {
      showToast && showToast(err.response?.data?.message || 'Invalid coupon code', 'error');
    } finally {
      setCouponApplying(false);
    }
  };

  const handleCheckout = async () => {
    setCheckingOut(true);
    try {
      // Call checkout with timeout
      const checkoutPromise = checkoutService.checkout(customerId, couponCode || null);
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Checkout timeout')), 15000)
      );
      
      const response = await Promise.race([checkoutPromise, timeoutPromise]);
      
      if (response.data.success) {
        showToast && showToast(`Order #${response.data.order.orderNumber} placed!`, 'success');
        
        // Reset form immediately
        setDiscountApplied(0);
        setCouponCode('');
        
        // Notify parent
        if (onCheckoutSuccess) {
          onCheckoutSuccess(response.data.order);
        }
        
        // Fetch cart after a small delay
        setTimeout(() => {
          fetchCart().catch(() => {
            console.error('Failed to refresh cart');
          });
        }, 500);
      }
    } catch (err) {
      const errorMsg = err.response?.data?.message || err.message || 'Checkout failed';
      showToast && showToast(errorMsg, 'error');
    } finally {
      setCheckingOut(false);
    }
  };

  if (loading) {
    return (
      <div className="cart-container">
        <div className="cart-header">
          <h1>Shopping Cart</h1>
        </div>
        <SkeletonLoader count={3} height={60} />
      </div>
    );
  }

  if (!cart || cart.items.length === 0) {
    return (
      <div className="cart-container">
        <div className="cart-header">
          <h1>Shopping Cart</h1>
        </div>
        <EmptyState
          icon="🛒"
          title="Your cart is empty"
          description="Add items to get started"
        />
      </div>
    );
  }

  const subtotal = cart.subtotal;
  const discount = (subtotal * discountApplied) / 100;
  const total = subtotal - discount;

  return (
    <div className="cart-container">
      <div className="cart-header">
        <h1>Shopping Cart</h1>
        <Badge label={`${cart.items.length} items`} type="primary" />
      </div>

      {error && (
        <div className="alert alert-error">
          <strong>Error:</strong> {error}
        </div>
      )}

      <div className="cart-layout">
        {/* Cart Items */}
        <div className="cart-items-section">
          <div className="items-header">
            <h2>Items</h2>
          </div>

          <div className="cart-items">
            {cart.items.map((item, index) => (
              <div key={item.id || index} className="cart-item">
                <div className="item-icon">📦</div>

                <div className="item-details">
                  <h4 className="item-name">{item.name}</h4>
                  <p className="item-meta">Product: {item.id}</p>
                </div>

                <div className="item-pricing">
                  <div className="price-breakdown">
                    <span className="price-label">${item.price.toFixed(2)} × {item.quantity}</span>
                    <span className="price-total">${(item.price * item.quantity).toFixed(2)}</span>
                  </div>
                </div>

                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => handleRemoveItem(item.id)}
                  className="item-remove-btn"
                >
                  Remove
                </Button>
              </div>
            ))}
          </div>
        </div>

        {/* Order Summary Sidebar */}
        <div className="cart-summary-section">
          <div className="summary-card">
            <h3>Order Summary</h3>

            <div className="summary-section">
              <div className="summary-row">
                <span className="summary-label">Subtotal</span>
                <span className="summary-value">${subtotal.toFixed(2)}</span>
              </div>
              {discountApplied > 0 && (
                <div className="summary-row discount">
                  <span className="summary-label">Discount ({discountApplied}%)</span>
                  <span className="summary-value savings">-${discount.toFixed(2)}</span>
                </div>
              )}
              <div className="summary-divider"></div>
              <div className="summary-row total">
                <span className="summary-label-total">Total</span>
                <span className="summary-value-total">${total.toFixed(2)}</span>
              </div>
            </div>

            {/* Coupon Input */}
            <div className="coupon-section">
              <Input
                label="Coupon Code"
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                placeholder="COUPON-ABC123"
                disabled={couponApplying}
              />
              <Button
                variant="secondary"
                onClick={handleApplyCoupon}
                disabled={couponApplying || !couponCode.trim()}
                style={{ width: '100%' }}
              >
                {couponApplying ? 'Applying...' : 'Apply Coupon'}
              </Button>
            </div>

            {/* Checkout Button */}
            <Button
              variant="primary"
              onClick={handleCheckout}
              disabled={checkingOut}
              style={{ width: '100%', fontSize: 'var(--font-size-base)', padding: 'var(--spacing-lg)' }}
            >
              {checkingOut ? '⏳ Processing...' : `Proceed to Checkout`}
            </Button>

            <p className="security-note">
              ✓ Secure checkout · All information encrypted
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
