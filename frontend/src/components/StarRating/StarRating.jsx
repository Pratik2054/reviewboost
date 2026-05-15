import { useState } from 'react';
import './StarRating.css';

const LABELS = ['', 'Terrible', 'Bad', 'Okay', 'Good', 'Excellent'];

export default function StarRating({ value, onChange, size = 40 }) {
  const [hovered, setHovered] = useState(0);
  const display = hovered || value;

  return (
    <div className="star-rating">
      <div className="star-row">
        {[1, 2, 3, 4, 5].map((star) => (
          <span
            key={star}
            className={`star${star <= display ? ' active' : ''}`}
            style={{ fontSize: size }}
            onMouseEnter={() => setHovered(star)}
            onMouseLeave={() => setHovered(0)}
            onClick={() => onChange(star)}
          >
            ★
          </span>
        ))}
      </div>
      <div className={`star-label${display ? ' has-value' : ''}`}>
        {LABELS[display] || 'Tap a star to rate'}
      </div>
    </div>
  );
}
