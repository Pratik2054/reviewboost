require('dotenv').config();
const express   = require('express');
const cors      = require('cors');
const cron      = require('node-cron');

const runMigrations = require('./migrations/runner');
require('./models'); // initialise models & associations

const authRoutes   = require('./routes/auth');
const shopRoutes   = require('./routes/shops');
const reviewRoutes = require('./routes/reviews');
const aiRoutes     = require('./routes/ai');

const app  = express();
const PORT = process.env.PORT || 5000;

const allowedOrigins = (process.env.FRONTEND_URL || 'http://localhost:3001')
  .split(',').map(o => o.trim());
app.use(cors({
  origin: (origin, cb) => cb(null, !origin || allowedOrigins.includes(origin)),
  credentials: true,
}));
app.use(express.json({ limit: '10mb' })); // allow base64 logo uploads

app.get('/health', (_req, res) => res.json({ status: 'ok' }));

app.use('/api/auth',    authRoutes);
app.use('/api/shops',   shopRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/ai',      aiRoutes);

app.use((_req, res) => res.status(404).json({ error: 'Route not found' }));
app.use((err, _req, res, _next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Internal server error' });
});

// Weekly insight email — every Monday at 9:00 AM (server time)
cron.schedule('0 9 * * 1', async () => {
  console.log('[Cron] Running weekly insight email job…');
  try {
    const { QueryTypes } = require('sequelize');
    const sequelize      = require('./config/database');
    const aiService      = require('./services/aiService');
    const emailService   = require('./services/emailService');

    const shops = await sequelize.query(
      `SELECT s.id, s.name AS shop_name,
              so.name AS owner_name, so.email AS owner_email
       FROM shops s
       JOIN shop_owners so ON so.id = s.owner_id
       WHERE s.is_active = true`,
      { type: QueryTypes.SELECT }
    );

    for (const shop of shops) {
      const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      const reviews = await sequelize.query(
        `SELECT stars, comment FROM reviews
         WHERE shop_id = :shopId AND created_at >= :since`,
        { replacements: { shopId: shop.id, since }, type: QueryTypes.SELECT }
      );

      if (!reviews.length) continue;

      const insight = await aiService.generateInsight({ shopName: shop.shop_name, reviews }).catch(() => null);
      if (!insight) continue;

      await emailService.sendWeeklyInsight({
        toEmail:   shop.owner_email,
        ownerName: shop.owner_name,
        shopName:  shop.shop_name,
        insight,
      });
    }
    console.log('[Cron] Weekly insight job complete.');
  } catch (err) {
    console.error('[Cron] Weekly insight job failed:', err.message);
  }
});

runMigrations()
  .then(() => app.listen(PORT, () => console.log(`Backend running on port ${PORT}`)))
  .catch((err) => { console.error('Migration failed:', err); process.exit(1); });
