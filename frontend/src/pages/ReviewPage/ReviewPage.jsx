import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { getShopByToken, generateComments, submitReview } from '../../services/api';
import { LANGUAGES, detectLanguage, t } from '../../utils/reviewTranslations';
import { useToast } from '../../components/Toast/Toast';
import StarRating      from '../../components/StarRating/StarRating';
import CommentSelector from '../../components/CommentSelector/CommentSelector';
import './ReviewPage.css';

const STEPS = { LOADING: 0, RATE: 1, COMMENT: 2, DONE: 3 };

const RATING_EMOJIS = ['', '😤', '😔', '😐', '😊', '🤩'];
const RATING_LABELS = ['', 'Terrible', 'Bad', 'Okay', 'Good', 'Excellent!'];
const RATING_COLORS = ['', '#EF4444', '#F97316', '#EAB308', '#22C55E', '#10B981'];

function StepBar({ current }) {
  const steps = ['Rate', 'Write', 'Done'];
  return (
    <div className="step-bar">
      {steps.map((label, i) => {
        const idx   = i + 1;
        const state = idx < current ? 'done' : idx === current ? 'active' : 'pending';
        return (
          <div key={i} className="step-bar-row">
            {i > 0 && <div className={`step-connector ${idx <= current ? 'done' : ''}`} />}
            <div className="step-node">
              <div className={`step-circle ${state}`}>{idx < current ? '✓' : idx}</div>
              <span className={`step-label ${state}`}>{label}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function BrandBar({ shop }) {
  if (shop?.logo_url) {
    return (
      <div className="review-brand-bar">
        <img src={shop.logo_url} alt={shop.name} className="review-brand-logo" />
      </div>
    );
  }
  return (
    <div className="review-brand-bar">
      <div className="review-brand-dot" style={shop?.brand_color ? { background: shop.brand_color } : {}} />
      <span className="review-brand-name">ReviewBoost</span>
      <div className="review-brand-dot" style={shop?.brand_color ? { background: shop.brand_color } : {}} />
    </div>
  );
}

export default function ReviewPage() {
  const { token } = useParams();

  const [step,         setStep]         = useState(STEPS.LOADING);
  const [shop,         setShop]         = useState(null);
  const [error,        setError]        = useState('');
  const [stars,        setStars]        = useState(0);
  const [aiComments,   setAiComments]   = useState([]);
  const [aiLoading,    setAiLoading]    = useState(false);
  const [selected,     setSelected]     = useState('');
  const [userText,     setUserText]     = useState('');
  const [reviewerName, setReviewerName] = useState('');
  const [submitting,   setSubmitting]   = useState(false);
  const [result,       setResult]       = useState(null);
  const [copied,       setCopied]       = useState(false);
  const [language,     setLanguage]     = useState('en');
  const [showLangMenu, setShowLangMenu] = useState(false);
  const toast = useToast();

  useEffect(() => {
    setLanguage(detectLanguage());
    getShopByToken(token)
      .then(res => { setShop(res.data); setStep(STEPS.RATE); })
      .catch(() => setError('Shop not found or this QR code is no longer active.'));
  }, [token]);

  // Re-generate AI suggestions whenever language changes on the comment step
  useEffect(() => {
    if (step !== STEPS.COMMENT || !stars) return;
    setAiComments([]);
    setSelected('');
    setAiLoading(true);
    generateComments(stars, userText.trim() || null, shopContext, language)
      .then(res => setAiComments(res.data.comments))
      .catch(() => setAiComments([]))
      .finally(() => setAiLoading(false));
  }, [language]); // intentionally only re-runs on language change

  const tx = t(language);
  const shopContext = shop ? { description: shop.description, services: shop.services } : null;
  const accentColor = shop?.brand_color || '#4F46E5';

  const handleStarsSelect = async (s) => {
    setStars(s);
    setSelected('');
    setUserText('');
    setAiComments([]);
    setAiLoading(true);
    setStep(STEPS.COMMENT);
    try {
      const res = await generateComments(s, null, shopContext, language);
      setAiComments(res.data.comments);
    } catch {
      setAiComments([]);
    } finally {
      setAiLoading(false);
    }
  };

  const handleRephrase = async () => {
    if (!userText.trim()) return;
    setAiLoading(true);
    setAiComments([]);
    setSelected('');
    try {
      const res = await generateComments(stars, userText.trim(), shopContext, language);
      setAiComments(res.data.comments);
    } catch {
      setAiComments([]);
    } finally {
      setAiLoading(false);
    }
  };

  const handleSubmit = async () => {
    const comment = selected || userText.trim();
    if (!comment) return;
    setSubmitting(true);
    try {
      const res = await submitReview({ shop_id: shop.id, stars, comment, reviewer_name: reviewerName.trim() || null });
      setResult(res.data);
      setStep(STEPS.DONE);
    } catch {
      toast('Failed to submit review. Please try again.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const fallbackCopy = (text) => {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
    document.body.appendChild(ta);
    ta.focus(); ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
  };

  const copyText = () => {
    const reviewText = selected || userText;
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(reviewText).catch(() => fallbackCopy(reviewText));
    } else {
      fallbackCopy(reviewText);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 3000);
    toast('Review text copied!', 'success');
  };

  const LangSelector = () => (
    <div className="lang-selector" style={{ position: 'relative' }}>
      <button
        className="lang-btn"
        onClick={() => setShowLangMenu(v => !v)}
        onBlur={() => setTimeout(() => setShowLangMenu(false), 150)}
      >
        🌐 {LANGUAGES.find(l => l.code === language)?.label || 'English'}
      </button>
      {showLangMenu && (
        <div className="lang-menu">
          {LANGUAGES.map(l => (
            <button
              key={l.code}
              className={`lang-option${l.code === language ? ' active' : ''}`}
              onMouseDown={() => { setLanguage(l.code); setShowLangMenu(false); }}
            >
              {l.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );

  // ── Loading ──────────────────────────────────────────────────
  if (step === STEPS.LOADING && !error) {
    return (
      <div className="review-page">
        <div className="review-card">
          <div className="review-spinner-wrap"><div className="review-spinner" /></div>
          <p className="review-loading-txt">Loading…</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="review-page">
        <div className="review-card">
          <div className="review-error-emoji">😕</div>
          <p className="review-error-txt">{error}</p>
        </div>
      </div>
    );
  }

  // ── Done ─────────────────────────────────────────────────────
  if (step === STEPS.DONE && result) {
    const isPositive = result.sentiment === 'positive';
    const reviewText = selected || userText;
    const mapsUrl    = result.google_maps_url ||
      `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        shop.name + (shop.address ? ', ' + shop.address : '')
      )}`;
    const copyAndOpen = () => { copyText(); window.open(mapsUrl, '_blank'); };

    return (
      <div className={`review-page ${isPositive ? 'review-page-positive' : ''}`}>
        {isPositive && (
          <div className="review-confetti-wrap" aria-hidden="true">
            {Array.from({ length: 18 }).map((_, i) => (
              <div key={i} className="confetti-dot" style={{
                left: `${4 + i * 5.2}%`,
                backgroundColor: ['#4F46E5','#7C3AED','#F59E0B','#10B981','#EC4899','#06B6D4'][i % 6],
                animationDelay: `${i * 0.11}s`,
                animationDuration: `${1.4 + (i % 3) * 0.45}s`,
              }} />
            ))}
          </div>
        )}

        <div className="review-card review-card-done">
          <StepBar current={3} />
          <div className="review-done-icon">{isPositive ? '🎉' : '🙏'}</div>
          <div className="review-done-title">{isPositive ? tx.donePositiveTitle : tx.doneNegativeTitle}</div>
          <p className="review-done-sub">
            {isPositive
              ? <>You rated <strong>{shop.name}</strong> {stars} star{stars > 1 ? 's' : ''}! Help others find this great place on Google.</>
              : <>We're sorry your experience wasn't perfect at <strong>{shop.name}</strong>. Your feedback has been shared directly with the owner.</>
            }
          </p>

          {isPositive && (
            <>
              <div className="review-star-reminder">
                <div className="review-star-reminder-label">Select these stars on Google Maps</div>
                <div className="review-star-reminder-stars">
                  {[1,2,3,4,5].map(i => (
                    <span key={i} className={i <= stars ? 'star filled' : 'star empty'}>★</span>
                  ))}
                </div>
              </div>
              <div className="review-text-box">
                <div className="review-text-box-header">
                  <span className="review-text-label">Your Review</span>
                  <button className="review-copy-btn" onClick={copyText}>{copied ? '✓ Copied!' : '📋 Copy'}</button>
                </div>
                <div className="review-text-content">{reviewText}</div>
              </div>
              <button className="review-maps-btn" style={{ background: `linear-gradient(135deg, ${accentColor}, ${accentColor}dd)` }} onClick={copyAndOpen}>
                {copied ? '✓ Copied — Now paste on Google Maps' : '📋 Copy & Open Google Maps'}
              </button>
              <div className="review-done-steps">
                {['Copy your review text above','Open Google Maps with the button','Paste your review and hit Post'].map((s, i) => (
                  <div key={i} className="review-done-step">
                    <div className="review-done-step-num" style={{ background: accentColor }}>{i + 1}</div>
                    <span className="review-done-step-text">{s}</span>
                  </div>
                ))}
              </div>
              <p className="review-copy-hint">Tap the text field on Google Maps → Paste → Post ✓</p>
            </>
          )}
          <div className="review-powered-by">{tx.poweredBy}</div>
        </div>
      </div>
    );
  }

  // ── Rate ─────────────────────────────────────────────────────
  if (step === STEPS.RATE) {
    return (
      <div className="review-page">
        <div className="review-card">
          <div className="review-card-top-bar" style={{ background: accentColor }} />
          <BrandBar shop={shop} />
          <StepBar current={1} />

          <div className="review-shop-name">{shop.name}</div>
          {shop.address && <div className="review-shop-addr">{shop.address}</div>}

          <hr className="review-divider" />

          <p className="review-rate-hint">{tx.rateHint}</p>
          <p className="review-rate-sub">{tx.rateSub}</p>

          <StarRating value={0} onChange={handleStarsSelect} size={52} />

          <div className="review-emoji-row">
            {RATING_EMOJIS.slice(1).map((e, i) => (
              <span key={i} className="review-emoji">{e}</span>
            ))}
          </div>

          <LangSelector />
        </div>
      </div>
    );
  }

  // ── Comment ──────────────────────────────────────────────────
  return (
    <div className="review-page">
      <div className="review-card">
        <div className="review-card-top-bar" style={{ background: accentColor }} />
        <BrandBar shop={shop} />
        <StepBar current={2} />

        <div className="review-shop-name">{shop.name}</div>

        <div className="review-rating-badge" style={{
          backgroundColor: `${RATING_COLORS[stars]}18`,
          borderColor:      `${RATING_COLORS[stars]}45`,
        }}>
          <span className="review-rating-badge-emoji">{RATING_EMOJIS[stars]}</span>
          <span className="review-rating-badge-label" style={{ color: RATING_COLORS[stars] }}>{RATING_LABELS[stars]}</span>
          <div className="review-rating-badge-stars">
            {[1,2,3,4,5].map(i => (
              <span key={i} style={{ color: i <= stars ? '#F59E0B' : '#D1D5DB', fontSize: 13 }}>★</span>
            ))}
          </div>
          <button className="review-change-btn" onClick={() => setStep(STEPS.RATE)}>Change</button>
        </div>

        <hr className="review-divider" />

        <div className="review-section-title">
          {tx.aiSuggestions}
          <span className="review-ai-tag">✨ AI</span>
        </div>
        <CommentSelector
          comments={aiComments}
          selected={selected}
          loading={aiLoading}
          onSelect={(c) => { setSelected(c); setUserText(''); }}
        />

        <div className="review-or-divider">
          <span className="review-or-line" />
          <span className="review-or-text">{tx.orWriteOwn}</span>
          <span className="review-or-line" />
        </div>

        <textarea
          className="review-textarea"
          placeholder={tx.writePlaceholder}
          value={userText}
          onChange={e => { setUserText(e.target.value); setSelected(''); }}
        />
        <button
          className="review-rephrase-btn"
          onClick={handleRephrase}
          disabled={aiLoading || userText.trim().length < 3}
        >
          {aiLoading ? tx.generating : tx.generateBtn}
        </button>

        <hr className="review-divider" />

        <div className="review-section-title">
          {tx.yourName} <span className="review-optional">{tx.optional}</span>
        </div>
        <input
          className="review-name-input"
          type="text"
          placeholder={tx.namePlaceholder}
          value={reviewerName}
          onChange={e => setReviewerName(e.target.value)}
          maxLength={100}
        />

        <button
          className="review-submit-btn"
          style={{ background: `linear-gradient(135deg, ${accentColor}, ${accentColor}cc)` }}
          onClick={handleSubmit}
          disabled={submitting || (!selected && !userText.trim())}
        >
          {submitting ? tx.submitting : tx.submitBtn}
        </button>

        <LangSelector />
      </div>
    </div>
  );
}
