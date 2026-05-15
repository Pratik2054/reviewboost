import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { adminLogin, ownerLogin, ownerRegister } from '../../services/api';
import './LoginPage.css';

export default function LoginPage() {
  const navigate = useNavigate();
  const [tab,      setTab]      = useState('owner');
  const [email,    setEmail]    = useState('');
  const [password, setPassword] = useState('');
  const [name,     setName]     = useState('');
  const [phone,    setPhone]    = useState('');
  const [error,    setError]    = useState('');
  const [loading,  setLoading]  = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      let res;
      if (tab === 'admin')         res = await adminLogin({ email, password });
      else if (tab === 'owner')    res = await ownerLogin({ email, password });
      else                         res = await ownerRegister({ name, email, password, phone });

      const { token, user } = res.data;
      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(user));
      navigate(user.role === 'admin' ? '/admin' : '/dashboard');
    } catch (err) {
      setError(err.response?.data?.error || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-brand">
          <div className="login-brand-icon">⭐</div>
          <div className="login-title">ReviewBoost</div>
          <div className="login-sub">Grow your Google reviews instantly</div>
        </div>

        <div className="login-tabs">
          {['owner', 'register', 'admin'].map(t => (
            <button
              key={t}
              className={`login-tab${tab === t ? ' active' : ''}`}
              onClick={() => { setTab(t); setError(''); }}
            >
              {t === 'owner' ? 'Shop Owner' : t === 'register' ? 'Register' : 'Admin'}
            </button>
          ))}
        </div>

        {error && <div className="login-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          {tab === 'register' && (
            <>
              <label className="login-label">Full Name</label>
              <input className="login-input" value={name} onChange={e => setName(e.target.value)} placeholder="Your name" required />
              <label className="login-label">
                WhatsApp Number
                <span style={{ fontWeight: 400, color: '#94A3B8', fontSize: 11, marginLeft: 6 }}>
                  for instant review alerts
                </span>
              </label>
              <input
                className="login-input"
                value={phone}
                onChange={e => setPhone(e.target.value)}
                placeholder="+91 98765 43210"
                required
                type="tel"
              />
            </>
          )}
          <label className="login-label">Email</label>
          <input className="login-input" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" required />
          <label className="login-label">Password</label>
          <input className="login-input" type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" required />
          <button className="login-btn" type="submit" disabled={loading}>
            {loading ? 'Please wait...' : tab === 'register' ? 'Create Account' : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  );
}
