import React from 'react';

/**
 * Toast Notification Component
 * Displays success/error messages with auto-dismiss
 */
export function Toast({ message, type = 'success', onDismiss }) {
  React.useEffect(() => {
    const timer = setTimeout(onDismiss, 3000);
    return () => clearTimeout(timer);
  }, [onDismiss]);

  return (
    <div className={`toast toast-${type}`}>
      <div className="flex gap-md">
        <div>{type === 'success' ? '✓' : '✕'}</div>
        <div>{message}</div>
      </div>
    </div>
  );
}

/**
 * Badge Component
 * Display status labels with predefined styles
 */
export function Badge({ label, type = 'primary', size = 'md' }) {
  return (
    <span className={`badge badge-${type} badge-${size}`}>
      {label}
    </span>
  );
}

/**
 * Card Component
 * Reusable card container with optional header and footer
 */
export function Card({ children, header, footer, className = '' }) {
  return (
    <div className={`card ${className}`}>
      {header && <div className="card-header">{header}</div>}
      <div className="card-body">{children}</div>
      {footer && <div className="card-footer">{footer}</div>}
    </div>
  );
}

/**
 * Button Component
 * Unified button with consistent styling
 */
export function Button({
  children,
  variant = 'primary',
  size = 'md',
  disabled = false,
  onClick,
  className = '',
  ...props
}) {
  const sizeClass = size === 'sm' ? 'btn-sm' : '';
  return (
    <button
      className={`btn btn-${variant} ${sizeClass} ${className}`}
      disabled={disabled}
      onClick={onClick}
      {...props}
    >
      {children}
    </button>
  );
}

/**
 * Input Component
 * Form input with label and optional error state
 */
export function Input({
  label,
  value,
  onChange,
  placeholder,
  type = 'text',
  error = null,
  required = false,
  ...props
}) {
  return (
    <div className="input-wrapper">
      {label && (
        <label className="input-label">
          {label}
          {required && <span style={{ color: 'var(--color-error-600)' }}> *</span>}
        </label>
      )}
      <input
        className="input"
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        {...props}
      />
      {error && <div className="alert alert-error" style={{ marginTop: 'var(--spacing-xs)' }}>{error}</div>}
    </div>
  );
}

/**
 * Modal Component
 * Overlay modal with title and actions
 */
export function Modal({ isOpen, onClose, title, children, actions }) {
  if (!isOpen) return null;

  return (
    <>
      <div className="modal-backdrop" onClick={onClose} />
      <div className="modal">
        <div className="modal-header">
          <h2 className="modal-title">{title}</h2>
          <button className="modal-close" onClick={onClose}>
            ✕
          </button>
        </div>
        <div className="modal-body">{children}</div>
        {actions && <div className="modal-footer">{actions}</div>}
      </div>
    </>
  );
}

/**
 * Skeleton Loader Component
 * Placeholder while content loads
 */
export function SkeletonLoader({ count = 3, height = 200 }) {
  return (
    <>
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="skeleton skeleton-card"
          style={{ height: `${height}px`, marginBottom: 'var(--spacing-md)' }}
        />
      ))}
    </>
  );
}

/**
 * Price Display Component
 * Consistent price formatting
 */
export function Price({ amount, size = 'md' }) {
  const sizeClass = size === 'lg' ? 'font-bold text-lg' : 'font-semibold';
  return <span className={sizeClass}>${amount.toFixed(2)}</span>;
}

/**
 * Loading Spinner Component
 */
export function Spinner() {
  return (
    <div
      style={{
        width: '40px',
        height: '40px',
        border: '4px solid var(--border-color)',
        borderTop: '4px solid var(--color-primary-600)',
        borderRadius: '50%',
        animation: 'spin 0.8s linear infinite',
        margin: 'var(--spacing-xl) auto',
      }}
    />
  );
}

/**
 * Empty State Component
 * Display when no data available
 */
export function EmptyState({ icon, title, description, action }) {
  return (
    <div
      style={{
        padding: 'var(--spacing-3xl) var(--spacing-xl)',
        textAlign: 'center',
        borderRadius: 'var(--radius-xl)',
        backgroundColor: 'var(--bg-tertiary)',
        border: '1px solid var(--border-color)',
      }}
    >
      <div
        style={{
          fontSize: '48px',
          marginBottom: 'var(--spacing-lg)',
        }}
      >
        {icon}
      </div>
      <h3 style={{ marginBottom: 'var(--spacing-md)' }}>{title}</h3>
      {description && (
        <p style={{ marginBottom: 'var(--spacing-lg)', color: 'var(--text-secondary)' }}>
          {description}
        </p>
      )}
      {action && action}
    </div>
  );
}
