import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Store, UserPlus, CheckCircle2, Circle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  validateName,
  validateEmail,
  validateAddress,
  validatePassword,
  getPasswordChecks,
  getHomePathForRole,
} from '../utils/validation';

export default function SignupPage() {
  const { signup } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    address: '',
    password: '',
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const checks = getPasswordChecks(form.password);
  const nameLen = form.name.trim().length;
  const addrLen = form.address.trim().length;

  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');

    const nextErrors = {};
    const nameErr = validateName(form.name, 'Name');
    const emailErr = validateEmail(form.email);
    const addrErr = validateAddress(form.address);
    const pwdErr = validatePassword(form.password);

    if (nameErr) nextErrors.name = nameErr;
    if (emailErr) nextErrors.email = emailErr;
    if (addrErr) nextErrors.address = addrErr;
    if (pwdErr) nextErrors.password = pwdErr;

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      const user = await signup({
        name: form.name.trim(),
        email: form.email.trim(),
        address: form.address.trim(),
        password: form.password,
      });
      navigate(getHomePathForRole(user.role), { replace: true });
    } catch (err) {
      setServerError(err.message);
      if (err.errors) setErrors(err.errors);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-header">
          <div className="brand-icon" style={{ margin: '0 auto' }}>
            <Store size={20} />
          </div>
          <h1>Create Your Account</h1>
          <p>Sign up as a Normal User to browse and rate registered stores</p>
        </div>

        {serverError && <div className="alert alert-error">{serverError}</div>}

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <div className="form-label-row">
              <label htmlFor="signup-name">Full Name</label>
              <span className={`char-count ${nameLen > 0 && (nameLen < 20 || nameLen > 60) ? 'invalid' : ''}`}>
                {nameLen} / 20–60
              </span>
            </div>
            <input
              id="signup-name"
              type="text"
              className={`input ${errors.name ? 'error' : ''}`}
              placeholder="e.g. Alexander Benjamin Hamilton"
              value={form.name}
              onChange={(e) => updateField('name', e.target.value)}
            />
            {errors.name && <p className="field-error">{errors.name}</p>}
          </div>

          <div className="form-group">
            <label htmlFor="signup-email">Email Address</label>
            <input
              id="signup-email"
              type="email"
              className={`input ${errors.email ? 'error' : ''}`}
              placeholder="you@example.com"
              value={form.email}
              onChange={(e) => updateField('email', e.target.value)}
              autoComplete="email"
            />
            {errors.email && <p className="field-error">{errors.email}</p>}
          </div>

          <div className="form-group">
            <div className="form-label-row">
              <label htmlFor="signup-address">Address</label>
              <span className={`char-count ${addrLen > 400 ? 'invalid' : ''}`}>
                {addrLen} / 400
              </span>
            </div>
            <textarea
              id="signup-address"
              className={`textarea ${errors.address ? 'error' : ''}`}
              placeholder="Enter your full street address, city, and state"
              value={form.address}
              onChange={(e) => updateField('address', e.target.value)}
            />
            {errors.address && <p className="field-error">{errors.address}</p>}
          </div>

          <div className="form-group">
            <label htmlFor="signup-password">Password</label>
            <input
              id="signup-password"
              type="password"
              className={`input ${errors.password ? 'error' : ''}`}
              placeholder="8–16 chars, 1 uppercase, 1 special char"
              value={form.password}
              onChange={(e) => updateField('password', e.target.value)}
              autoComplete="new-password"
            />
            <div className="pwd-rules">
              <span className={`pwd-rule ${checks.length ? 'ok' : ''}`}>
                {checks.length ? <CheckCircle2 size={13} /> : <Circle size={13} />} 8–16 chars
              </span>
              <span className={`pwd-rule ${checks.uppercase ? 'ok' : ''}`}>
                {checks.uppercase ? <CheckCircle2 size={13} /> : <Circle size={13} />} 1 uppercase
              </span>
              <span className={`pwd-rule ${checks.special ? 'ok' : ''}`}>
                {checks.special ? <CheckCircle2 size={13} /> : <Circle size={13} />} 1 special char
              </span>
            </div>
            {errors.password && <p className="field-error">{errors.password}</p>}
          </div>

          <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
            <UserPlus size={16} />
            {submitting ? 'Creating Account...' : 'Sign Up'}
          </button>
        </form>

        <p style={{ textAlign: 'center', marginTop: '1.15rem', fontSize: '0.88rem', color: 'var(--text-muted)' }}>
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
