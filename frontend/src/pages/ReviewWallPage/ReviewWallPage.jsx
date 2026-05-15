import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { getWallData } from '../../services/api';
import { useToast } from '../../components/Toast/Toast';
import './ReviewWallPage.css';

const renderStars = (n) => '★'.repeat(n) + '☆'.repeat(5 - n);

const timeAgo = (dateStr) => {
  const diff = Date.now() - new Date(dateStr).getTime();
  const days = Math.floor(diff / 86400000);
  if (days === 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 30)  return `${days}d ago`;
  if (days < 365) return `${Math.floor(days / 30)}mo ago`;
  return `${Math.floor(days / 365)}y ago`;
};

export default function ReviewWallPage() {
  const { token } = useParams();
  const toast = useToast();
  const [data,    setData]    = useState(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState('');

  useEffect(() => {
    getWallData(token)
      .then(res => setData(res.data))
      .catch(() => setError('This review wall could not be found.'))
      .finally(() => setLoading(false));
  }, [token]);

  if (loading) {
    return (
      <div className="wall-page wall-page-loading">
        <div className="wall-spinner" />
        <p className="wall-loading-txt">Loading reviews…</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="wall-page wall-page-loading">
        <div className="wall-error-icon">😕</div>
        <p className="wall-loading-txt">{error || 'Not found'}</p>
      </div>
    );
  }

  const { shop, reviews } = data;
  const accent = shop.brand_color || '#4F46E5';
  const avgRating = reviews.length
    ? (reviews.reduce((s, r) => s + r.stars, 0) / reviews.length).toFixed(1)
    : null;

  const handleShare = () => {
    const url = window.location.href;
    if (navigator.share) {
      navigator.share({ title: `${shop.name} — Reviews`, url });
    } else {
      navigator.clipboard?.writeText(url).catch(() => {});
      toast('Link copied!', 'success');
    }
  };

  return (
    <div className="wall-page" style={{ '--accent': accent }}>

      {/* ── Hero ── */}
      <div className="wall-hero">
        <div className="wall-hero-bg" style={{ background: `linear-gradient(145deg, #0c0a2e 0%, ${accent}cc 60%, #1e0a4a 100%)` }} />
        <div className="wall-hero-glow" style={{ background: `radial-gradient(circle, ${accent}55 0%, transparent 65%)` }} />

        <div className="wall-hero-inner">
          {shop.logo_url
            ? <img src={shop.logo_url} alt={shop.name} className="wall-logo" />
            : (
              <div className="wall-avatar" style={{ background: `linear-gradient(135deg, ${accent}, #7C3AED)` }}>
                {shop.name.charAt(0).toUpperCase()}
              </div>
            )
          }

          <h1 className="wall-shop-name">{shop.name}</h1>
          {shop.address && <p className="wall-shop-addr">{shop.address}</p>}

          <div className="wall-stats-row">
            <div className="wall-stat-pill">
              <span className="wall-stat-num">{reviews.length}</span>
              <span className="wall-stat-lbl">Reviews</span>
            </div>
            {avgRating && (
              <div className="wall-stat-pill">
                <span className="wall-stat-num">{avgRating} <span className="wall-star">★</span></span>
                <span className="wall-stat-lbl">Avg Rating</span>
              </div>
            )}
          </div>

          <button className="wall-share-btn" onClick={handleShare}>
            <span className="wall-share-icon">↗</span> Share this Wall
          </button>
        </div>
      </div>

      {/* ── Reviews ── */}
      <div className="wall-content">
        {reviews.length === 0 ? (
          <div className="wall-empty">
            <div className="wall-empty-icon">⭐</div>
            <p className="wall-empty-title">No reviews yet</p>
            <p className="wall-empty-sub">Be the first to share your experience</p>
          </div>
        ) : (
          <>
            <div className="wall-section-header">
              <span className="wall-section-line" />
              <span className="wall-section-label">What customers are saying</span>
              <span className="wall-section-line" />
            </div>

            <div className="wall-grid">
              {reviews.map((r, i) => (
                <div
                  key={r.id}
                  className="wall-card"
                  style={{ animationDelay: `${i * 0.07}s`, '--card-accent': accent }}
                >
                  <div className="wall-card-quote">"</div>
                  <div className="wall-card-stars">
                    {[1,2,3,4,5].map(s => (
                      <span key={s} className={s <= r.stars ? 'wstar wstar-on' : 'wstar wstar-off'}>★</span>
                    ))}
                  </div>
                  <p className="wall-card-comment">{r.comment}</p>
                  <div className="wall-card-footer">
                    <div className="wall-card-avatar-sm">
                      {(r.reviewer_name || 'A').charAt(0).toUpperCase()}
                    </div>
                    <div className="wall-card-meta">
                      <span className="wall-card-author">{r.reviewer_name || 'Anonymous'}</span>
                      <span className="wall-card-time">{timeAgo(r.created_at)}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* ── Footer ── */}
      <div className="wall-footer">
        Powered by <strong style={{ color: accent }}>ReviewBoost</strong>
      </div>
    </div>
  );
}
