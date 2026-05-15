import { useNavigate } from 'react-router-dom';
import './LandingPage.css';

const TESTIMONIALS = [
  {
    name: 'Rahul Sharma',
    business: 'Sharma Electronics, Mumbai',
    rating: 5,
    text: 'Our Google rating jumped from 3.8 to 4.6 in just 2 months. The QR code setup took 5 minutes. Absolutely incredible tool for any shop owner!',
    avatar: 'RS',
  },
  {
    name: 'Priya Patel',
    business: "Patel's Bakery, Ahmedabad",
    rating: 5,
    text: 'Customers love how easy it is to leave a review. The AI suggestions make it quick and we also get honest private feedback to improve our service.',
    avatar: 'PP',
  },
  {
    name: 'Arjun Nair',
    business: 'Nair Auto Services, Kochi',
    rating: 5,
    text: 'The negative review inbox changed how we handle complaints. We fix issues before they go public. Best investment I made for my shop this year.',
    avatar: 'AN',
  },
];

const FEATURES = [
  {
    icon: '📱',
    title: 'Instant QR Code',
    desc: 'Generate a unique QR code for your shop in seconds. Print it, display it, and start collecting reviews immediately — no technical knowledge needed.',
    color: '#4F46E5',
  },
  {
    icon: '✨',
    title: 'AI-Powered Suggestions',
    desc: 'Customers get smart, personalised review suggestions powered by Claude AI — removing the friction of writing and making it effortless to leave a great review.',
    color: '#7C3AED',
  },
  {
    icon: '⭐',
    title: 'Boost Google Ratings',
    desc: 'Happy customers are guided straight to your Google Maps page. Your star rating keeps growing while you stay focused on running your business.',
    color: '#F59E0B',
  },
  {
    icon: '🔒',
    title: 'Private Negative Inbox',
    desc: 'Critical feedback never goes public. It lands directly in your inbox so you can resolve issues privately, protect your reputation, and improve.',
    color: '#E11D48',
  },
  {
    icon: '📊',
    title: 'Real-time Dashboard',
    desc: 'Track your average rating, review count, and customer sentiment at a glance from a clean, beautiful owner dashboard.',
    color: '#10B981',
  },
  {
    icon: '🗺️',
    title: 'Google Maps Integration',
    desc: 'One tap and your customer\'s review goes live on Google. No copy-pasting, no confusion — the whole flow is seamless.',
    color: '#1A73E8',
  },
];

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Register & Add Your Shop',
    desc: 'Sign up in seconds. Add your shop name and location on a live map, and your unique QR code is generated instantly.',
    icon: '🏪',
  },
  {
    step: '02',
    title: 'Display Your QR Code',
    desc: 'Print and place the QR code at your counter, on tables, or on receipts. Make it easy for every customer to scan.',
    icon: '🖨️',
  },
  {
    step: '03',
    title: 'Reviews Go Straight to Google',
    desc: 'Happy customers scan, pick an AI suggestion, and their review lands on Google Maps in one tap. Simple as that.',
    icon: '🚀',
  },
];

export default function LandingPage() {
  const navigate = useNavigate();

  return (
    <div className="lp-wrap">

      {/* Nav */}
      <nav className="lp-nav">
        <div className="lp-nav-brand">
          <div className="lp-nav-icon">⭐</div>
          <span className="lp-nav-title">ReviewBoost</span>
        </div>
        <div className="lp-nav-actions">
          <button className="lp-nav-login" onClick={() => navigate('/login')}>Log In</button>
          <button className="lp-nav-cta" onClick={() => navigate('/login')}>Get Started Free</button>
        </div>
      </nav>

      {/* Hero */}
      <section className="lp-hero">
        <div className="lp-hero-glow lp-glow-1" />
        <div className="lp-hero-glow lp-glow-2" />
        <div className="lp-hero-inner">
          <div className="lp-hero-badge">🚀 Trusted by 500+ Indian businesses</div>
          <h1 className="lp-hero-title">
            Turn Every Customer Into<br />
            <span className="lp-hero-gradient">a Google Review</span>
          </h1>
          <p className="lp-hero-sub">
            One QR code. Smart AI suggestions. Positive reviews go straight to Google Maps.
            Negative feedback comes privately to you. Your rating grows on autopilot.
          </p>
          <div className="lp-hero-btns">
            <button className="lp-btn-primary" onClick={() => navigate('/login')}>
              Start Free — No Credit Card
            </button>
            <button className="lp-btn-ghost" onClick={() => {
              document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth' });
            }}>
              See How It Works ↓
            </button>
          </div>
          <div className="lp-hero-stats">
            <div className="lp-hero-stat">
              <div className="lp-hero-stat-num">4.8★</div>
              <div className="lp-hero-stat-lbl">Avg. Rating Boost</div>
            </div>
            <div className="lp-hero-stat-div" />
            <div className="lp-hero-stat">
              <div className="lp-hero-stat-num">3×</div>
              <div className="lp-hero-stat-lbl">More Reviews</div>
            </div>
            <div className="lp-hero-stat-div" />
            <div className="lp-hero-stat">
              <div className="lp-hero-stat-num">5 min</div>
              <div className="lp-hero-stat-lbl">Setup Time</div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="lp-section lp-hiw" id="how-it-works">
        <div className="lp-section-inner">
          <div className="lp-section-tag">How It Works</div>
          <h2 className="lp-section-title">Up and running in 3 simple steps</h2>
          <div className="lp-steps-grid">
            {HOW_IT_WORKS.map((item, i) => (
              <div key={i} className="lp-step-card">
                <div className="lp-step-num">{item.step}</div>
                <div className="lp-step-icon">{item.icon}</div>
                <h3 className="lp-step-title">{item.title}</h3>
                <p className="lp-step-desc">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="lp-section lp-features" id="features">
        <div className="lp-section-inner">
          <div className="lp-section-tag">Why ReviewBoost</div>
          <h2 className="lp-section-title">Everything you need to grow your reputation</h2>
          <div className="lp-features-grid">
            {FEATURES.map((f, i) => (
              <div key={i} className="lp-feature-card" style={{'--accent': f.color}}>
                <div className="lp-feature-icon-wrap">
                  <span className="lp-feature-icon">{f.icon}</span>
                </div>
                <h3 className="lp-feature-title">{f.title}</h3>
                <p className="lp-feature-desc">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="lp-section lp-testimonials" id="testimonials">
        <div className="lp-section-inner">
          <div className="lp-section-tag">What Shop Owners Say</div>
          <h2 className="lp-section-title">Real results from real businesses</h2>
          <div className="lp-testimonials-grid">
            {TESTIMONIALS.map((t, i) => (
              <div key={i} className="lp-testimonial-card">
                <div className="lp-testimonial-stars">{'★'.repeat(t.rating)}</div>
                <p className="lp-testimonial-text">"{t.text}"</p>
                <div className="lp-testimonial-author">
                  <div className="lp-testimonial-avatar">{t.avatar}</div>
                  <div>
                    <div className="lp-testimonial-name">{t.name}</div>
                    <div className="lp-testimonial-biz">{t.business}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="lp-cta-section">
        <div className="lp-cta-glow" />
        <div className="lp-cta-inner">
          <h2 className="lp-cta-title">Ready to grow your Google rating?</h2>
          <p className="lp-cta-sub">Join hundreds of shop owners who trust ReviewBoost to manage their reputation.</p>
          <button className="lp-btn-primary lp-cta-btn" onClick={() => navigate('/login')}>
            Create Your Free Account →
          </button>
          <p className="lp-cta-note">Free forever for 1 shop · No credit card required</p>
        </div>
      </section>

      {/* Footer */}
      <footer className="lp-footer">
        <div className="lp-footer-brand">
          <div className="lp-nav-icon" style={{width: 30, height: 30, fontSize: 15}}>⭐</div>
          <span className="lp-nav-title" style={{fontSize: 15}}>ReviewBoost</span>
        </div>
        <p className="lp-footer-copy">© 2025 ReviewBoost. All rights reserved.</p>
      </footer>

    </div>
  );
}
