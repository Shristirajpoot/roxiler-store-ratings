import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Store, LogIn } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { validateEmail, getHomePathForRole } from '../utils/validation';

const DEMO_ACCOUNTS = [
  { label: 'System Admin', email: 'admin@roxiler.com', password: 'Admin@123' },
  { label: 'Store Owner', email: 'owner.artisan@roxiler.com', password: 'Owner@123' },
  { label: 'Normal User', email: 'priya.user@roxiler.com', password: 'User@1234' },
];

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');

    const nextErrors = {};
    const emailErr = validateEmail(email);
    if (emailErr) nextErrors.email = emailErr;
    if (!password) nextErrors.password = 'Password is required.';

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      const user = await login(email.trim(), password);
      navigate(getHomePathForRole(user.role), { replace: true });
    } catch (err) {
      setServerError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (acc) => {
    setEmail(acc.email);
    setPassword(acc.password);
    setErrors({});
    setServerError('');
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-header">
          <div className="brand-icon" style={{ margin: '0 auto' }}>
            <Store size={20} />
          </div>
          <h1>Sign in to StoreRate</h1>
          <p>Single login for System Administrators, Store Owners, and Normal Users</p>
        </div>

        {serverError && <div className="alert alert-error">{serverError}</div>}

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label htmlFor="login-email">Email Address</label>
            <input
              id="login-email"
              type="email"
              className={`input ${errors.email ? 'error' : ''}`}
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
            />
            {errors.email && <p className="field-error">{errors.email}</p>}
          </div>

          <div className="form-group">
            <label htmlFor="login-password">Password</label>
            <input
              id="login-password"
              type="password"
              className={`input ${errors.password ? 'error' : ''}`}
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
            />
            {errors.password && <p className="field-error">{errors.password}</p>}
          </div>

          <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
            <LogIn size={16} />
            {submitting ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <p style={{ textAlign: 'center', marginTop: '1.15rem', fontSize: '0.88rem', color: 'var(--text-muted)' }}>
          New normal user? <Link to="/signup">Create an account</Link>
        </p>

        <div className="demo-accounts">
          <div className="demo-accounts-title">Quick-Fill Demo Accounts</div>
          <div className="demo-grid">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                type="button"
                className="demo-btn"
                onClick={() => fillDemo(acc)}
              >
                <strong>{acc.label}</strong>
                <span>{acc.email.split('@')[0]}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
