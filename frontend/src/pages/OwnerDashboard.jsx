import React, { useEffect, useState, useCallback } from 'react';
import { Star, Users, Store, RotateCcw } from 'lucide-react';
import { api } from '../api/client';
import SortableTable from '../components/SortableTable';
import { RatingDisplay } from '../components/StarRating';

export default function OwnerDashboard({ onToast }) {
  const [data, setData] = useState({
    stores: [],
    summary: { averageRating: null, totalRatings: 0, distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 } },
    raters: [],
  });
  const [loading, setLoading] = useState(true);
  const [selectedStoreId, setSelectedStoreId] = useState('');
  const [filters, setFilters] = useState({ name: '', email: '', address: '' });
  const [sortBy, setSortBy] = useState('updated_at');
  const [sortOrder, setSortOrder] = useState('desc');

  const fetchDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getOwnerDashboard({
        storeId: selectedStoreId,
        name: filters.name,
        email: filters.email,
        address: filters.address,
        sortBy,
        sortOrder,
      });
      setData(res);
    } catch (err) {
      if (onToast) onToast({ type: 'error', message: err.message });
    } finally {
      setLoading(false);
    }
  }, [selectedStoreId, filters.name, filters.email, filters.address, sortBy, sortOrder, onToast]);

  useEffect(() => {
    const timer = setTimeout(fetchDashboard, 180);
    return () => clearTimeout(timer);
  }, [fetchDashboard]);

  const columns = [
    {
      key: 'name',
      label: 'Customer Name',
      sortable: true,
      render: (row) => <span style={{ fontWeight: 600 }}>{row.name}</span>,
    },
    { key: 'email', label: 'Email', sortable: true },
    { key: 'address', label: 'Address', sortable: true, className: 'cell-address' },
    ...(data.stores.length > 1
      ? [{ key: 'store_name', label: 'Store', sortable: true, render: (row) => row.storeName }]
      : []),
    {
      key: 'rating',
      label: 'Submitted Rating',
      sortable: true,
      render: (row) => <RatingDisplay value={row.rating} size={15} />,
    },
    {
      key: 'updated_at',
      label: 'Last Updated',
      sortable: true,
      render: (row) =>
        new Date(row.updatedAt).toLocaleDateString(undefined, {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
        }),
    },
  ];

  const { summary } = data;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Store Owner Dashboard</h1>
          <p>Monitor your store&apos;s average rating and view customers who submitted ratings.</p>
        </div>

        {data.stores.length > 1 && (
          <div style={{ minWidth: '240px' }}>
            <select
              aria-label="Filter by Store"
              className="select"
              value={selectedStoreId}
              onChange={(e) => setSelectedStoreId(e.target.value)}
            >
              <option value="">All My Stores ({data.stores.length})</option>
              {data.stores.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div>
            <div className="stat-label">Average Rating</div>
            <div className="stat-value">
              {summary.averageRating !== null ? `${summary.averageRating.toFixed(2)} / 5` : 'N/A'}
            </div>
            <div className="stat-sub">
              {summary.averageRating !== null ? 'Across all submitted ratings' : 'No ratings yet'}
            </div>
          </div>
          <div className="stat-icon amber">
            <Star size={22} />
          </div>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-label">Total Ratings Received</div>
            <div className="stat-value">{summary.totalRatings}</div>
            <div className="stat-sub">Unique customer ratings</div>
          </div>
          <div className="stat-icon indigo">
            <Users size={22} />
          </div>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-label">Assigned Stores</div>
            <div className="stat-value">{data.stores.length}</div>
            <div className="stat-sub">
              {data.stores.length === 1 ? data.stores[0].name : 'Managed under your account'}
            </div>
          </div>
          <div className="stat-icon emerald">
            <Store size={22} />
          </div>
        </div>
      </div>

      {summary.totalRatings > 0 && (
        <div className="dist-card">
          <div style={{ fontWeight: 700, fontSize: '0.95rem', marginBottom: '0.5rem' }}>
            Rating Distribution
          </div>
          {[5, 4, 3, 2, 1].map((star) => {
            const count = summary.distribution[star] || 0;
            const pct = summary.totalRatings > 0 ? Math.round((count / summary.totalRatings) * 100) : 0;
            return (
              <div key={star} className="dist-row">
                <span style={{ fontWeight: 600 }}>{star} ★</span>
                <div className="dist-bar-bg">
                  <div className="dist-bar-fill" style={{ width: `${pct}%` }} />
                </div>
                <span style={{ textAlign: 'right', color: 'var(--text-muted)' }}>{count}</span>
              </div>
            );
          })}
        </div>
      )}

      <div className="panel">
        <div className="panel-header">
          <h2 className="panel-title">Users Who Rated Your Store</h2>
          <span className="badge badge-neutral">{data.raters.length} records</span>
        </div>

        <div className="filter-bar">
          <div className="filter-field">
            <label htmlFor="owner-filter-name">Filter by Name</label>
            <input
              id="owner-filter-name"
              type="text"
              className="input"
              placeholder="Customer name..."
              value={filters.name}
              onChange={(e) => setFilters((prev) => ({ ...prev, name: e.target.value }))}
            />
          </div>
          <div className="filter-field">
            <label htmlFor="owner-filter-email">Filter by Email</label>
            <input
              id="owner-filter-email"
              type="text"
              className="input"
              placeholder="Customer email..."
              value={filters.email}
              onChange={(e) => setFilters((prev) => ({ ...prev, email: e.target.value }))}
            />
          </div>
          <div className="filter-field">
            <label htmlFor="owner-filter-address">Filter by Address</label>
            <input
              id="owner-filter-address"
              type="text"
              className="input"
              placeholder="Customer address..."
              value={filters.address}
              onChange={(e) => setFilters((prev) => ({ ...prev, address: e.target.value }))}
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setFilters({ name: '', email: '', address: '' })}
            >
              <RotateCcw size={15} />
              Clear
            </button>
          </div>
        </div>

        <SortableTable
          columns={columns}
          rows={data.raters}
          sortBy={sortBy}
          sortOrder={sortOrder}
          onSort={(col, order) => {
            setSortBy(col);
            setSortOrder(order);
          }}
          loading={loading}
          rowKey={(row) => row.ratingId}
          emptyMessage="No ratings have been submitted for your store yet."
        />
      </div>
    </div>
  );
}
