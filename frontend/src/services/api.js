import axios from 'axios';

const BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const api = axios.create({ baseURL: BASE_URL });

// Attach JWT token to every request if present
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// ── Auth ─────────────────────────────────────────────────────
export const adminLogin       = (data) => api.post('/auth/admin/login', data);
export const ownerRegister    = (data) => api.post('/auth/owner/register', data);
export const ownerLogin       = (data) => api.post('/auth/owner/login', data);

// ── Shops ────────────────────────────────────────────────────
export const getShopByToken   = (token) => api.get(`/shops/qr/${token}`);
export const createShop       = (data)  => api.post('/shops', data);
export const getMyShops       = ()      => api.get('/shops/mine');
export const updateShop       = (id, data) => api.put(`/shops/${id}`, data);
export const deleteShop       = (id)    => api.delete(`/shops/${id}`);
export const getAllShops       = ()      => api.get('/shops');          // admin only
export const getGoogleReviews  = (id)   => api.get(`/shops/${id}/google-reviews`);
export const searchGooglePlace = (id)   => api.get(`/shops/${id}/search-place`);

// ── Reviews ──────────────────────────────────────────────────
export const submitReview     = (data)  => api.post('/reviews', data);
export const getShopReviews   = (shopId) => api.get(`/reviews/shop/${shopId}`);
export const getNegativeReviews = (shopId) => api.get(`/reviews/negative/${shopId}`);
export const getAllReviews     = ()      => api.get('/reviews');        // admin only

// ── AI ───────────────────────────────────────────────────────
export const generateComments = (stars, user_text, shopContext, language = 'en') =>
  api.post('/ai/generate-comments', { stars, user_text, shop_description: shopContext?.description, services: shopContext?.services, language });

export const getShopSummary   = (shop_id) =>
  api.post('/ai/shop-summary', { shop_id });

export const generateReply = ({ shopName, stars, comment, reviewerName }) =>
  api.post('/ai/generate-reply', { shop_name: shopName, stars, comment, reviewer_name: reviewerName });

// ── Analytics ────────────────────────────────────────────────
export const getShopAnalytics = (shopId) => api.get(`/shops/${shopId}/analytics`);

// ── Reply ────────────────────────────────────────────────────
export const saveReply = (shopId, reviewId, reply) =>
  api.put(`/reviews/${shopId}/${reviewId}/reply`, { reply });

// ── Review Wall (public) ─────────────────────────────────────
export const getWallData = (token) => api.get(`/shops/wall/${token}`);

// ── Plan ─────────────────────────────────────────────────────
export const upgradePlan = (ownerId, plan) => api.post('/shops/admin/plan', { ownerId, plan });
