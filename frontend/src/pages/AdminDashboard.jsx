import React, { useEffect, useState, useCallback } from 'react';
import {
  Users,
  Store,
  Star,
  Plus,
  UserPlus,
  RotateCcw,
  X,
  CheckCircle2,
  Circle,
  Eye,
} from 'lucide-react';
import { api } from '../api/client';
import SortableTable from '../components/SortableTable';
import { RatingDisplay } from '../components/StarRating';
import {
  ROLE_LABELS,
  validateName,
  validateEmail,
  validateAddress,
  validatePassword,
  getPasswordChecks,
} from '../utils/validation';

function roleBadgeClass(role) {
  if (role === 'SYSTEM_ADMIN') return 'badge badge-admin';
  if (role === 'STORE_OWNER') return 'badge badge-owner';
  return 'badge badge-user';
}

export default function AdminDashboard({ onToast }) {
  const [stats, setStats] = useState({ totalUsers: 0, totalStores: 0, totalRatings: 0 });
  const [activeTab, setActiveTab] = useState('stores');

  // Stores state
  const [stores, setStores] = useState([]);
  const [storesLoading, setStoresLoading] = useState(true);
  const [storeFilters, setStoreFilters] = useState({ name: '', email: '', address: '' });
  const [storeSort, setStoreSort] = useState({ sortBy: 'name', sortOrder: 'asc' });

  // Users state
  const [users, setUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(true);
  const [userFilters, setUserFilters] = useState({ name: '', email: '', address: '', role: '' });
  const [userSort, setUserSort] = useState({ sortBy: 'name', sortOrder: 'asc' });
  const [storeOwners, setStoreOwners] = useState([]);

  // Modals
  const [showAddUser, setShowAddUser] = useState(false);
  const [showAddStore, setShowAddStore] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [loadingUserDetails, setLoadingUserDetails] = useState(false);

  const fetchStats = useCallback(async () => {
    try {
      const data = await api.getAdminDashboard();
      setStats(data);
    } catch (err) {
      if (onToast) onToast({ type: 'error', message: err.message });
    }
  }, [onToast]);

  const fetchStoreOwners = useCallback(async () => {
    try {
      const data = await api.getAdminUsers({ role: 'STORE_OWNER', sortBy: 'name', sortOrder: 'asc' });
      setStoreOwners(data.users || []);
    } catch {
      // non-blocking
    }
  }, []);

  const fetchStores = useCallback(async () => {
    setStoresLoading(true);
    try {
      const data = await api.getAdminStores({
        ...storeFilters,
        sortBy: storeSort.sortBy,
        sortOrder: storeSort.sortOrder,
      });
      setStores(data.stores || []);
    } catch (err) {
      if (onToast) onToast({ type: 'error', message: err.message });
    } finally {
      setStoresLoading(false);
    }
  }, [storeFilters, storeSort, onToast]);

  const fetchUsers = useCallback(async () => {
    setUsersLoading(true);
    try {
      const data = await api.getAdminUsers({
        ...userFilters,
        sortBy: userSort.sortBy,
        sortOrder: userSort.sortOrder,
      });
      setUsers(data.users || []);
    } catch (err) {
      if (onToast) onToast({ type: 'error', message: err.message });
    } finally {
      setUsersLoading(false);
    }
  }, [userFilters, userSort, onToast]);

  useEffect(() => {
    fetchStats();
    fetchStoreOwners();
  }, [fetchStats, fetchStoreOwners]);

  useEffect(() => {
    const timer = setTimeout(fetchStores, 180);
    return () => clearTimeout(timer);
  }, [fetchStores]);

  useEffect(() => {
    const timer = setTimeout(fetchUsers, 180);
    return () => clearTimeout(timer);
  }, [fetchUsers]);

  const openUserDetails = async (userRow) => {
    setSelectedUser(userRow);
    setLoadingUserDetails(true);
    try {
      const data = await api.getAdminUserDetails(userRow.id);
      setSelectedUser(data.user);
    } catch (err) {
      if (onToast) onToast({ type: 'error', message: err.message });
    } finally {
      setLoadingUserDetails(false);
    }
  };

  const storeColumns = [
    {
      key: 'name',
      label: 'Store Name',
      sortable: true,
      render: (row) => (
        <div>
          <div style={{ fontWeight: 600 }}>{row.name}</div>
          {row.ownerName && (
            <div style={{ fontSize: '0.76rem', color: 'var(--text-subtle)' }}>
              Owner: {row.ownerName}
            </div>
          )}
        </div>
      ),
    },
    { key: 'email', label: 'Email', sortable: true },
    { key: 'address', label: 'Address', sortable: true, className: 'cell-address' },
    {
      key: 'rating',
      label: 'Rating',
      sortable: true,
      render: (row) => <RatingDisplay value={row.rating} count={row.ratingCount} />,
    },
  ];

  const userColumns = [
    {
      key: 'name',
      label: 'Name',
      sortable: true,
      render: (row) => <span style={{ fontWeight: 600 }}>{row.name}</span>,
    },
    { key: 'email', label: 'Email', sortable: true },
    { key: 'address', label: 'Address', sortable: true, className: 'cell-address' },
    {
      key: 'role',
      label: 'Role',
      sortable: true,
      render: (row) => (
        <span className={roleBadgeClass(row.role)}>{ROLE_LABELS[row.role] || row.role}</span>
      ),
    },
    {
      key: 'details',
      label: 'Details',
      sortable: false,
      render: (row) => (
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={(e) => {
            e.stopPropagation();
            openUserDetails(row);
          }}
        >
          <Eye size={14} />
          View
        </button>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>System Administrator Dashboard</h1>
          <p>Manage registered stores, platform users, and monitor overall ratings activity.</p>
        </div>
        <div className="header-actions">
          <button type="button" className="btn btn-secondary" onClick={() => setShowAddUser(true)}>
            <UserPlus size={16} />
            Add User
          </button>
          <button type="button" className="btn btn-primary" onClick={() => setShowAddStore(true)}>
            <Plus size={16} />
            Add Store
          </button>
        </div>
      </div>

      {/* Summary Metrics */}
      <div className="stats-grid">
        <div className="stat-card">
          <div>
            <div className="stat-label">Total Users</div>
            <div className="stat-value">{stats.totalUsers}</div>
            <div className="stat-sub">Admins, Store Owners &amp; Normal Users</div>
          </div>
          <div className="stat-icon indigo">
            <Users size={22} />
          </div>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-label">Total Stores</div>
            <div className="stat-value">{stats.totalStores}</div>
            <div className="stat-sub">Registered across the platform</div>
          </div>
          <div className="stat-icon emerald">
            <Store size={22} />
          </div>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-label">Submitted Ratings</div>
            <div className="stat-value">{stats.totalRatings}</div>
            <div className="stat-sub">Total 1–5 star ratings recorded</div>
          </div>
          <div className="stat-icon amber">
            <Star size={22} />
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'stores'}
          className={`tab-btn ${activeTab === 'stores' ? 'active' : ''}`}
          onClick={() => setActiveTab('stores')}
        >
          <Store size={15} />
          Stores ({stores.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'users'}
          className={`tab-btn ${activeTab === 'users' ? 'active' : ''}`}
          onClick={() => setActiveTab('users')}
        >
          <Users size={15} />
          Users ({users.length})
        </button>
      </div>

      {activeTab === 'stores' ? (
        <div className="panel">
          <div className="filter-bar">
            <div className="filter-field">
              <label htmlFor="admin-store-name">Filter by Name</label>
              <input
                id="admin-store-name"
                type="text"
                className="input"
                placeholder="Store name..."
                value={storeFilters.name}
                onChange={(e) => setStoreFilters((p) => ({ ...p, name: e.target.value }))}
              />
            </div>
            <div className="filter-field">
              <label htmlFor="admin-store-email">Filter by Email</label>
              <input
                id="admin-store-email"
                type="text"
                className="input"
                placeholder="Store email..."
                value={storeFilters.email}
                onChange={(e) => setStoreFilters((p) => ({ ...p, email: e.target.value }))}
              />
            </div>
            <div className="filter-field">
              <label htmlFor="admin-store-address">Filter by Address</label>
              <input
                id="admin-store-address"
                type="text"
                className="input"
                placeholder="Store address..."
                value={storeFilters.address}
                onChange={(e) => setStoreFilters((p) => ({ ...p, address: e.target.value }))}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setStoreFilters({ name: '', email: '', address: '' })}
              >
                <RotateCcw size={15} />
                Clear
              </button>
            </div>
          </div>

          <SortableTable
            columns={storeColumns}
            rows={stores}
            sortBy={storeSort.sortBy}
            sortOrder={storeSort.sortOrder}
            onSort={(sortBy, sortOrder) => setStoreSort({ sortBy, sortOrder })}
            loading={storesLoading}
            emptyMessage="No stores match the current filters."
          />
        </div>
      ) : (
        <div className="panel">
          <div className="filter-bar">
            <div className="filter-field">
              <label htmlFor="admin-user-name">Filter by Name</label>
              <input
                id="admin-user-name"
                type="text"
                className="input"
                placeholder="User name..."
                value={userFilters.name}
                onChange={(e) => setUserFilters((p) => ({ ...p, name: e.target.value }))}
              />
            </div>
            <div className="filter-field">
              <label htmlFor="admin-user-email">Filter by Email</label>
              <input
                id="admin-user-email"
                type="text"
                className="input"
                placeholder="User email..."
                value={userFilters.email}
                onChange={(e) => setUserFilters((p) => ({ ...p, email: e.target.value }))}
              />
            </div>
            <div className="filter-field">
              <label htmlFor="admin-user-address">Filter by Address</label>
              <input
                id="admin-user-address"
                type="text"
                className="input"
                placeholder="User address..."
                value={userFilters.address}
                onChange={(e) => setUserFilters((p) => ({ ...p, address: e.target.value }))}
              />
            </div>
            <div className="filter-field">
              <label htmlFor="admin-user-role">Filter by Role</label>
              <select
                id="admin-user-role"
                className="select"
                value={userFilters.role}
                onChange={(e) => setUserFilters((p) => ({ ...p, role: e.target.value }))}
              >
                <option value="">All Roles</option>
                <option value="SYSTEM_ADMIN">System Admin</option>
                <option value="NORMAL_USER">Normal User</option>
                <option value="STORE_OWNER">Store Owner</option>
              </select>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setUserFilters({ name: '', email: '', address: '', role: '' })}
              >
                <RotateCcw size={15} />
                Clear
              </button>
            </div>
          </div>

          <SortableTable
            columns={userColumns}
            rows={users}
            sortBy={userSort.sortBy}
            sortOrder={userSort.sortOrder}
            onSort={(sortBy, sortOrder) => setUserSort({ sortBy, sortOrder })}
            onRowClick={openUserDetails}
            loading={usersLoading}
            emptyMessage="No users match the current filters."
          />
        </div>
      )}

      {/* Add User Modal */}
      {showAddUser && (
        <AddUserModal
          onClose={() => setShowAddUser(false)}
          onCreated={async (msg) => {
            setShowAddUser(false);
            if (onToast) onToast({ type: 'success', message: msg });
            await Promise.all([fetchStats(), fetchUsers(), fetchStoreOwners()]);
          }}
        />
      )}

      {/* Add Store Modal */}
      {showAddStore && (
        <AddStoreModal
          storeOwners={storeOwners}
          onClose={() => setShowAddStore(false)}
          onCreated={async (msg) => {
            setShowAddStore(false);
            if (onToast) onToast({ type: 'success', message: msg });
            await Promise.all([fetchStats(), fetchStores()]);
          }}
        />
      )}

      {/* User Details Modal */}
      {selectedUser && (
        <div className="modal-backdrop" onClick={() => setSelectedUser(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>User Details</h2>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setSelectedUser(null)}
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>
            <div className="modal-body">
              {loadingUserDetails ? (
                <p style={{ color: 'var(--text-muted)' }}>Loading details...</p>
              ) : (
                <div className="detail-grid">
                  <div>
                    <div className="detail-item-label">Full Name</div>
                    <div className="detail-item-value" style={{ fontWeight: 600 }}>
                      {selectedUser.name}
                    </div>
                  </div>
                  <div>
                    <div className="detail-item-label">Email Address</div>
                    <div className="detail-item-value">{selectedUser.email}</div>
                  </div>
                  <div>
                    <div className="detail-item-label">Address</div>
                    <div className="detail-item-value">{selectedUser.address}</div>
                  </div>
                  <div>
                    <div className="detail-item-label">Role</div>
                    <div className="detail-item-value">
                      <span className={roleBadgeClass(selectedUser.role)}>
                        {ROLE_LABELS[selectedUser.role] || selectedUser.role}
                      </span>
                    </div>
                  </div>

                  {selectedUser.role === 'STORE_OWNER' && (
                    <div
                      style={{
                        marginTop: '0.5rem',
                        padding: '1rem',
                        borderRadius: '10px',
                        background: 'var(--surface-subtle)',
                        border: '1px solid var(--border)',
                      }}
                    >
                      <div className="detail-item-label">Store Owner Rating</div>
                      <div style={{ marginTop: '0.35rem' }}>
                        <RatingDisplay
                          value={selectedUser.rating}
                          count={selectedUser.ratingCount}
                          size={18}
                        />
                      </div>

                      {selectedUser.stores && selectedUser.stores.length > 0 && (
                        <div style={{ marginTop: '0.85rem' }}>
                          <div className="detail-item-label" style={{ marginBottom: '0.4rem' }}>
                            Owned Stores
                          </div>
                          {selectedUser.stores.map((st) => (
                            <div
                              key={st.id}
                              style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                gap: '0.5rem',
                                padding: '0.45rem 0',
                                borderTop: '1px solid var(--border)',
                                fontSize: '0.86rem',
                              }}
                            >
                              <span style={{ fontWeight: 600 }}>{st.name}</span>
                              <RatingDisplay value={st.averageRating} count={st.ratingCount} size={14} />
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setSelectedUser(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function AddUserModal({ onClose, onCreated }) {
  const [form, setForm] = useState({
    name: '',
    email: '',
    address: '',
    password: '',
    role: 'NORMAL_USER',
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const checks = getPasswordChecks(form.password);
  const nameLen = form.name.trim().length;
  const addrLen = form.address.trim().length;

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
      const res = await api.createAdminUser({
        name: form.name.trim(),
        email: form.email.trim(),
        address: form.address.trim(),
        password: form.password,
        role: form.role,
      });
      onCreated(res.message || 'User added successfully.');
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
          <h2>Add New User</h2>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="modal-body">
            {serverError && <div className="alert alert-error">{serverError}</div>}

            <div className="form-group">
              <div className="form-label-row">
                <label htmlFor="add-user-name">Full Name</label>
                <span className={`char-count ${nameLen > 0 && (nameLen < 20 || nameLen > 60) ? 'invalid' : ''}`}>
                  {nameLen} / 20–60
                </span>
              </div>
              <input
                id="add-user-name"
                type="text"
                className={`input ${errors.name ? 'error' : ''}`}
                placeholder="Min 20, max 60 characters"
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              />
              {errors.name && <p className="field-error">{errors.name}</p>}
            </div>

            <div className="form-group">
              <label htmlFor="add-user-email">Email Address</label>
              <input
                id="add-user-email"
                type="email"
                className={`input ${errors.email ? 'error' : ''}`}
                placeholder="user@example.com"
                value={form.email}
                onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
              />
              {errors.email && <p className="field-error">{errors.email}</p>}
            </div>

            <div className="form-group">
              <label htmlFor="add-user-role">Role</label>
              <select
                id="add-user-role"
                className="select"
                value={form.role}
                onChange={(e) => setForm((p) => ({ ...p, role: e.target.value }))}
              >
                <option value="NORMAL_USER">Normal User</option>
                <option value="SYSTEM_ADMIN">System Administrator</option>
                <option value="STORE_OWNER">Store Owner</option>
              </select>
            </div>

            <div className="form-group">
              <div className="form-label-row">
                <label htmlFor="add-user-address">Address</label>
                <span className={`char-count ${addrLen > 400 ? 'invalid' : ''}`}>
                  {addrLen} / 400
                </span>
              </div>
              <textarea
                id="add-user-address"
                className={`textarea ${errors.address ? 'error' : ''}`}
                placeholder="Full address (max 400 characters)"
                value={form.address}
                onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
              />
              {errors.address && <p className="field-error">{errors.address}</p>}
            </div>

            <div className="form-group">
              <label htmlFor="add-user-password">Password</label>
              <input
                id="add-user-password"
                type="password"
                className={`input ${errors.password ? 'error' : ''}`}
                placeholder="8–16 chars, 1 uppercase, 1 special char"
                value={form.password}
                onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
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
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Creating...' : 'Create User'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function AddStoreModal({ storeOwners, onClose, onCreated }) {
  const [form, setForm] = useState({
    name: '',
    email: '',
    address: '',
    ownerId: '',
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const nameLen = form.name.trim().length;
  const addrLen = form.address.trim().length;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');

    const nextErrors = {};
    const nameErr = validateName(form.name, 'Store name');
    const emailErr = validateEmail(form.email);
    const addrErr = validateAddress(form.address);

    if (nameErr) nextErrors.name = nameErr;
    if (emailErr) nextErrors.email = emailErr;
    if (addrErr) nextErrors.address = addrErr;

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      const res = await api.createAdminStore({
        name: form.name.trim(),
        email: form.email.trim(),
        address: form.address.trim(),
        ownerId: form.ownerId ? Number(form.ownerId) : null,
      });
      onCreated(res.message || 'Store added successfully.');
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
          <h2>Add New Store</h2>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="modal-body">
            {serverError && <div className="alert alert-error">{serverError}</div>}

            <div className="form-group">
              <div className="form-label-row">
                <label htmlFor="add-store-name">Store Name</label>
                <span className={`char-count ${nameLen > 0 && (nameLen < 20 || nameLen > 60) ? 'invalid' : ''}`}>
                  {nameLen} / 20–60
                </span>
              </div>
              <input
                id="add-store-name"
                type="text"
                className={`input ${errors.name ? 'error' : ''}`}
                placeholder="Min 20, max 60 characters"
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              />
              {errors.name && <p className="field-error">{errors.name}</p>}
            </div>

            <div className="form-group">
              <label htmlFor="add-store-email">Store Email</label>
              <input
                id="add-store-email"
                type="email"
                className={`input ${errors.email ? 'error' : ''}`}
                placeholder="contact@store.com"
                value={form.email}
                onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
              />
              {errors.email && <p className="field-error">{errors.email}</p>}
            </div>

            <div className="form-group">
              <div className="form-label-row">
                <label htmlFor="add-store-address">Store Address</label>
                <span className={`char-count ${addrLen > 400 ? 'invalid' : ''}`}>
                  {addrLen} / 400
                </span>
              </div>
              <textarea
                id="add-store-address"
                className={`textarea ${errors.address ? 'error' : ''}`}
                placeholder="Full store address (max 400 characters)"
                value={form.address}
                onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
              />
              {errors.address && <p className="field-error">{errors.address}</p>}
            </div>

            <div className="form-group">
              <label htmlFor="add-store-owner">Assign Store Owner (Optional)</label>
              <select
                id="add-store-owner"
                className="select"
                value={form.ownerId}
                onChange={(e) => setForm((p) => ({ ...p, ownerId: e.target.value }))}
              >
                <option value="">— Unassigned —</option>
                {storeOwners.map((owner) => (
                  <option key={owner.id} value={owner.id}>
                    {owner.name} ({owner.email})
                  </option>
                ))}
              </select>
              <p className="field-hint">
                Only users with the Store Owner role can be assigned to a store.
              </p>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Adding...' : 'Add Store'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
