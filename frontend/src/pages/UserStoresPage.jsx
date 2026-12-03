import React, { useEffect, useState, useCallback } from 'react';
import { Star, RotateCcw, X } from 'lucide-react';
import { api } from '../api/client';
import SortableTable from '../components/SortableTable';
import { RatingDisplay, StarPicker } from '../components/StarRating';

export default function UserStoresPage({ onToast }) {
  const [stores, setStores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ name: '', address: '' });
  const [sortBy, setSortBy] = useState('name');
  const [sortOrder, setSortOrder] = useState('asc');

  const [ratingTarget, setRatingTarget] = useState(null);
  const [selectedRating, setSelectedRating] = useState(0);
  const [savingRating, setSavingRating] = useState(false);

  const fetchStores = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getStores({
        name: filters.name,
        address: filters.address,
        sortBy,
        sortOrder,
      });
      setStores(data.stores || []);
    } catch (err) {
      if (onToast) onToast({ type: 'error', message: err.message });
    } finally {
      setLoading(false);
    }
  }, [filters.name, filters.address, sortBy, sortOrder, onToast]);

  useEffect(() => {
    const timer = setTimeout(fetchStores, 180);
    return () => clearTimeout(timer);
  }, [fetchStores]);

  const openRatingModal = (store) => {
    setRatingTarget(store);
    setSelectedRating(store.userRating || 0);
  };

  const handleSaveRating = async () => {
    if (!ratingTarget || selectedRating < 1 || selectedRating > 5) return;
    setSavingRating(true);
    try {
      const isEdit = ratingTarget.userRating !== null;
      const res = isEdit
        ? await api.updateRating(ratingTarget.id, selectedRating)
        : await api.submitRating(ratingTarget.id, selectedRating);

      setRatingTarget(null);
      if (onToast) onToast({ type: 'success', message: res.message });
      await fetchStores();
    } catch (err) {
      if (onToast) onToast({ type: 'error', message: err.message });
    } finally {
      setSavingRating(false);
    }
  };

  const columns = [
    {
      key: 'name',
      label: 'Store Name',
      sortable: true,
      render: (row) => (
        <div>
          <div style={{ fontWeight: 600 }}>{row.name}</div>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-subtle)' }}>{row.email}</div>
        </div>
      ),
    },
    {
      key: 'address',
      label: 'Address',
      sortable: true,
      className: 'cell-address',
    },
    {
      key: 'overall_rating',
      label: 'Overall Rating',
      sortable: true,
      render: (row) => <RatingDisplay value={row.overallRating} count={row.ratingCount} />,
    },
    {
      key: 'user_rating',
      label: 'Your Submitted Rating',
      sortable: true,
      render: (row) =>
        row.userRating !== null ? (
          <span className="badge badge-user">
            <Star size={12} fill="currentColor" /> {row.userRating} / 5
          </span>
        ) : (
          <span className="badge badge-neutral">Not rated</span>
        ),
    },
    {
      key: 'actions',
      label: 'Action',
      sortable: false,
      render: (row) => (
        <button
          type="button"
          className={`btn btn-sm ${row.userRating !== null ? 'btn-secondary' : 'btn-primary'}`}
          onClick={() => openRatingModal(row)}
        >
          <Star size={14} />
          {row.userRating !== null ? 'Modify Rating' : 'Submit Rating'}
        </button>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Explore &amp; Rate Stores</h1>
          <p>Search registered stores by name or address and submit or update your 1–5 star ratings.</p>
        </div>
      </div>

      <div className="panel">
        <div className="filter-bar">
          <div className="filter-field">
            <label htmlFor="filter-store-name">Search by Store Name</label>
            <input
              id="filter-store-name"
              type="text"
              className="input"
              placeholder="e.g. Artisan Coffee..."
              value={filters.name}
              onChange={(e) => setFilters((prev) => ({ ...prev, name: e.target.value }))}
            />
          </div>
          <div className="filter-field">
            <label htmlFor="filter-store-address">Search by Address</label>
            <input
              id="filter-store-address"
              type="text"
              className="input"
              placeholder="e.g. Pune, Bengaluru..."
              value={filters.address}
              onChange={(e) => setFilters((prev) => ({ ...prev, address: e.target.value }))}
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setFilters({ name: '', address: '' })}
            >
              <RotateCcw size={15} />
              Clear Filters
            </button>
          </div>
        </div>

        <SortableTable
          columns={columns}
          rows={stores}
          sortBy={sortBy}
          sortOrder={sortOrder}
          onSort={(col, order) => {
            setSortBy(col);
            setSortOrder(order);
          }}
          loading={loading}
          emptyMessage="No stores matched your search criteria."
        />
      </div>

      {ratingTarget && (
        <div className="modal-backdrop" onClick={() => setRatingTarget(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{ratingTarget.userRating !== null ? 'Modify Your Rating' : 'Submit Rating'}</h2>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setRatingTarget(null)}
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>
            <div className="modal-body">
              <div style={{ marginBottom: '1rem' }}>
                <div style={{ fontWeight: 700, fontSize: '1.05rem' }}>{ratingTarget.name}</div>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                  {ratingTarget.address}
                </div>
              </div>

              <div className="form-group">
                <label style={{ marginBottom: '0.5rem' }}>Select Rating (1 to 5)</label>
                <StarPicker value={selectedRating} onChange={setSelectedRating} size={32} />
                {selectedRating === 0 && (
                  <p className="field-hint">Click a star to choose your rating.</p>
                )}
              </div>
            </div>
            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setRatingTarget(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-primary"
                disabled={savingRating || selectedRating < 1}
                onClick={handleSaveRating}
              >
                {savingRating
                  ? 'Saving...'
                  : ratingTarget.userRating !== null
                  ? 'Update Rating'
                  : 'Submit Rating'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
