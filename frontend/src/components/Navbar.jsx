import React, { useState } from 'react';
import { Store, KeyRound, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ROLE_LABELS } from '../utils/validation';
import PasswordModal from './PasswordModal';

function getRoleBadgeClass(role) {
  if (role === 'SYSTEM_ADMIN') return 'badge badge-admin';
  if (role === 'STORE_OWNER') return 'badge badge-owner';
  return 'badge badge-user';
}

export default function Navbar({ onToast }) {
  const { user, logout } = useAuth();
  const [showPwdModal, setShowPwdModal] = useState(false);

  if (!user) return null;

  return (
    <>
      <header className="navbar">
        <div className="navbar-inner">
          <div className="brand">
            <span className="brand-icon">
              <Store size={20} />
            </span>
            <span>StoreRate</span>
          </div>

          <div className="nav-right">
            <div className="user-pill">
              <span className="user-pill-name" title={user.name}>
                {user.name}
              </span>
              <span className={getRoleBadgeClass(user.role)}>
                {ROLE_LABELS[user.role] || user.role}
              </span>
            </div>

            {user.role !== 'SYSTEM_ADMIN' && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setShowPwdModal(true)}
              >
                <KeyRound size={15} />
                Update Password
              </button>
            )}

            <button type="button" className="btn btn-danger-ghost btn-sm" onClick={logout}>
              <LogOut size={15} />
              Log Out
            </button>
          </div>
        </div>
      </header>

      {showPwdModal && (
        <PasswordModal
          onClose={() => setShowPwdModal(false)}
          onSuccess={(msg) => {
            setShowPwdModal(false);
            if (onToast) onToast({ type: 'success', message: msg });
          }}
        />
      )}
    </>
  );
}
