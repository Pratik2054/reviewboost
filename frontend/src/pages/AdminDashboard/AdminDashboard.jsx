import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getAllShops, getAllReviews } from '../../services/api';
import './AdminDashboard.css';

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('shops');
  const [shops,     setShops]     = useState([]);
  const [reviews,   setReviews]   = useState([]);
  const [loading,   setLoading]   = useState(true);

  useEffect(() => {
    Promise.all([getAllShops(), getAllReviews()])
      .then(([shopsRes, revRes]) => {
        setShops(shopsRes.data);
        setReviews(revRes.data);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const logout = () => { localStorage.clear(); navigate('/login'); };

  const totalShops    = shops.length;
  const totalReviews  = reviews.length;
  const avgRating     = reviews.length
    ? (reviews.reduce((sum, r) => sum + r.stars, 0) / reviews.length).toFixed(1)
    : '–';
  const negativeCount = reviews.filter(r => r.sentiment === 'negative').length;

  const renderStars = (n) => '★'.repeat(n) + '☆'.repeat(5 - n);

  return (
    <div className="admin-page">
      <nav className="admin-nav">
        <div className="admin-nav-brand">
          <div className="admin-nav-icon">⭐</div>
          <span className="admin-nav-title">ReviewBoost</span>
          <span className="admin-nav-badge">Admin</span>
        </div>
        <button className="admin-logout-btn" onClick={logout}>Logout</button>
      </nav>

      <div className="admin-main">

        {/* Stats */}
        <div className="stats-row">
          <div className="stat-card">
            <div className="stat-icon blue">🏪</div>
            <div className="stat-info">
              <div className="stat-val">{totalShops}</div>
              <div className="stat-lbl">Total Shops</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon green">💬</div>
            <div className="stat-info">
              <div className="stat-val">{totalReviews}</div>
              <div className="stat-lbl">Total Reviews</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon amber">⭐</div>
            <div className="stat-info">
              <div className="stat-val yellow">{avgRating}</div>
              <div className="stat-lbl">Avg Rating</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon red">⚠️</div>
            <div className="stat-info">
              <div className="stat-val red">{negativeCount}</div>
              <div className="stat-lbl">Negative Reviews</div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="tabs">
          <button className={`tab-btn${activeTab === 'shops'   ? ' active' : ''}`} onClick={() => setActiveTab('shops')}>Shops</button>
          <button className={`tab-btn${activeTab === 'reviews' ? ' active' : ''}`} onClick={() => setActiveTab('reviews')}>Reviews</button>
        </div>

        {loading && <p className="loading-text">Loading...</p>}

        {/* ── Shops Table ── */}
        {!loading && activeTab === 'shops' && (
          <div className="dash-card">
            <h2 className="dash-h2">All Shops ({totalShops})</h2>
            <table className="dash-table">
              <thead>
                <tr>
                  {['QR Code', 'Shop', 'Owner', 'Reviews', 'Avg Rating', 'Google Maps'].map(h => (
                    <th key={h} className="dash-th">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {shops.map(shop => (
                  <tr key={shop.id}>
                    <td className="dash-td">
                      {shop.qr_image ? (
                        <>
                          <img src={shop.qr_image} alt="QR" className="qr-small" />
                          <a href={shop.qr_image} download={`${shop.name}-qr.png`} className="qr-download-link">
                            Download
                          </a>
                        </>
                      ) : '–'}
                    </td>
                    <td className="dash-td">
                      <strong>{shop.name}</strong>
                      {shop.address && <div className="td-sub">{shop.address}</div>}
                    </td>
                    <td className="dash-td">
                      {shop.owner_name}
                      <div className="td-sub">{shop.owner_email}</div>
                    </td>
                    <td className="dash-td">{shop.total_reviews || 0}</td>
                    <td className="dash-td">
                      <span className="stars">{shop.avg_rating ? '★' : ''}</span> {shop.avg_rating || '–'}
                    </td>
                    <td className="dash-td">
                      {shop.place_id ? (
                        <a href={shop.google_maps_url} target="_blank" rel="noopener noreferrer" className="maps-link">
                          View on Maps
                        </a>
                      ) : (
                        <span className="maps-not-linked">Not linked</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* ── Reviews Table ── */}
        {!loading && activeTab === 'reviews' && (
          <div className="dash-card">
            <h2 className="dash-h2">All Reviews ({totalReviews})</h2>
            <table className="dash-table">
              <thead>
                <tr>
                  {['Shop', 'Stars', 'Comment', 'Sentiment', 'Date'].map(h => (
                    <th key={h} className="dash-th">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {reviews.map(r => (
                  <tr key={r.id}>
                    <td className="dash-td">{r.shop_name}</td>
                    <td className="dash-td stars">{renderStars(r.stars)}</td>
                    <td className="dash-td" style={{ maxWidth: 280 }}>{r.comment}</td>
                    <td className="dash-td">
                      <span className={`badge ${r.sentiment}`}>{r.sentiment}</span>
                    </td>
                    <td className="dash-td">{new Date(r.created_at).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

      </div>
    </div>
  );
}
