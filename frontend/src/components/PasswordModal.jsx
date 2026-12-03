import React, { useState } from 'react';
import { X, CheckCircle2, Circle } from 'lucide-react';
import { api } from '../api/client';
import { validatePassword, getPasswordChecks } from '../utils/validation';

export default function PasswordModal({ onClose, onSuccess }) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const checks = getPasswordChecks(newPassword);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');

    const nextErrors = {};
    if (!currentPassword) nextErrors.currentPassword = 'Current password is required.';
    const pwdErr = validatePassword(newPassword);
    if (pwdErr) nextErrors.newPassword = pwdErr;
    if (newPassword !== confirmPassword) {
      nextErrors.confirmPassword = 'Passwords do not match.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      const res = await api.updatePassword({ currentPassword, newPassword });
      onSuccess(res.message || 'Password updated successfully.');
    } catch (err) {
      setServerError(err.message);
      if (err.errors) setErrors(err.errors);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Update Password</h2>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {serverError && <div className="alert alert-error">{serverError}</div>}

            <div className="form-group">
              <label htmlFor="pwd-current">Current Password</label>
              <input
                id="pwd-current"
                type="password"
                className={`input ${errors.currentPassword ? 'error' : ''}`}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                autoComplete="current-password"
              />
              {errors.currentPassword && <p className="field-error">{errors.currentPassword}</p>}
            </div>

            <div className="form-group">
              <label htmlFor="pwd-new">New Password</label>
              <input
                id="pwd-new"
                type="password"
                className={`input ${errors.newPassword ? 'error' : ''}`}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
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
              {errors.newPassword && <p className="field-error">{errors.newPassword}</p>}
            </div>

            <div className="form-group">
              <label htmlFor="pwd-confirm">Confirm New Password</label>
              <input
                id="pwd-confirm"
                type="password"
                className={`input ${errors.confirmPassword ? 'error' : ''}`}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                autoComplete="new-password"
              />
              {errors.confirmPassword && <p className="field-error">{errors.confirmPassword}</p>}
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Updating...' : 'Update Password'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
