import React, { useState, useEffect } from 'react';
import { productService } from '../services/api.js';
import { Button, SkeletonLoader, EmptyState } from './UIComponents.js';
import './ProductList.css';

/**
 * Product List Component
 * Premium grid-based product showcase with smooth interactions
 */
export function ProductList({ onAddToCart }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      const response = await productService.getAll();
      setProducts(response.data.products || []);
      setError(null);
    } catch (err) {
      setError('Failed to load products');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddToCart = (product) => {
    onAddToCart(product.id, quantity);
    setSelectedProduct(null);
    setQuantity(1);
  };

  if (error) {
    return (
      <div className="product-list-container">
        <div className="product-list-header">
          <h1>Products</h1>
          <p className="subtitle">Browse our collection</p>
        </div>
        <EmptyState
          icon="⚠️"
          title="Failed to Load Products"
          description={error}
          action={<Button onClick={fetchProducts}>Try Again</Button>}
        />
      </div>
    );
  }

  if (loading) {
    return (
      <div className="product-list-container">
        <div className="product-list-header">
          <h1>Products</h1>
          <p className="subtitle">Browse our collection</p>
        </div>
        <div className="products-grid">
          <SkeletonLoader count={6} height={280} />
        </div>
      </div>
    );
  }

  if (products.length === 0) {
    return (
      <div className="product-list-container">
        <div className="product-list-header">
          <h1>Products</h1>
          <p className="subtitle">Browse our collection</p>
        </div>
        <EmptyState
          icon="📦"
          title="No Products Available"
          description="Check back soon for new items"
        />
      </div>
    );
  }

  return (
    <div className="product-list-container">
      <div className="product-list-header">
        <div>
          <h1>Products</h1>
          <p className="subtitle">{products.length} items available</p>
        </div>
      </div>

      <div className="products-grid">
        {products.map((product) => (
          <div key={product.id} className="product-card">
            <div className="product-card-header">
              <div className="product-placeholder">
                <span>📦</span>
              </div>
            </div>

            <div className="product-card-body">
              <h3 className="product-name">{product.name}</h3>
              <p className="product-id">Product ID: {product.id}</p>

              <div className="product-footer">
                <span className="product-price">${product.price.toFixed(2)}</span>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => setSelectedProduct(product)}
                  className="product-btn"
                >
                  Add to Cart
                </Button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Quick Add Modal */}
      {selectedProduct && (
        <div className="modal-backdrop" onClick={() => setSelectedProduct(null)}>
          <div
            className="modal"
            onClick={(e) => e.stopPropagation()}
            style={{
              width: 'min(90vw, 400px)',
            }}
          >
            <div className="modal-header">
              <h2 className="modal-title">Add to Cart</h2>
              <button className="modal-close" onClick={() => setSelectedProduct(null)}>
                ✕
              </button>
            </div>

            <div className="modal-body">
              <div className="modal-product-info">
                <div className="modal-placeholder">📦</div>
                <div>
                  <h3>{selectedProduct.name}</h3>
                  <p className="text-muted">{selectedProduct.id}</p>
                  <div className="modal-price">
                    ${selectedProduct.price.toFixed(2)}
                  </div>
                </div>
              </div>

              <div className="quantity-selector">
                <label className="input-label">Quantity</label>
                <div className="quantity-controls">
                  <button
                    className="quantity-btn"
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  >
                    −
                  </button>
                  <input
                    type="number"
                    min="1"
                    value={quantity}
                    onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                    className="quantity-input"
                  />
                  <button
                    className="quantity-btn"
                    onClick={() => setQuantity(quantity + 1)}
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="modal-footer">
                <Button variant="secondary" onClick={() => setSelectedProduct(null)}>
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  onClick={() => handleAddToCart(selectedProduct)}
                >
                  Add {quantity} to Cart
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
