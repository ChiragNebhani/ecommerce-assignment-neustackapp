import React, { useState } from 'react';
import { ProductList } from './components/ProductList.js';
import { Cart } from './components/Cart.js';
import { AdminDashboard } from './components/AdminDashboard.js';
import { Toast } from './components/UIComponents.js';
import { cartService } from './services/api.js';
import './styles.css';
import './App.css';

/**
 * Main App Component
 * Premium SaaS-grade interface with desktop/mobile layouts
 */
function App() {
  const [view, setView] = useState('shop');
  const [customerId] = useState('CUSTOMER-001');
  const [toasts, setToasts] = useState([]);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const showToast = (message, type = 'success') => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, message, type }]);
  };

  const removeToast = (id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const handleAddToCart = async (productId, quantity) => {
    try {
      await cartService.addItem(customerId, productId, quantity);
      showToast('Added to cart', 'success');
    } catch (error) {
      showToast('Failed to add item', 'error');
      console.error(error);
    }
  };

  const handleCheckoutSuccess = (order) => {
    showToast(`Order #${order.orderNumber} placed successfully!`, 'success');
  };

  return (
    <div className="app-container">
      {/* Top Navigation Bar */}
      <header className="top-bar">
        <div className="top-bar-content">
          <div className="top-bar-left">
            <button className="mobile-menu-toggle hidden-desktop" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
              ☰
            </button>
            <div className="logo">
              <span className="logo-icon">◇</span>
              <span className="logo-text">Store</span>
            </div>
          </div>

          <nav className="desktop-nav hidden-mobile">
            <button className={`nav-link ${view === 'shop' ? 'active' : ''}`} onClick={() => setView('shop')}>
              Shop
            </button>
            <button className={`nav-link ${view === 'cart' ? 'active' : ''}`} onClick={() => setView('cart')}>
              Cart
            </button>
            <button className={`nav-link ${view === 'admin' ? 'active' : ''}`} onClick={() => setView('admin')}>
              Admin
            </button>
          </nav>

          <div className="top-bar-right">
            <span className="user-badge">Customer</span>
          </div>
        </div>
      </header>

      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <div className="mobile-menu">
          <button className={`mobile-nav-link ${view === 'shop' ? 'active' : ''}`} onClick={() => { setView('shop'); setMobileMenuOpen(false); }}>
            Shop
          </button>
          <button className={`mobile-nav-link ${view === 'cart' ? 'active' : ''}`} onClick={() => { setView('cart'); setMobileMenuOpen(false); }}>
            Cart
          </button>
          <button className={`mobile-nav-link ${view === 'admin' ? 'active' : ''}`} onClick={() => { setView('admin'); setMobileMenuOpen(false); }}>
            Admin
          </button>
        </div>
      )}

      {/* Main Content */}
      <main className="main-content">
        {view === 'shop' && <ProductList onAddToCart={handleAddToCart} />}
        {view === 'cart' && <Cart customerId={customerId} onCheckoutSuccess={handleCheckoutSuccess} showToast={showToast} />}
        {view === 'admin' && <AdminDashboard showToast={showToast} />}
      </main>

      {/* Toast Notifications */}
      <div className="toast-container">
        {toasts.map((toast) => (
          <Toast
            key={toast.id}
            message={toast.message}
            type={toast.type}
            onDismiss={() => removeToast(toast.id)}
          />
        ))}
      </div>
    </div>
  );
}

export default App;
