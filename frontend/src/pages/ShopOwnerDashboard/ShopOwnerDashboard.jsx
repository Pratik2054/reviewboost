import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { jsPDF } from 'jspdf';
import {
  Chart as ChartJS,
  CategoryScale, LinearScale, PointElement, LineElement,
  Tooltip, Legend, Filler,
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import {
  getMyShops, createShop, deleteShop, updateShop,
  getShopReviews, getNegativeReviews, getGoogleReviews, searchGooglePlace,
  getShopAnalytics, generateReply, saveReply, upgradePlan,
} from '../../services/api';
import { useToast } from '../../components/Toast/Toast';
import './ShopOwnerDashboard.css';

ChartJS.register(
  CategoryScale, LinearScale, PointElement, LineElement,
  Tooltip, Legend, Filler
);

// Extract Google Place ID from a Google Maps URL or raw Place ID string
function extractPlaceId(input) {
  if (!input) return null;
  // Already a bare Place ID (ChIJ...)
  const bare = input.trim();
  if (/^ChIJ[A-Za-z0-9_\-]+$/.test(bare)) return bare;
  // Embedded in a URL  e.g. !1sChIJ...
  const embedded = bare.match(/ChIJ[A-Za-z0-9_\-]+/);
  if (embedded) return embedded[0];
  // place_id= query param
  const param = bare.match(/[?&]place_id=([^&]+)/);
  if (param) return decodeURIComponent(param[1]);
  return null;
}

// Fix Leaflet default marker icon broken by webpack
const MARKER_ICON = L.icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
});

export default function ShopOwnerDashboard() {
  const navigate = useNavigate();
  const toast = useToast();
  const user = JSON.parse(localStorage.getItem('user') || '{}');

  const [activeTab,  setActiveTab]  = useState('shops');
  const [shops,      setShops]      = useState([]);
  const [loading,    setLoading]    = useState(true);

  // Edit shop
  const [editingShop,        setEditingShop]        = useState(null);
  const [editPlaceId,        setEditPlaceId]        = useState('');
  const [editDescription,    setEditDescription]    = useState('');
  const [editServices,       setEditServices]       = useState('');
  const [editServiceInput,   setEditServiceInput]   = useState('');
  const [editServiceList,    setEditServiceList]    = useState([]);
  const [editLogoUrl,        setEditLogoUrl]        = useState('');
  const [editBrandColor,     setEditBrandColor]     = useState('#4F46E5');
  const [editLoading,        setEditLoading]        = useState(false);

  // Google Place search inside the Link Maps modal
  const [placeResults,  setPlaceResults]  = useState([]);
  const [placeSearching,setPlaceSearching]= useState(false);
  const [placeError,    setPlaceError]    = useState('');

  // Plan
  const plan = user.plan || 'free';
  const [showUpgrade, setShowUpgrade] = useState(false);

  // New shop form
  const [showForm,        setShowForm]        = useState(false);
  const [formName,        setFormName]        = useState('');
  const [formAddr,        setFormAddr]        = useState('');
  const [formPlaceId,     setFormPlaceId]     = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formServices,    setFormServices]    = useState('');
  const [serviceInput,    setServiceInput]    = useState('');
  const [serviceList,     setServiceList]     = useState([]);
  const [formLogoUrl,     setFormLogoUrl]     = useState('');
  const [formBrandColor,  setFormBrandColor]  = useState('#4F46E5');
  const [formLoading,   setFormLoading]   = useState(false);
  const [pinMode,       setPinMode]       = useState(false);
  const [customPin,     setCustomPin]     = useState(false);
  const [searchQuery,   setSearchQuery]   = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [showResults,   setShowResults]   = useState(false);
  const [searching,     setSearching]     = useState(false);

  const mapRef             = useRef(null);
  const mapInstanceRef     = useRef(null);
  const markerRef          = useRef(null);
  const searchDebounceRef  = useRef(null);
  const mapClickHandlerRef = useRef(null);

  // Selected shop for reviews
  const [selectedShop,   setSelectedShop]   = useState(null);
  const [reviews,        setReviews]        = useState([]);
  const [negReviews,     setNegReviews]     = useState([]);

  // Google Reviews
  const [gReviews,       setGReviews]       = useState(null);   // null = not fetched yet
  const [gLoading,       setGLoading]       = useState(false);
  const [gError,         setGError]         = useState('');

  // Analytics
  const [analyticsData,    setAnalyticsData]    = useState(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);

  // AI reply drafts keyed by review ID: { [id]: { text, loading, saved } }
  const [replyDrafts, setReplyDrafts] = useState({});

  useEffect(() => { loadShops(); }, []);

  // Init Leaflet map when form opens
  useEffect(() => {
    if (!showForm) return;
    const timer = setTimeout(() => {
      if (!mapRef.current || mapInstanceRef.current) return;

      const map = L.map(mapRef.current).setView([20.5937, 78.9629], 5);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        maxZoom: 19,
      }).addTo(map);
      mapInstanceRef.current = map;

      const marker = L.marker([20.5937, 78.9629], { icon: MARKER_ICON, draggable: true });
      marker.on('dragend', async () => {
        const { lat, lng } = marker.getLatLng();
        const addr = await reverseGeocode(lat, lng);
        if (addr) setFormAddr(addr);
      });
      markerRef.current = marker;
    }, 100);

    return () => {
      clearTimeout(timer);
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [showForm]);

  const reverseGeocode = async (lat, lng) => {
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`,
        { headers: { 'User-Agent': 'ProductReviewApp/1.0' } }
      );
      const data = await res.json();
      return data.display_name || '';
    } catch { return ''; }
  };

  const searchNominatim = async (query) => {
    if (!query || query.length < 3) { setSearchResults([]); setShowResults(false); return; }
    setSearching(true);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&limit=6&countrycodes=in&addressdetails=1`,
        { headers: { 'User-Agent': 'ProductReviewApp/1.0' } }
      );
      const data = await res.json();
      setSearchResults(data);
      setShowResults(data.length > 0);
    } catch { setSearchResults([]); }
    finally { setSearching(false); }
  };

  const handleSearchChange = (e) => {
    const val = e.target.value;
    setSearchQuery(val);
    clearTimeout(searchDebounceRef.current);

    // Jump map to pincode immediately
    const pincodeMatch = val.match(/\b(\d{6})\b/);
    if (pincodeMatch) {
      searchDebounceRef.current = setTimeout(() => searchNominatim(pincodeMatch[1] + ', India'), 300);
      return;
    }
    searchDebounceRef.current = setTimeout(() => searchNominatim(val), 500);
  };

  const selectResult = (result) => {
    setShowResults(false);
    const name = result.name || result.display_name.split(',')[0];
    setSearchQuery(name);
    setFormName(prev => prev || name);
    setFormAddr(result.display_name);
    setCustomPin(false);

    const lat = parseFloat(result.lat);
    const lng = parseFloat(result.lon);
    const map = mapInstanceRef.current;
    const marker = markerRef.current;
    if (map && marker) {
      map.setView([lat, lng], 17);
      marker.setLatLng([lat, lng]);
      if (!map.hasLayer(marker)) marker.addTo(map);
    }
  };

  const togglePinMode = () => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (pinMode) {
      if (mapClickHandlerRef.current) {
        map.off('click', mapClickHandlerRef.current);
        mapClickHandlerRef.current = null;
      }
      map.getContainer().style.cursor = '';
      setPinMode(false);
    } else {
      map.getContainer().style.cursor = 'crosshair';
      setPinMode(true);

      const handler = async (e) => {
        const { lat, lng } = e.latlng;
        map.getContainer().style.cursor = '';
        setPinMode(false);
        map.off('click', handler);
        mapClickHandlerRef.current = null;

        const marker = markerRef.current;
        if (marker) {
          marker.setLatLng([lat, lng]);
          if (!map.hasLayer(marker)) marker.addTo(map);
        }
        setCustomPin(true);
        setFormPlaceId('');
        const addr = await reverseGeocode(lat, lng);
        if (addr) setFormAddr(addr);
      };

      mapClickHandlerRef.current = handler;
      map.on('click', handler);
    }
  };

  const fileToBase64 = (file) => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload  = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

  const loadShops = async () => {
    setLoading(true);
    try { const res = await getMyShops(); setShops(res.data); }
    catch {}
    finally { setLoading(false); }
  };

  const handleCreateShop = async (e) => {
    e.preventDefault();
    setFormLoading(true);
    const servicesStr = serviceList.join(', ');
    try {
      await createShop({
        name:        formName,
        address:     formAddr,
        place_id:    formPlaceId.trim() || undefined,
        description: formDescription.trim() || undefined,
        services:    servicesStr || undefined,
        logo_url:    formLogoUrl || undefined,
        brand_color: formBrandColor !== '#4F46E5' ? formBrandColor : undefined,
      });
      setFormName(''); setFormAddr(''); setFormPlaceId('');
      setFormDescription(''); setFormServices(''); setServiceList([]); setServiceInput('');
      setFormLogoUrl(''); setFormBrandColor('#4F46E5');
      setSearchQuery(''); setCustomPin(false); setPinMode(false);
      setShowForm(false);
      loadShops();
    } catch (err) {
      if (err.response?.data?.error === 'free_limit') {
        setShowUpgrade(true);
      } else {
        toast(err.response?.data?.error || 'Error creating shop', 'error');
      }
    }
    finally { setFormLoading(false); }
  };

  const addService = (val) => {
    const trimmed = val.trim().replace(/,+$/, '').trim();
    if (trimmed && !serviceList.includes(trimmed)) {
      setServiceList(prev => [...prev, trimmed]);
    }
    setServiceInput('');
  };

  const removeService = (idx) => setServiceList(prev => prev.filter((_, i) => i !== idx));

  const openEditShop = (shop) => {
    setEditingShop(shop);
    setEditPlaceId(shop.place_id || '');
    setEditDescription(shop.description || '');
    const existingServices = shop.services ? shop.services.split(',').map(s => s.trim()).filter(Boolean) : [];
    setEditServiceList(existingServices);
    setEditServiceInput('');
    setEditLogoUrl(shop.logo_url || '');
    setEditBrandColor(shop.brand_color || '#4F46E5');
    setPlaceResults([]);
    setPlaceError('');
  };

  const addEditService = (val) => {
    const trimmed = val.trim().replace(/,+$/, '').trim();
    if (trimmed && !editServiceList.includes(trimmed)) {
      setEditServiceList(prev => [...prev, trimmed]);
    }
    setEditServiceInput('');
  };

  const removeEditService = (idx) => setEditServiceList(prev => prev.filter((_, i) => i !== idx));

  const runPlaceSearch = async () => {
    setPlaceSearching(true);
    setPlaceError('');
    setPlaceResults([]);
    try {
      const res = await searchGooglePlace(editingShop.id);
      if (res.data.results.length === 0) {
        setPlaceError('No matching shops found on Google Maps. Try adjusting your shop name or address.');
      } else {
        setPlaceResults(res.data.results);
      }
    } catch (err) {
      setPlaceError(err.response?.data?.error || 'Search failed. Check that Places API is enabled for your Google API key.');
    } finally {
      setPlaceSearching(false);
    }
  };

  const handleUpdateShop = async (e) => {
    e.preventDefault();
    setEditLoading(true);
    try {
      await updateShop(editingShop.id, {
        name:        editingShop.name,
        address:     editingShop.address,
        place_id:    editPlaceId.trim() || undefined,
        description: editDescription.trim() || undefined,
        services:    editServiceList.join(', ') || undefined,
        logo_url:    editLogoUrl || null,
        brand_color: editBrandColor || null,
      });
      setEditingShop(null);
      loadShops();
    } catch { toast('Could not update shop', 'error'); }
    finally { setEditLoading(false); }
  };

  const handleDeleteShop = async (id) => {
    if (!window.confirm('Delete this shop? All reviews will be lost.')) return;
    try { await deleteShop(id); loadShops(); }
    catch { toast('Could not delete shop', 'error'); }
  };

  const openReviews = async (shop) => {
    setSelectedShop(shop);
    setActiveTab('reviews');
    setGReviews(null);
    setGError('');
    setAnalyticsData(null);
    setReplyDrafts({});
    try {
      const [revRes, negRes] = await Promise.all([
        getShopReviews(shop.id),
        getNegativeReviews(shop.id),
      ]);
      setReviews(revRes.data.reviews || []);
      setNegReviews(negRes.data || []);
    } catch {}
  };

  const fetchGoogleReviews = async (shop) => {
    setGLoading(true);
    setGError('');
    try {
      const res = await getGoogleReviews(shop.id);
      setGReviews(res.data);
    } catch (err) {
      setGError(err.response?.data?.error || 'Failed to fetch Google reviews.');
    } finally {
      setGLoading(false);
    }
  };


  const fetchAnalytics = async (shop) => {
    setAnalyticsLoading(true);
    setAnalyticsData(null);
    try {
      const res = await getShopAnalytics(shop.id);
      setAnalyticsData(res.data);
    } catch {}
    finally { setAnalyticsLoading(false); }
  };

  const handleGenerateReply = async (review) => {
    setReplyDrafts(prev => ({ ...prev, [review.id]: { text: '', loading: true, saved: false } }));
    try {
      const res = await generateReply({
        shopName:     selectedShop.name,
        stars:        review.stars,
        comment:      review.comment,
        reviewerName: review.reviewer_name || null,
      });
      setReplyDrafts(prev => ({ ...prev, [review.id]: { text: res.data.reply, loading: false, saved: false } }));
    } catch {
      setReplyDrafts(prev => ({ ...prev, [review.id]: { text: '', loading: false, saved: false } }));
    }
  };

  const handleSaveReply = async (reviewId, text) => {
    try {
      await saveReply(selectedShop.id, reviewId, text);
      setReplyDrafts(prev => ({ ...prev, [reviewId]: { ...prev[reviewId], saved: true } }));
      setNegReviews(prev => prev.map(r => r.id === reviewId ? { ...r, owner_reply: text } : r));
    } catch { toast('Could not save reply', 'error'); }
  };

  const downloadQrPdf = (shop) => {
    const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const W = 210, H = 297;

    // Background
    pdf.setFillColor(248, 250, 255);
    pdf.rect(0, 0, W, H, 'F');

    // Purple header band
    pdf.setFillColor(79, 70, 229);
    pdf.rect(0, 0, W, 55, 'F');

    // Brand name
    pdf.setTextColor(255, 255, 255);
    pdf.setFontSize(13);
    pdf.setFont('helvetica', 'normal');
    pdf.text('ReviewBoost', W / 2, 22, { align: 'center' });

    // Shop name
    pdf.setFontSize(22);
    pdf.setFont('helvetica', 'bold');
    pdf.text(shop.name, W / 2, 40, { align: 'center' });

    // Subtitle
    pdf.setTextColor(79, 70, 229);
    pdf.setFontSize(14);
    pdf.setFont('helvetica', 'normal');
    pdf.text('Scan to share your experience', W / 2, 72, { align: 'center' });

    // QR code image
    if (shop.qr_image) {
      const qrSize = 110;
      const qrX = (W - qrSize) / 2;
      pdf.setFillColor(255, 255, 255);
      pdf.roundedRect(qrX - 8, 80, qrSize + 16, qrSize + 16, 8, 8, 'F');
      pdf.addImage(shop.qr_image, 'PNG', qrX, 88, qrSize, qrSize);
    }

    // Instructions
    pdf.setTextColor(100, 116, 139);
    pdf.setFontSize(11);
    pdf.text('Point your phone camera at the QR code', W / 2, 218, { align: 'center' });
    pdf.text('No app needed — works on any smartphone', W / 2, 227, { align: 'center' });

    // Address
    if (shop.address) {
      pdf.setFontSize(10);
      pdf.setTextColor(148, 163, 184);
      const addr = shop.address.length > 60 ? shop.address.slice(0, 57) + '…' : shop.address;
      pdf.text(addr, W / 2, 248, { align: 'center' });
    }

    // Footer
    pdf.setFillColor(79, 70, 229);
    pdf.rect(0, H - 20, W, 20, 'F');
    pdf.setTextColor(255, 255, 255);
    pdf.setFontSize(9);
    pdf.text('Powered by ReviewBoost · reviewboost.app', W / 2, H - 8, { align: 'center' });

    pdf.save(`${shop.name.replace(/\s+/g, '-')}-review-qr.pdf`);
  };

  const logout = () => { localStorage.clear(); navigate('/login'); };

  const renderStars = (n) => '★'.repeat(n) + '☆'.repeat(5 - n);

  return (
    <div className="owner-page">

      {/* Nav */}
      <nav className="owner-nav">
        <div className="owner-nav-brand">
          <div className="owner-nav-icon">⭐</div>
          <span className="owner-nav-title">ReviewBoost</span>
        </div>
        <div className="owner-nav-user">
          <span className="owner-nav-name">{user.name}</span>
          <span className={`plan-badge plan-badge-${plan}`} onClick={() => plan === 'free' && setShowUpgrade(true)}>
            {plan === 'pro' ? '⚡ Pro' : '✦ Free'}
          </span>
          <button className="owner-logout-btn" onClick={logout}>Logout</button>
        </div>
      </nav>

      {/* Hero greeting */}
      <div className="owner-hero">
        <div className="owner-hero-glow owner-hero-glow-1" />
        <div className="owner-hero-glow owner-hero-glow-2" />
        <div className="owner-hero-content">
          <p className="owner-hero-greeting">Welcome back, {user.name?.split(' ')[0] || user.name} 👋</p>
          <p className="owner-hero-sub">Manage your shops, track reviews and grow on Google Maps</p>
        </div>
      </div>

      <div className="owner-main">

        {/* Tabs */}
        <div className="tabs">
          <button className={`tab-btn${activeTab === 'shops' ? ' active' : ''}`} onClick={() => setActiveTab('shops')}>
            My Shops
          </button>
          {selectedShop && (
            <button className={`tab-btn${activeTab === 'reviews' ? ' active' : ''}`} onClick={() => setActiveTab('reviews')}>
              Reviews – {selectedShop.name}
            </button>
          )}
          {selectedShop && (
            <button className={`tab-btn${activeTab === 'negative' ? ' active' : ''}`} onClick={() => setActiveTab('negative')}>
              Negative Inbox
              {negReviews.length > 0 && <span className="tab-badge">{negReviews.length}</span>}
            </button>
          )}
          {selectedShop && (
            <button
              className={`tab-btn${activeTab === 'analytics' ? ' active' : ''}`}
              onClick={() => {
                setActiveTab('analytics');
                if (!analyticsData && !analyticsLoading) fetchAnalytics(selectedShop);
              }}
            >
              📈 Analytics
            </button>
          )}
          {selectedShop?.place_id && (
            <button
              className={`tab-btn${activeTab === 'google' ? ' active' : ''}`}
              onClick={() => {
                setActiveTab('google');
                if (!gReviews && !gLoading) fetchGoogleReviews(selectedShop);
              }}
            >
              ⭐ Google Reviews
            </button>
          )}
        </div>

        {/* ── Shops Tab ── */}
        {activeTab === 'shops' && (
          <>
            <div className="section-header">
              <h2 className="section-h2">Your Shops</h2>
              <button className="btn btn-primary" onClick={() => setShowForm(true)}>
                + Add Shop
              </button>
            </div>

            {loading ? (
              <p className="loading-text">Loading...</p>
            ) : (
              <div className="shop-grid">
                {shops.map(shop => (
                  <div key={shop.id} className="shop-card">
                    {/* Card header */}
                    <div className="shop-card-header">
                      <div className="shop-card-avatar">{shop.name.charAt(0).toUpperCase()}</div>
                      {shop.place_id
                        ? <div className="shop-maps-badge">🗺 Maps Linked</div>
                        : <div className="shop-maps-badge shop-maps-badge-unlinked">🔗 Not Linked</div>
                      }
                    </div>

                    {/* QR Code */}
                    {shop.qr_image && (
                      <div className="shop-qr-section">
                        <div className="shop-qr-frame">
                          <img src={shop.qr_image} alt="QR" className="shop-qr-img" />
                        </div>
                        <span className="shop-qr-label">Scan to Review</span>
                      </div>
                    )}

                    {/* Info */}
                    <div className="shop-card-name">{shop.name}</div>
                    {shop.address && <div className="shop-card-addr">{shop.address}</div>}

                    {/* Stats */}
                    <div className="shop-stat-row">
                      <div className="shop-stat">
                        <div className="shop-stat-icon">⭐</div>
                        <div className="shop-stat-val">{shop.avg_rating || '–'}</div>
                        <div className="shop-stat-lbl">Rating</div>
                      </div>
                      <div className="shop-stat">
                        <div className="shop-stat-icon">💬</div>
                        <div className="shop-stat-val">{shop.total_reviews || 0}</div>
                        <div className="shop-stat-lbl">Reviews</div>
                      </div>
                      <div className="shop-stat">
                        <div className="shop-stat-icon">⚠️</div>
                        <div className="shop-stat-val red">{shop.negative_count || 0}</div>
                        <div className="shop-stat-lbl">Private</div>
                      </div>
                    </div>

                    {/* Primary actions */}
                    <div className="shop-primary-actions shop-primary-actions-3">
                      <button className="shop-action shop-action-reviews" onClick={() => openReviews(shop)}>
                        📊 Reviews
                      </button>
                      <a href={shop.qr_url} target="_blank" rel="noopener noreferrer" className="shop-action shop-action-preview">
                        👁 Preview
                      </a>
                      <a href={`/wall/${shop.qr_token}`} target="_blank" rel="noopener noreferrer" className="shop-action shop-action-wall">
                        🏆 Wall
                      </a>
                    </div>

                    {/* Secondary actions */}
                    <div className="shop-secondary-actions">
                      <button className="shop-action-sm shop-action-edit" onClick={() => openEditShop(shop)}>
                        ✏️ Edit
                      </button>
                      {shop.qr_image && (
                        <button className="shop-action-sm shop-action-dl" onClick={() => downloadQrPdf(shop)}>
                          📄 PDF
                        </button>
                      )}
                      <button className="shop-action-sm shop-action-delete" onClick={() => handleDeleteShop(shop.id)}>
                        🗑 Delete
                      </button>
                    </div>
                  </div>
                ))}
                {shops.length === 0 && <p className="empty-text">No shops yet. Add your first shop!</p>}
              </div>
            )}

            {/* Edit panel moved to modal outside owner-main */}
          </>
        )}

        {/* ── Reviews Tab ── */}
        {activeTab === 'reviews' && selectedShop && (
          <>
            <h2 className="section-h2">Reviews for {selectedShop.name}</h2>

            <div className="dash-card">
              {reviews.length === 0 && <p className="empty-text">No reviews yet.</p>}
              {reviews.map(r => (
                <div key={r.id} className="review-item">
                  <div className="review-item-header">
                    <span className="review-stars">{renderStars(r.stars)}</span>
                    <span className={`review-badge ${r.sentiment}`}>{r.sentiment}</span>
                  </div>
                  {r.reviewer_name && <p className="review-author">{r.reviewer_name}</p>}
                  <p className="review-comment">{r.comment}</p>
                  <p className="review-date">{new Date(r.created_at).toLocaleString()}</p>
                </div>
              ))}
            </div>
          </>
        )}

        {/* ── Negative Inbox Tab ── */}
        {activeTab === 'negative' && selectedShop && (
          <>
            <h2 className="negative-inbox-title">
              Negative Reviews Inbox – {selectedShop.name}
            </h2>
            <p className="negative-inbox-desc">
              These reviews were NOT posted to Google Maps. They were sent directly to you so you can improve.
            </p>
            <div className="dash-card">
              {negReviews.length === 0 && <p className="empty-text">No negative reviews yet.</p>}
              {negReviews.map(r => {
                const draft = replyDrafts[r.id];
                return (
                  <div key={r.id} className="review-item">
                    <div className="review-item-meta">
                      <span className="review-stars">{renderStars(r.stars)}</span>
                      <span className="review-private-label">Private Feedback</span>
                    </div>
                    {r.reviewer_name && <p className="review-author">{r.reviewer_name}</p>}
                    <p className="review-comment">{r.comment}</p>
                    <p className="review-date">{new Date(r.created_at).toLocaleDateString()}</p>

                    {/* Saved reply display */}
                    {r.owner_reply && !draft && (
                      <div className="reply-saved-box">
                        <div className="reply-saved-label">Your reply</div>
                        <p className="reply-saved-text">{r.owner_reply}</p>
                        <button className="reply-edit-btn" onClick={() => setReplyDrafts(prev => ({ ...prev, [r.id]: { text: r.owner_reply, loading: false, saved: false } }))}>
                          Edit
                        </button>
                      </div>
                    )}

                    {/* AI Reply UI */}
                    {!draft && !r.owner_reply && (
                      <button
                        className="reply-generate-btn"
                        onClick={() => handleGenerateReply(r)}
                      >
                        ✨ Generate AI Reply
                      </button>
                    )}

                    {draft?.loading && (
                      <div className="reply-loading">Generating reply…</div>
                    )}

                    {draft && !draft.loading && (
                      <div className="reply-draft-box">
                        <div className="reply-draft-label">AI Draft — edit before saving</div>
                        <textarea
                          className="reply-textarea"
                          value={draft.text}
                          onChange={e => setReplyDrafts(prev => ({ ...prev, [r.id]: { ...prev[r.id], text: e.target.value, saved: false } }))}
                          rows={4}
                        />
                        <div className="reply-actions">
                          <button
                            className="reply-save-btn"
                            onClick={() => handleSaveReply(r.id, draft.text)}
                            disabled={draft.saved}
                          >
                            {draft.saved ? '✓ Saved' : 'Save Reply'}
                          </button>
                          <button
                            className="reply-copy-btn"
                            onClick={() => navigator.clipboard.writeText(draft.text)}
                          >
                            Copy
                          </button>
                          <button
                            className="reply-discard-btn"
                            onClick={() => setReplyDrafts(prev => { const n = { ...prev }; delete n[r.id]; return n; })}
                          >
                            Discard
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* ── Analytics Tab ── */}
        {activeTab === 'analytics' && selectedShop && (
          <>
            <h2 className="section-h2">Analytics — {selectedShop.name}</h2>

            {analyticsLoading && (
              <div className="dash-card" style={{ textAlign: 'center', padding: '48px 20px' }}>
                <div className="gr-spinner" />
                <p style={{ color: '#64748B', marginTop: 14 }}>Loading analytics…</p>
              </div>
            )}

            {analyticsData && !analyticsLoading && (() => {
              const { stats, reviews_per_day, rating_distribution, peak_hours } = analyticsData;

              // Fill in all 30 days for the trend line
              const today = new Date();
              const dayLabels = Array.from({ length: 30 }, (_, i) => {
                const d = new Date(today);
                d.setDate(d.getDate() - (29 - i));
                return d.toISOString().slice(0, 10);
              });
              const dayMap = Object.fromEntries(reviews_per_day.map(r => [r.date?.slice(0, 10), r.count]));
              const dayCounts = dayLabels.map(d => dayMap[d] || 0);

              const lineData = {
                labels: dayLabels.map(d => d.slice(5)),
                datasets: [{
                  label: 'Reviews',
                  data: dayCounts,
                  borderColor: '#6366F1',
                  backgroundColor: 'rgba(99,102,241,0.08)',
                  fill: true,
                  tension: 0.4,
                  pointRadius: 3,
                  pointBackgroundColor: '#6366F1',
                }],
              };

              const chartOpts = (title) => ({
                responsive: true,
                plugins: {
                  legend: { display: false },
                  tooltip: { mode: 'index', intersect: false },
                },
                scales: {
                  x: { grid: { display: false }, ticks: { color: '#94A3B8', font: { size: 11 } } },
                  y: { beginAtZero: true, grid: { color: 'rgba(226,232,240,0.6)' }, ticks: { color: '#94A3B8', font: { size: 11 }, precision: 0 } },
                },
              });

              return (
                <>
                  {/* Stat cards */}
                  <div className="analytics-stat-row">
                    <div className="analytics-stat-card">
                      <div className="analytics-stat-icon" style={{ background: 'linear-gradient(135deg, #EEF2FF, #E0E7FF)' }}>💬</div>
                      <div className="analytics-stat-val" style={{ color: '#4F46E5' }}>{stats.total}</div>
                      <div className="analytics-stat-lbl">Total Reviews</div>
                    </div>
                    <div className="analytics-stat-card">
                      <div className="analytics-stat-icon" style={{ background: 'linear-gradient(135deg, #FFFBEB, #FEF3C7)' }}>⭐</div>
                      <div className="analytics-stat-val" style={{ color: '#D97706' }}>{stats.avg_rating || '–'}</div>
                      <div className="analytics-stat-lbl">Avg Rating</div>
                    </div>
                    <div className="analytics-stat-card">
                      <div className="analytics-stat-icon" style={{ background: 'linear-gradient(135deg, #ECFDF5, #D1FAE5)' }}>👍</div>
                      <div className="analytics-stat-val" style={{ color: '#059669' }}>{stats.positive_count}</div>
                      <div className="analytics-stat-lbl">Positive</div>
                    </div>
                    <div className="analytics-stat-card">
                      <div className="analytics-stat-icon" style={{ background: 'linear-gradient(135deg, #FFF1F2, #FFE4E6)' }}>⚠️</div>
                      <div className="analytics-stat-val" style={{ color: '#E11D48' }}>{stats.negative_count}</div>
                      <div className="analytics-stat-lbl">Private</div>
                    </div>
                  </div>

                  {/* Chart */}
                  <div className="analytics-chart-card">
                    <div className="analytics-chart-title">Reviews — Last 30 Days</div>
                    <Line data={lineData} options={chartOpts('trend')} />
                  </div>
                </>
              );
            })()}

            {analyticsData?.stats?.total === 0 && !analyticsLoading && (
              <div className="dash-card" style={{ textAlign: 'center', padding: '48px 20px' }}>
                <p style={{ color: '#64748B' }}>No reviews yet — analytics will appear once customers start reviewing.</p>
              </div>
            )}
          </>
        )}

        {/* ── Google Reviews Tab ── */}
        {activeTab === 'google' && selectedShop && (
          <>
            <h2 className="section-h2">Google Reviews — {selectedShop.name}</h2>

            {gLoading && (
              <div className="dash-card" style={{ textAlign: 'center', padding: '48px 20px' }}>
                <div className="gr-spinner" />
                <p style={{ color: '#64748B', marginTop: 14 }}>Fetching from Google Maps…</p>
              </div>
            )}

            {gError && (
              <div className="gr-error-box">
                <div className="gr-error-icon">⚠️</div>
                <div>
                  <div className="gr-error-title">Could not fetch Google reviews</div>
                  <div className="gr-error-msg">{gError}</div>
                  <button className="gr-retry-btn" onClick={() => fetchGoogleReviews(selectedShop)}>
                    Retry
                  </button>
                </div>
              </div>
            )}

            {gReviews && !gLoading && (
              <div className="dash-card">
                {/* Rating summary */}
                <div className="gr-summary">
                  <div className="gr-summary-left">
                    <div className="gr-big-rating">{gReviews.rating ?? '–'}</div>
                    <div className="gr-summary-stars">
                      {[1,2,3,4,5].map(i => (
                        <span key={i} style={{ color: i <= Math.round(gReviews.rating || 0) ? '#F59E0B' : 'rgba(255,255,255,0.3)' }}>★</span>
                      ))}
                    </div>
                    <div className="gr-summary-total">
                      {gReviews.total?.toLocaleString() || '–'} ratings on Google
                    </div>
                  </div>
                  <div className="gr-summary-right">
                    <div className="gr-summary-label">Your Google Maps rating</div>
                    <a
                      href={`https://www.google.com/maps/place/?q=place_id:${selectedShop.place_id}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="gr-open-maps-btn"
                    >
                      Open on Google Maps →
                    </a>
                    <button className="gr-refresh-btn" onClick={() => { setGReviews(null); fetchGoogleReviews(selectedShop); }}>
                      ↻ Refresh
                    </button>
                  </div>
                </div>

                {/* Review list */}
                <div className="gr-list">
                  {(!gReviews.reviews || gReviews.reviews.length === 0) && (
                    <p className="empty-text">No reviews found on Google yet.</p>
                  )}
                  {gReviews.reviews?.map((r, i) => (
                    <div key={i} className="gr-item">
                      <div className="gr-item-header">
                        {r.profile_photo_url
                          ? <img src={r.profile_photo_url} alt={r.author_name} className="gr-avatar-img" />
                          : <div className="gr-avatar">{r.author_name?.charAt(0)?.toUpperCase()}</div>
                        }
                        <div className="gr-item-meta">
                          <div className="gr-author">{r.author_name}</div>
                          <div className="gr-time">{r.relative_time_description}</div>
                        </div>
                        <div className="gr-item-stars">
                          {[1,2,3,4,5].map(s => (
                            <span key={s} style={{ color: s <= r.rating ? '#F59E0B' : '#E5E7EB', fontSize: 14 }}>★</span>
                          ))}
                        </div>
                      </div>
                      {r.text && <p className="gr-text">{r.text}</p>}
                    </div>
                  ))}
                </div>

                <p className="gr-note">
                  Showing up to 5 most relevant reviews via Google Places API
                </p>
              </div>
            )}
          </>
        )}

      </div>

      {/* ── Add Shop Modal ── */}
      {showForm && (
        <div className="asm-overlay" onClick={e => e.target === e.currentTarget && setShowForm(false)}>
          <div className="asm-modal">

            {/* Header */}
            <div className="asm-header">
              <div className="asm-header-left">
                <div className="asm-header-icon">🏪</div>
                <div>
                  <h3 className="asm-title">Add New Shop</h3>
                  <p className="asm-sub">Set up your location and generate a QR code instantly</p>
                </div>
              </div>
              <button className="asm-close" onClick={() => setShowForm(false)}>✕</button>
            </div>

            {/* Scrollable body */}
            <form className="asm-body" id="add-shop-form" onSubmit={handleCreateShop}>

              {/* Step 1 — Location */}
              <div className="asm-section">
                <div className="asm-section-head">
                  <div className="asm-step-num">1</div>
                  <span className="asm-step-label">Find Your Location</span>
                </div>
                <div className="maps-search-wrap">
                  <div className="maps-search-box">
                    <span className="maps-search-icon">🔍</span>
                    <input
                      className="maps-search-input"
                      value={searchQuery}
                      onChange={handleSearchChange}
                      onFocus={() => searchResults.length > 0 && setShowResults(true)}
                      onBlur={() => setTimeout(() => setShowResults(false), 200)}
                      placeholder="Type shop name, address, or 6-digit pincode…"
                      autoComplete="off"
                    />
                    {searching && <span className="maps-searching">Searching…</span>}
                  </div>
                  {showResults && (
                    <div className="search-results">
                      {searchResults.map((r, i) => (
                        <div key={i} className="search-result-item" onMouseDown={() => selectResult(r)}>
                          <div className="search-result-name">{r.name || r.display_name.split(',')[0]}</div>
                          <div className="search-result-addr">{r.display_name}</div>
                        </div>
                      ))}
                    </div>
                  )}
                  <p className="maps-search-hint">Powered by OpenStreetMap · Free, no billing required</p>
                  <div ref={mapRef} className={`maps-embed${pinMode ? ' maps-embed-crosshair' : ''}`} />
                  <button type="button" className={`pin-mode-btn${pinMode ? ' active' : ''}`} onClick={togglePinMode}>
                    {pinMode
                      ? '✕ Click anywhere on the map to pin — click here to cancel'
                      : '📍 Not in search results? Click here then tap map to pin location'}
                  </button>
                </div>
              </div>

              {/* Step 2 — Shop Details */}
              <div className="asm-section">
                <div className="asm-section-head">
                  <div className="asm-step-num">2</div>
                  <span className="asm-step-label">Shop Details</span>
                </div>
                <div className="owner-form">
                  <input className="owner-input" placeholder="Shop Name *" value={formName} onChange={e => setFormName(e.target.value)} required />
                  <input className="owner-input" placeholder="Address" value={formAddr} onChange={e => setFormAddr(e.target.value)} />
                  {customPin && (
                    <div className="place-id-custom">
                      <span className="place-id-custom-icon">📍</span>
                      <span>Custom location pinned on map</span>
                      <span className="place-id-custom-note">Drag the pin to fine-tune</span>
                      <button type="button" className="place-id-clear" onClick={() => { setCustomPin(false); markerRef.current?.remove(); setFormAddr(''); }}>✕</button>
                    </div>
                  )}
                  <textarea
                    className="owner-input"
                    placeholder="Business description — e.g. A family-run bakery specialising in fresh sourdough breads and custom cakes"
                    value={formDescription}
                    onChange={e => setFormDescription(e.target.value)}
                    rows={3}
                    style={{ resize: 'vertical', fontFamily: 'inherit' }}
                  />
                  <div className="asm-field-label">Services <span className="asm-field-hint">(type and press Enter or comma)</span></div>
                  <div className="owner-input asm-tag-box" onClick={() => document.getElementById('service-input').focus()}>
                    {serviceList.map((s, i) => (
                      <span key={i} className="asm-tag">
                        {s}
                        <button type="button" className="asm-tag-remove" onClick={() => removeService(i)}>×</button>
                      </span>
                    ))}
                    <input
                      id="service-input"
                      className="asm-tag-input"
                      placeholder={serviceList.length === 0 ? 'e.g. Haircut, Facial, Manicure…' : ''}
                      value={serviceInput}
                      onChange={e => setServiceInput(e.target.value)}
                      onKeyDown={e => {
                        if (e.key === 'Enter') { e.preventDefault(); addService(serviceInput); }
                        if (e.key === ',')     { e.preventDefault(); addService(serviceInput); }
                        if (e.key === 'Backspace' && !serviceInput && serviceList.length) removeService(serviceList.length - 1);
                      }}
                      onBlur={() => { if (serviceInput.trim()) addService(serviceInput); }}
                    />
                  </div>
                </div>
              </div>

              {/* Step 3 — Branding */}
              <div className="asm-section">
                <div className="asm-section-head">
                  <div className="asm-step-num">3</div>
                  <span className="asm-step-label">Branding</span>
                  <span className="asm-optional">optional · shown on customer review page</span>
                </div>
                <div className="asm-branding-row">
                  <div className="asm-branding-logo">
                    <div className="asm-field-label">Logo</div>
                    {formLogoUrl ? (
                      <div className="asm-logo-preview">
                        <img src={formLogoUrl} alt="logo" />
                        <button type="button" className="asm-logo-remove" onClick={() => setFormLogoUrl('')}>✕ Remove</button>
                      </div>
                    ) : (
                      <label className="asm-logo-upload">
                        <span className="asm-logo-upload-icon">☁</span>
                        <span className="asm-logo-upload-txt">Click to upload PNG / SVG</span>
                        <input
                          type="file"
                          accept="image/*"
                          style={{ display: 'none' }}
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (file) setFormLogoUrl(await fileToBase64(file));
                          }}
                        />
                      </label>
                    )}
                  </div>
                  <div className="asm-branding-color">
                    <div className="asm-field-label">Brand Color</div>
                    <div className="asm-color-wrap">
                      <input
                        type="color"
                        value={formBrandColor}
                        onChange={e => setFormBrandColor(e.target.value)}
                        className="asm-color-input"
                      />
                      <span className="asm-color-hex">{formBrandColor}</span>
                    </div>
                  </div>
                </div>
              </div>

            </form>

            {/* Footer */}
            <div className="asm-footer">
              <button type="button" className="asm-cancel-btn" onClick={() => setShowForm(false)}>Cancel</button>
              <button type="submit" form="add-shop-form" className="asm-submit-btn" disabled={formLoading}>
                {formLoading ? 'Creating…' : '✨ Create Shop & Generate QR'}
              </button>
            </div>

          </div>
        </div>
      )}

      {/* ── Upgrade Modal ── */}
      {showUpgrade && (
        <div className="lm-overlay" onClick={e => e.target === e.currentTarget && setShowUpgrade(false)}>
          <div className="lm-modal" style={{ maxWidth: 440 }}>
            <div className="lm-modal-header">
              <div>
                <div className="lm-modal-title">Upgrade to Pro</div>
                <div className="lm-modal-shop">Unlock unlimited shops & more</div>
              </div>
              <button className="lm-modal-close" onClick={() => setShowUpgrade(false)}>✕</button>
            </div>
            <div className="lm-modal-body">
              <div className="upgrade-features">
                {[
                  ['⚡', 'Unlimited shops'],
                  ['🎨', 'Custom branding (logo + color) on review page'],
                  ['🏆', 'Public review wall'],
                  ['📈', 'Advanced analytics'],
                  ['✨', 'AI reply to negative reviews'],
                  ['📧', 'Weekly AI insight email'],
                ].map(([icon, feat]) => (
                  <div key={feat} className="upgrade-feature">
                    <span className="upgrade-feature-icon">{icon}</span>
                    <span>{feat}</span>
                  </div>
                ))}
              </div>
              <a
                href="mailto:hello@reviewboost.app?subject=Upgrade to Pro"
                className="owner-submit-btn"
                style={{ display: 'block', textAlign: 'center', textDecoration: 'none', marginTop: 8 }}
              >
                Contact Us to Upgrade →
              </a>
              <p style={{ fontSize: 12, color: '#94A3B8', textAlign: 'center', marginTop: 10 }}>
                Or ask your admin to upgrade your account from the admin panel.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ── Link Maps Modal ── */}
      {editingShop && (
        <div className="lm-overlay" onClick={e => e.target === e.currentTarget && setEditingShop(null)}>
          <div className="lm-modal">
            <div className="lm-modal-header">
              <div>
                <div className="lm-modal-title">Link to Google Maps</div>
                <div className="lm-modal-shop">{editingShop.name}</div>
              </div>
              <button className="lm-modal-close" onClick={() => setEditingShop(null)}>✕</button>
            </div>

            <div className="lm-modal-body">
              <div className="lm-modal-info">
                <span className="lm-modal-info-icon">💡</span>
                Once linked, customers who leave a positive review will be sent directly to your Google Maps write-review page — boosting your public rating automatically.
              </div>

              {/* ── Step 1: confirmed state ── */}
              {editPlaceId ? (
                <div className="lm-confirmed">
                  <div className="lm-confirmed-icon">✅</div>
                  <div className="lm-confirmed-body">
                    <div className="lm-confirmed-title">Google Place ID linked!</div>
                    <code className="place-id-code" style={{ fontSize: 12 }}>{editPlaceId}</code>
                  </div>
                  <button type="button" className="place-id-clear" onClick={() => { setEditPlaceId(''); setPlaceResults([]); }}>✕</button>
                </div>
              ) : (
                <>
                  {/* ── Auto-search ── */}
                  <div className="lm-search-section">
                    <div className="lm-search-label">Option 1 — Auto-search (Recommended)</div>
                    <p className="lm-search-hint">
                      We'll search Google Maps for "<strong>{editingShop.name}</strong>" and show you matching results to pick from.
                    </p>
                    <button
                      type="button"
                      className="lm-search-btn"
                      onClick={runPlaceSearch}
                      disabled={placeSearching}
                    >
                      {placeSearching ? '🔍 Searching Google Maps…' : '🔍 Find My Shop on Google'}
                    </button>

                    {placeError && (
                      <div className="lm-search-error">{placeError}</div>
                    )}

                    {placeResults.length > 0 && (
                      <div className="lm-place-results">
                        <div className="lm-place-results-label">Select your shop:</div>
                        {placeResults.map((p, i) => (
                          <div key={i} className="lm-place-result">
                            <div className="lm-place-result-info">
                              <div className="lm-place-result-name">{p.name}</div>
                              <div className="lm-place-result-addr">{p.address}</div>
                              {p.rating && (
                                <div className="lm-place-result-rating">
                                  ⭐ {p.rating} · {p.total_ratings?.toLocaleString()} reviews on Google
                                </div>
                              )}
                            </div>
                            <button
                              type="button"
                              className="lm-place-select-btn"
                              onClick={() => { setEditPlaceId(p.place_id); setPlaceResults([]); }}
                            >
                              Select
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* ── Manual paste ── */}
                  <div className="lm-divider"><span>or paste manually</span></div>

                  <div className="lm-manual-section">
                    <div className="lm-search-label">Option 2 — Paste from address bar</div>
                    <p className="lm-search-hint">
                      Open Google Maps, find your shop, copy the URL from the <strong>browser address bar</strong> (not the Share button), and paste below.
                    </p>
                    <input
                      className="owner-input"
                      placeholder="Paste full Google Maps URL or Place ID (ChIJ…)"
                      onChange={e => {
                        const extracted = extractPlaceId(e.target.value);
                        if (extracted) setEditPlaceId(extracted);
                      }}
                      style={{ width: '100%', boxSizing: 'border-box' }}
                    />
                    <p className="lm-manual-note">
                      ⚠️ Shortened links (maps.app.goo.gl) don't contain the Place ID — use the address bar URL instead.
                    </p>
                  </div>
                </>
              )}

              <div className="lm-divider"><span>business info for AI reviews</span></div>

              <div style={{ marginBottom: 12 }}>
                <div className="lm-search-label" style={{ marginBottom: 6 }}>Business Description</div>
                <textarea
                  className="owner-input"
                  placeholder="e.g. A family-run bakery specialising in fresh sourdough and custom cakes"
                  value={editDescription}
                  onChange={e => setEditDescription(e.target.value)}
                  rows={2}
                  style={{ resize: 'vertical', fontFamily: 'inherit', width: '100%', boxSizing: 'border-box' }}
                />
              </div>

              <div style={{ marginBottom: 4 }}>
                <div className="lm-search-label" style={{ marginBottom: 4 }}>Services <span style={{ color: '#94A3B8', fontWeight: 400 }}>(Enter or comma to add)</span></div>
                <div className="owner-input" style={{ display: 'flex', flexWrap: 'wrap', gap: 6, minHeight: 42, alignItems: 'center', cursor: 'text', padding: '6px 10px' }}
                  onClick={() => document.getElementById('edit-service-input').focus()}>
                  {editServiceList.map((s, i) => (
                    <span key={i} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, background: '#4F46E5', color: '#fff', borderRadius: 20, padding: '2px 10px', fontSize: 13 }}>
                      {s}
                      <button type="button" onClick={() => removeEditService(i)} style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer', fontSize: 14, lineHeight: 1, padding: 0 }}>×</button>
                    </span>
                  ))}
                  <input
                    id="edit-service-input"
                    style={{ border: 'none', outline: 'none', background: 'transparent', flex: 1, minWidth: 120, fontSize: 14, color: 'inherit' }}
                    placeholder={editServiceList.length === 0 ? 'e.g. Haircut, Facial…' : ''}
                    value={editServiceInput}
                    onChange={e => setEditServiceInput(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter') { e.preventDefault(); addEditService(editServiceInput); }
                      if (e.key === ',') { e.preventDefault(); addEditService(editServiceInput); }
                      if (e.key === 'Backspace' && !editServiceInput && editServiceList.length) removeEditService(editServiceList.length - 1);
                    }}
                    onBlur={() => { if (editServiceInput.trim()) addEditService(editServiceInput); }}
                  />
                </div>
              </div>

              <div className="lm-divider"><span>review page branding</span></div>

              <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start', marginBottom: 12 }}>
                <div style={{ flex: 1 }}>
                  <div className="lm-search-label" style={{ marginBottom: 6 }}>Logo</div>
                  {editLogoUrl && (
                    <div style={{ marginBottom: 8 }}>
                      <img src={editLogoUrl} alt="logo" style={{ height: 40, borderRadius: 8, border: '1px solid #E2E8F0' }} />
                      <button type="button" className="place-id-clear" onClick={() => setEditLogoUrl('')} style={{ marginLeft: 8 }}>✕</button>
                    </div>
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    style={{ fontSize: 12, color: '#64748B' }}
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (file) setEditLogoUrl(await fileToBase64(file));
                    }}
                  />
                  <p style={{ fontSize: 11, color: '#94A3B8', marginTop: 4 }}>PNG/SVG, shown on review page</p>
                </div>
                <div>
                  <div className="lm-search-label" style={{ marginBottom: 6 }}>Brand Color</div>
                  <input
                    type="color"
                    value={editBrandColor}
                    onChange={e => setEditBrandColor(e.target.value)}
                    style={{ width: 48, height: 48, border: 'none', borderRadius: 10, cursor: 'pointer', padding: 2 }}
                  />
                </div>
              </div>

              <form onSubmit={handleUpdateShop} style={{ marginTop: 16 }}>
                <button className="owner-submit-btn" type="submit" disabled={editLoading}>
                  {editLoading ? 'Saving…' : '✓ Save Changes'}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
