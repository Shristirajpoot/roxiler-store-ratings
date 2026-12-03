import React, { useState } from 'react';
import { Star } from 'lucide-react';

export function RatingDisplay({ value, count, size = 16 }) {
  if (value === null || value === undefined) {
    return <span className="badge badge-neutral">No ratings yet</span>;
  }

  const rounded = Math.round(value);
  return (
    <span className="stars-row" title={`${value} out of 5`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          size={size}
          fill={star <= rounded ? '#f59e0b' : 'none'}
          color={star <= rounded ? '#f59e0b' : '#cbd5e1'}
        />
      ))}
      <span className="rating-value">{Number(value).toFixed(2)}</span>
      {count !== undefined && <span className="rating-count">({count})</span>}
    </span>
  );
}

export function StarPicker({ value, onChange, size = 26 }) {
  const [hovered, setHovered] = useState(0);
  const active = hovered || value || 0;

  return (
    <div className="stars-row" role="radiogroup" aria-label="Select rating from 1 to 5">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          className="star-btn"
          aria-label={`Rate ${star} out of 5`}
          aria-checked={value === star}
          role="radio"
          onMouseEnter={() => setHovered(star)}
          onMouseLeave={() => setHovered(0)}
          onClick={() => onChange(star)}
        >
          <Star
            size={size}
            fill={star <= active ? '#f59e0b' : 'none'}
            color={star <= active ? '#f59e0b' : '#cbd5e1'}
          />
        </button>
      ))}
      {active > 0 && <span className="rating-value">{active} / 5</span>}
    </div>
  );
}
