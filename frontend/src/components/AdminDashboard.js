import React, { useState, useEffect } from 'react';
import { adminService } from '../services/api.js';
import { Button, Badge, SkeletonLoader, EmptyState } from './UIComponents.js';
import './AdminDashboard.css';

/**
 * Admin Dashboard Component
 * Premium analytics dashboard with real-time stats
 */
export function AdminDashboard({ showToast }) {
  const [stats, setStats] = useState(null);
  const [couponStats, setCouponStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [generatingCoupon, setGeneratingCoupon] = useState(false);

  useEffect(() => {
    fetchStats();
    const interval = setInterval(fetchStats, 5000);
    return () => clearInterval(interval);
  }, []);

  const fetchStats = async () => {
    try {
      const response = await adminService.getStats();
      setStats(response.data.orderStats);
      setCouponStats(response.data.couponStats);
      setError(null);
    } catch (err) {
      setError('Failed to load statistics');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateCoupon = async () => {
    setGeneratingCoupon(true);
    try {
      // Add 12 second timeout on frontend
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Request timeout')), 12000)
      );
      
      const response = await Promise.race([
        adminService.generateCoupon(),
        timeoutPromise
      ]);
      
      if (response.data.success) {
        showToast && showToast(`✓ Coupon generated: ${response.data.coupon.code}`, 'success');
        await fetchStats();
      } else {
        showToast && showToast(response.data.message, 'error');
      }
    } catch (err) {
      const message = err.message === 'Request timeout' 
        ? 'Coupon generation timed out. Please try again.'
        : err.response?.data?.message || 'Failed to generate coupon';
      showToast && showToast(message, 'error');
    } finally {
      setGeneratingCoupon(false);
    }
  };

  if (error) {
    return (
      <div className="admin-container">
        <div className="admin-header">
          <h1>Admin Dashboard</h1>
        </div>
        <EmptyState
          icon="⚠️"
          title="Failed to Load Dashboard"
          description={error}
          action={<Button onClick={fetchStats}>Try Again</Button>}
        />
      </div>
    );
  }

  if (loading) {
    return (
      <div className="admin-container">
        <div className="admin-header">
          <h1>Admin Dashboard</h1>
        </div>
        <div className="stats-grid">
          <SkeletonLoader count={4} height={150} />
        </div>
      </div>
    );
  }

  return (
    <div className="admin-container">
      <div className="admin-header">
        <h1>Admin Dashboard</h1>
        <p className="subtitle">Real-time store analytics</p>
      </div>

      {/* Key Metrics */}
      <div className="metrics-section">
        <div className="stats-grid">
          {stats && (
            <>
              <div className="metric-card">
                <div className="metric-header">
                  <span className="metric-icon">📊</span>
                  <h3>Total Orders</h3>
                </div>
                <div className="metric-value">{stats.totalOrders}</div>
                <p className="metric-label">lifetime</p>
              </div>

              <div className="metric-card">
                <div className="metric-header">
                  <span className="metric-icon">📦</span>
                  <h3>Items Sold</h3>
                </div>
                <div className="metric-value">{stats.totalItemsPurchased}</div>
                <p className="metric-label">products</p>
              </div>

              <div className="metric-card">
                <div className="metric-header">
                  <span className="metric-icon">💰</span>
                  <h3>Revenue</h3>
                </div>
                <div className="metric-value">${stats.totalPurchaseAmount.toFixed(0)}</div>
                <p className="metric-label">total</p>
              </div>

              <div className="metric-card">
                <div className="metric-header">
                  <span className="metric-icon">📈</span>
                  <h3>Avg. Order</h3>
                </div>
                <div className="metric-value">${stats.averageOrderValue.toFixed(0)}</div>
                <p className="metric-label">per order</p>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Coupon Management Section */}
      <div className="coupon-management-section">
        <div className="section-header">
          <div>
            <h2>Coupon Management</h2>
            <p>Generate discount codes on Nth order completion</p>
          </div>
          <Button
            variant="primary"
            onClick={handleGenerateCoupon}
            disabled={generatingCoupon}
          >
            {generatingCoupon ? '⏳ Generating...' : '✨ Generate Coupon'}
          </Button>
        </div>

        {/* Coupon Statistics Cards */}
        {couponStats && (
          <div className="coupon-stats-grid">
            <div className="coupon-stat-card">
              <div className="stat-label">Generated</div>
              <div className="stat-number">{couponStats.totalCouponsGenerated}</div>
              <div className="stat-description">total coupons</div>
            </div>

            <div className="coupon-stat-card highlight">
              <div className="stat-label">Available Now</div>
              <div className="stat-number" style={{ color: 'var(--color-success-600)' }}>
                {couponStats.validCouponsAvailable}
              </div>
              <div className="stat-description">active & valid</div>
            </div>

            <div className="coupon-stat-card">
              <div className="stat-label">Used</div>
              <div className="stat-number">{couponStats.usedCoupons}</div>
              <div className="stat-description">redeemed</div>
            </div>

            <div className="coupon-stat-card">
              <div className="stat-label">Expired</div>
              <div className="stat-number">{couponStats.expiredCoupons}</div>
              <div className="stat-description">no longer valid</div>
            </div>

            <div className="coupon-stat-card">
              <div className="stat-label">Discounts Given</div>
              <div className="stat-number">${couponStats.totalDiscountAmount.toFixed(0)}</div>
              <div className="stat-description">total value</div>
            </div>
          </div>
        )}
      </div>

      {/* Coupon List */}
      {couponStats && couponStats.allCoupons && couponStats.allCoupons.length > 0 && (
        <div className="coupon-list-section">
          <h2>All Coupons</h2>
          <div className="coupons-container">
            {couponStats.allCoupons.map((coupon, idx) => (
              <div key={idx} className="coupon-item">
                <div className="coupon-code-display">{coupon.code}</div>

                <div className="coupon-details">
                  <div className="detail-row">
                    <span className="detail-label">Discount</span>
                    <span className="detail-value font-bold">{coupon.discountPercentage}% OFF</span>
                  </div>

                  <div className="detail-row">
                    <span className="detail-label">Issued at Order</span>
                    <span className="detail-value">#{coupon.issuedAtOrder}</span>
                  </div>

                  <div className="detail-row">
                    <span className="detail-label">Status</span>
                    <Badge
                      label={coupon.status.toUpperCase()}
                      type={
                        coupon.status === 'valid'
                          ? 'success'
                          : coupon.status === 'used'
                          ? 'primary'
                          : 'warning'
                      }
                    />
                  </div>

                  {coupon.usedAtOrder && (
                    <div className="detail-row">
                      <span className="detail-label">Used at Order</span>
                      <span className="detail-value">#{coupon.usedAtOrder}</span>
                    </div>
                  )}

                  {coupon.expiresAtOrder && (
                    <div className="detail-row">
                      <span className="detail-label">Expires at Order</span>
                      <span className="detail-value">#{coupon.expiresAtOrder}</span>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {couponStats && couponStats.allCoupons && couponStats.allCoupons.length === 0 && (
        <EmptyState
          icon="🎟️"
          title="No Coupons Yet"
          description="Coupons will be generated automatically every 3 orders"
        />
      )}
    </div>
  );
}
