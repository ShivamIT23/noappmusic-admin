import React, { useCallback, useEffect, useState } from 'react';
import { DEFAULT_CONTENT } from './defaultContent.js';

const TOKEN_KEY = 'noappmusic_admin_session_token';
const API_URL_KEY = 'noappmusic_admin_api_url';
const DEFAULT_API_URL = 'https://api.noappmusic.online';

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'hero', label: 'Hero & Photo' },
  { id: 'brand', label: 'Brand & Color' },
  { id: 'nav', label: 'Menu Links' },
  { id: 'pricing', label: 'Pricing Plans' },
  { id: 'footer', label: 'Footer' },
  { id: 'audit', label: 'Activity Log' }
];

function formatDate(ts) {
  if (!ts) return '—';
  try {
    return new Date(ts).toLocaleString();
  } catch {
    return String(ts);
  }
}

export default function App() {
  const [apiUrl] = useState(DEFAULT_API_URL);
  const [token, setToken] = useState(() => sessionStorage.getItem(TOKEN_KEY) || '');
  const [admin, setAdmin] = useState(null);
  const [authStatus, setAuthStatus] = useState({ loading: true, needsSetup: false, hasTokenAuth: true, d1: true, error: '' });
  const [loginMode, setLoginMode] = useState('password'); // 'password' | 'setup'
  const [loginError, setLoginError] = useState('');
  const [loginBusy, setLoginBusy] = useState(false);

  const [formName, setFormName] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formPassword, setFormPassword] = useState('');
  const [formToken, setFormToken] = useState('');

  const [content, setContent] = useState(DEFAULT_CONTENT);
  const [dbPlans, setDbPlans] = useState([]);
  const [counts, setCounts] = useState(null);
  const [auditLogs, setAuditLogs] = useState([]);
  const [tab, setTab] = useState('hero');
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [toast, setToast] = useState('');

  const baseUrl = apiUrl.trim().replace(/\/+$/, '');

  const notify = useCallback(msg => {
    setToast(msg);
    setTimeout(() => setToast(''), 2800);
  }, []);

  const authHeaders = useCallback(
    (overrideToken) => {
      const t = overrideToken ?? token;
      return {
        'Content-Type': 'application/json',
        ...(t ? { Authorization: `Bearer ${t}` } : {})
      };
    },
    [token]
  );

  const loadWorkspace = useCallback(
    async (activeToken) => {
      const headers = authHeaders(activeToken);
      const [contentRes, overviewRes, pricingRes, logsRes] = await Promise.allSettled([
        fetch(`${baseUrl}/api/site-content/default`, { headers }),
        fetch(`${baseUrl}/api/admin/overview`, { headers }),
        fetch(`${baseUrl}/api/admin/pricing`, { headers }),
        fetch(`${baseUrl}/api/admin/audit-logs?limit=50`, { headers })
      ]);

      if (contentRes.status === 'fulfilled' && contentRes.value.ok) {
        const data = await contentRes.value.json();
        if (data?.content && typeof data.content === 'object') {
          setContent({ ...DEFAULT_CONTENT, ...data.content });
          setDirty(false);
        }
      }
      if (overviewRes.status === 'fulfilled' && overviewRes.value.ok) {
        const data = await overviewRes.value.json();
        if (data?.counts) setCounts(data.counts);
      }
      if (pricingRes.status === 'fulfilled' && pricingRes.value.ok) {
        const data = await pricingRes.value.json();
        if (Array.isArray(data?.plans)) setDbPlans(data.plans);
      }
      if (logsRes.status === 'fulfilled' && logsRes.value.ok) {
        const data = await logsRes.value.json();
        if (Array.isArray(data?.logs)) setAuditLogs(data.logs);
      }
    },
    [baseUrl, authHeaders]
  );

  const checkStatus = useCallback(async () => {
    setAuthStatus(prev => ({ ...prev, loading: true, error: '' }));
    try {
      const res = await fetch(`${baseUrl}/api/admin/auth/status`, { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setAuthStatus({
        loading: false,
        needsSetup: Boolean(data.needsSetup),
        hasTokenAuth: Boolean(data.hasTokenAuth),
        d1: Boolean(data.d1),
        error: ''
      });
      if (data.needsSetup) setLoginMode('setup');
    } catch (err) {
      setAuthStatus({
        loading: false,
        needsSetup: true,
        hasTokenAuth: true,
        d1: false,
        error: `Could not check server status (${err?.message || 'network error'}).`
      });
    }
  }, [baseUrl]);

  useEffect(() => {
    checkStatus();
  }, [checkStatus]);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`${baseUrl}/api/admin/auth/me`, { headers: authHeaders(token) });
        if (!res.ok) throw new Error('unauthorized');
        const data = await res.json();
        if (!cancelled && data?.admin) {
          setAdmin(data.admin);
          await loadWorkspace(token);
        }
      } catch {
        if (!cancelled) {
          sessionStorage.removeItem(TOKEN_KEY);
          setToken('');
          setAdmin(null);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token, baseUrl, authHeaders, loadWorkspace]);

  const handleLogin = async e => {
    e.preventDefault();
    setLoginError('');
    setLoginBusy(true);
    localStorage.setItem(API_URL_KEY, baseUrl);
    try {
      const endpoint = loginMode === 'setup' ? '/api/admin/auth/setup' : '/api/admin/auth/login';
      const payload =
        loginMode === 'setup'
          ? { name: formName, email: formEmail, password: formPassword }
          : { email: formEmail, password: formPassword };
      const headers = {
        'Content-Type': 'application/json',
        ...(loginMode === 'setup' && formToken.trim()
          ? { Authorization: `Bearer ${formToken.trim()}` }
          : {})
      };
      const res = await fetch(`${baseUrl}${endpoint}`, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok || !data?.token) {
        setLoginError(data?.error || 'Authentication failed');
        return;
      }
      sessionStorage.setItem(TOKEN_KEY, data.token);
      setToken(data.token);
      setAdmin(data.admin);
      setFormPassword('');
      setFormToken('');
      await loadWorkspace(data.token);
      notify(loginMode === 'setup' ? 'Admin account created!' : 'Signed in!');
    } catch {
      setLoginError('Could not reach backend API. Check URL and CORS settings.');
    } finally {
      setLoginBusy(false);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch(`${baseUrl}/api/admin/auth/logout`, {
        method: 'POST',
        headers: authHeaders()
      });
    } catch {
      // Ignore network error on logout
    }
    sessionStorage.removeItem(TOKEN_KEY);
    setToken('');
    setAdmin(null);
    setDirty(false);
    notify('Signed out');
  };

  const updateHero = (key, value) => {
    setDirty(true);
    setContent(prev => ({ ...prev, hero: { ...prev.hero, [key]: value } }));
  };

  const updateBrand = (key, value) => {
    setDirty(true);
    setContent(prev => ({ ...prev, brand: { ...prev.brand, [key]: value } }));
  };

  const saveContent = async () => {
    setSaving(true);
    try {
      const res = await fetch(`${baseUrl}/api/admin/site-content/default`, {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify(content)
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify(data?.error || `Save failed (HTTP ${res.status})`);
        return;
      }
      setDirty(false);
      notify('Saved live to backend database!');
      await loadWorkspace(token);
    } catch {
      notify('Could not reach backend API');
    } finally {
      setSaving(false);
    }
  };

  const saveDbPlan = async plan => {
    setSaving(true);
    try {
      const res = await fetch(`${baseUrl}/api/admin/pricing/${encodeURIComponent(plan.id)}`, {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify({
          name: plan.name,
          priceMonthlyCents: Number(plan.priceMonthlyCents),
          currency: plan.currency,
          storageLimitBytes: Number(plan.storageLimitBytes),
          playlistLimit: Number(plan.playlistLimit),
          description: plan.description,
          features: plan.features,
          isPopular: Boolean(plan.isPopular),
          sortOrder: Number(plan.sortOrder),
          active: Boolean(plan.active)
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify(data?.error || `Failed to save ${plan.name}`);
        return;
      }
      notify(`Saved ${plan.name} plan live!`);
      await loadWorkspace(token);
    } catch {
      notify('Could not reach backend API');
    } finally {
      setSaving(false);
    }
  };

  const accent = content.brand?.accentColor || '#e84118';

  if (!admin) {
    return (
      <div className="login-shell" style={{ '--accent': accent }}>
        <form className="login-card" onSubmit={handleLogin}>
          <div className="brand">
            <img src="/image/logo.svg" alt="NoAppMusic" className="brand-logo" />
            <span>NoAppMusic Admin</span>
          </div>
          <p className="login-sub">
            {loginMode === 'setup'
              ? 'First-time setup: create your admin email & password.'
              : 'Sign in with your admin email & password.'}
          </p>

          {loginMode === 'setup' && (
            <div className="field">
              <label>Name</label>
              <input value={formName} onChange={e => setFormName(e.target.value)} placeholder="Admin" required />
            </div>
          )}

          <div className="field">
            <label>Email</label>
            <input
              type="email"
              value={formEmail}
              onChange={e => setFormEmail(e.target.value)}
              placeholder="admin@noappmusic.online"
              required
            />
          </div>
          <div className="field">
            <label>Password</label>
            <input
              type="password"
              value={formPassword}
              onChange={e => setFormPassword(e.target.value)}
              minLength={loginMode === 'setup' ? 8 : 1}
              required
            />
          </div>

          {loginMode === 'setup' && (
            <div className="field">
              <label>Setup Token (one-time, from backend ADMIN_API_TOKEN)</label>
              <input
                type="password"
                value={formToken}
                onChange={e => setFormToken(e.target.value)}
                placeholder="Paste ADMIN_API_TOKEN once"
                required={authStatus.hasTokenAuth}
              />
            </div>
          )}

          {authStatus.error && <div className="login-error">{authStatus.error}</div>}
          {loginError && <div className="login-error">{loginError}</div>}

          <button type="submit" className="btn btn-primary" disabled={loginBusy || authStatus.loading}>
            {loginBusy
              ? 'Please wait...'
              : loginMode === 'setup'
                ? 'Create Admin Account'
                : 'Sign In'}
          </button>

          {authStatus.needsSetup && (
            <div className="login-links">
              <button
                type="button"
                className="link-btn"
                onClick={() => setLoginMode(loginMode === 'setup' ? 'password' : 'setup')}
              >
                {loginMode === 'setup' ? 'Already created an account? Sign in' : 'First-time setup'}
              </button>
            </div>
          )}
        </form>
        {toast && <div className="toast">{toast}</div>}
      </div>
    );
  }

  return (
    <div className="admin-shell" style={{ '--accent': accent }}>
      <aside className="admin-sidebar">
        <div className="brand">
          <img src="/image/logo.svg" alt="NoAppMusic" className="brand-logo" />
          <span>NoAppMusic Admin</span>
        </div>
        <div className="nav-list">
          {TABS.map(t => (
            <button
              key={t.id}
              type="button"
              className={`nav-btn ${tab === t.id ? 'active' : ''}`}
              onClick={() => setTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="sidebar-footer">
          <div className="admin-email">{admin.email}</div>
          <button type="button" className="btn" onClick={handleLogout}>
            Sign Out
          </button>
        </div>
      </aside>

      <main className="admin-main">
        <div className="topbar">
          <div>
            <h1>{TABS.find(t => t.id === tab)?.label}</h1>
            <span className="status-pill">{dirty ? 'Unsaved changes' : 'Synced with database'}</span>
          </div>
          <div className="actions">
            <button type="button" className="btn" onClick={() => loadWorkspace(token)}>
              Refresh
            </button>
            <button type="button" className="btn btn-primary" disabled={saving} onClick={saveContent}>
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </div>

        {tab === 'overview' && (
          <div className="stats-grid">
            <div className="stat-card">
              <span>Users</span>
              <strong>{counts?.users ?? '—'}</strong>
            </div>
            <div className="stat-card">
              <span>Admins</span>
              <strong>{counts?.admins ?? '—'}</strong>
            </div>
            <div className="stat-card">
              <span>Playlists</span>
              <strong>{counts?.playlists ?? '—'}</strong>
            </div>
            <div className="stat-card">
              <span>Cloud Tracks</span>
              <strong>{counts?.cloudTracks ?? '—'}</strong>
            </div>
            <div className="stat-card">
              <span>Active Subscriptions</span>
              <strong>{counts?.activeSubscriptions ?? '—'}</strong>
            </div>
            <div className="stat-card">
              <span>Pricing Plans</span>
              <strong>{counts?.pricingPlans ?? '—'}</strong>
            </div>
          </div>
        )}

        {tab === 'audit' && (
          <div className="card">
            <h2>Recent Admin Activity</h2>
            {auditLogs.length === 0 ? (
              <p className="muted-note">No activity recorded yet.</p>
            ) : (
              <div className="audit-list">
                {auditLogs.map(log => (
                  <div className="audit-row" key={log.id}>
                    <div>
                      <strong>{log.action}</strong> <span className="muted-note">{log.target}</span>
                      <div className="muted-note">{log.adminEmail}</div>
                    </div>
                    <span className="muted-note">{formatDate(log.createdAt)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab !== 'overview' && tab !== 'audit' && (
          <div className="workspace-grid">
            <div className="card">
              {tab === 'hero' && (
                <>
                  <h2>Home Page Hero</h2>
                  <div className="field">
                    <label>Headline</label>
                    <input value={content.hero.headline} onChange={e => updateHero('headline', e.target.value)} />
                  </div>
                  <div className="field">
                    <label>Subheading</label>
                    <textarea value={content.hero.subtext} onChange={e => updateHero('subtext', e.target.value)} />
                  </div>
                  <div className="row-inline">
                    <div className="field">
                      <label>Primary Button</label>
                      <input value={content.hero.primaryButtonText} onChange={e => updateHero('primaryButtonText', e.target.value)} />
                    </div>
                    <div className="field">
                      <label>Secondary Button</label>
                      <input value={content.hero.secondaryButtonText} onChange={e => updateHero('secondaryButtonText', e.target.value)} />
                    </div>
                  </div>
                  <div className="field">
                    <label>Hero Image URL</label>
                    <input value={content.hero.heroImageUrl} onChange={e => updateHero('heroImageUrl', e.target.value)} />
                  </div>
                  <div className="field">
                    <label>Pricing Line Under Button</label>
                    <input value={content.hero.priceNote} onChange={e => updateHero('priceNote', e.target.value)} />
                  </div>
                  <div className="field">
                    <label>Highlighted Text (links to /pricing)</label>
                    <input
                      value={content.hero.priceHighlight || ''}
                      placeholder="e.g. ₹50/mo or $4.99/mo"
                      onChange={e => updateHero('priceHighlight', e.target.value)}
                    />
                  </div>
                </>
              )}

              {tab === 'brand' && (
                <>
                  <h2>Brand & Theme</h2>
                  <div className="field">
                    <label>Site Name</label>
                    <input value={content.brand.name} onChange={e => updateBrand('name', e.target.value)} />
                  </div>
                  <div className="field">
                    <label>Logo URL</label>
                    <input value={content.brand.logoUrl} onChange={e => updateBrand('logoUrl', e.target.value)} />
                  </div>
                  <div className="row-inline">
                    <div className="field">
                      <label>Main Accent Color</label>
                      <input
                        type="color"
                        value={content.brand.accentColor}
                        onChange={e => updateBrand('accentColor', e.target.value)}
                        style={{ height: 42, padding: 4 }}
                      />
                    </div>
                    <div className="field">
                      <label>Default Theme</label>
                      <select value={content.brand.defaultTheme} onChange={e => updateBrand('defaultTheme', e.target.value)}>
                        <option value="light">Light</option>
                        <option value="dark">Dark</option>
                      </select>
                    </div>
                  </div>
                </>
              )}

              {tab === 'nav' && (
                <>
                  <h2>Top Navigation Links</h2>
                  {content.nav.map((item, idx) => (
                    <div className="item-box" key={item.id || idx}>
                      <div className="row-inline">
                        <div className="field">
                          <label>Label</label>
                          <input
                            value={item.label}
                            onChange={e => {
                              setDirty(true);
                              const next = [...content.nav];
                              next[idx] = { ...item, label: e.target.value };
                              setContent(prev => ({ ...prev, nav: next }));
                            }}
                          />
                        </div>
                        <div className="field">
                          <label>Link (href)</label>
                          <input
                            value={item.href}
                            onChange={e => {
                              setDirty(true);
                              const next = [...content.nav];
                              next[idx] = { ...item, href: e.target.value };
                              setContent(prev => ({ ...prev, nav: next }));
                            }}
                          />
                        </div>
                      </div>
                      <button
                        type="button"
                        className="btn btn-danger"
                        onClick={() => {
                          setDirty(true);
                          setContent(prev => ({ ...prev, nav: prev.nav.filter((_, i) => i !== idx) }));
                        }}
                      >
                        Remove Link
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    className="btn"
                    onClick={() => {
                      setDirty(true);
                      setContent(prev => ({
                        ...prev,
                        nav: [...prev.nav, { id: `nav_${Date.now()}`, label: 'New Link', href: '/' }]
                      }));
                    }}
                  >
                    + Add Link
                  </button>
                </>
              )}

              {tab === 'pricing' && (
                <>
                  <h2>Database Pricing Plans</h2>
                  {dbPlans.length === 0 ? (
                    <p className="muted-note">No plans loaded from D1 yet. Check backend connection.</p>
                  ) : (
                    dbPlans.map((plan, idx) => (
                      <div className="item-box" key={plan.id}>
                        <div className="row-inline">
                          <div className="field">
                            <label>Name ({plan.id})</label>
                            <input
                              value={plan.name}
                              onChange={e => {
                                const next = [...dbPlans];
                                next[idx] = { ...plan, name: e.target.value };
                                setDbPlans(next);
                              }}
                            />
                          </div>
                          <div className="field">
                            <label>Monthly Price (cents)</label>
                            <input
                              type="number"
                              min="0"
                              value={plan.priceMonthlyCents}
                              onChange={e => {
                                const next = [...dbPlans];
                                next[idx] = { ...plan, priceMonthlyCents: e.target.value };
                                setDbPlans(next);
                              }}
                            />
                          </div>
                        </div>
                        <div className="field">
                          <label>Description</label>
                          <input
                            value={plan.description}
                            onChange={e => {
                              const next = [...dbPlans];
                              next[idx] = { ...plan, description: e.target.value };
                              setDbPlans(next);
                            }}
                          />
                        </div>
                        <div className="field">
                          <label>Features (one per line)</label>
                          <textarea
                            value={(plan.features || []).join('\n')}
                            onChange={e => {
                              const next = [...dbPlans];
                              next[idx] = {
                                ...plan,
                                features: e.target.value.split('\n').filter(Boolean)
                              };
                              setDbPlans(next);
                            }}
                          />
                        </div>
                        <button type="button" className="btn btn-primary" disabled={saving} onClick={() => saveDbPlan(plan)}>
                          Save {plan.name} Plan
                        </button>
                      </div>
                    ))
                  )}
                </>
              )}

              {tab === 'footer' && (
                <>
                  <h2>Footer</h2>
                  <div className="field">
                    <label>Copyright Text</label>
                    <input
                      value={content.footer.copyright}
                      onChange={e => {
                        setDirty(true);
                        setContent(prev => ({
                          ...prev,
                          footer: { ...prev.footer, copyright: e.target.value }
                        }));
                      }}
                    />
                  </div>
                  {content.footer.links.map((lk, idx) => (
                    <div className="row-inline" key={idx}>
                      <div className="field">
                        <label>Link Label</label>
                        <input
                          value={lk.label}
                          onChange={e => {
                            setDirty(true);
                            const links = [...content.footer.links];
                            links[idx] = { ...lk, label: e.target.value };
                            setContent(prev => ({ ...prev, footer: { ...prev.footer, links } }));
                          }}
                        />
                      </div>
                      <div className="field">
                        <label>URL</label>
                        <input
                          value={lk.href}
                          onChange={e => {
                            setDirty(true);
                            const links = [...content.footer.links];
                            links[idx] = { ...lk, href: e.target.value };
                            setContent(prev => ({ ...prev, footer: { ...prev.footer, links } }));
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </>
              )}
            </div>

            <div className="card">
              <h2>Live Preview</h2>
              <div className="preview-frame">
                <div className="preview-nav">
                  <strong style={{ fontSize: 14 }}>{content.brand.name}</strong>
                  <div className="preview-links">
                    {content.nav.map((n, i) => (
                      <span key={i}>{n.label}</span>
                    ))}
                  </div>
                </div>
                <div className="preview-hero">
                  <div>
                    <h3>{content.hero.headline}</h3>
                    <p>{content.hero.subtext}</p>
                    <span className="preview-btn" style={{ background: accent }}>
                      {content.hero.primaryButtonText}
                    </span>
                    <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 8 }}>
                      {(() => {
                        const note = content.hero.priceNote || '';
                        const hl = (content.hero.priceHighlight || '').trim();
                        if (hl && note.includes(hl)) {
                          const i = note.indexOf(hl);
                          return (
                            <>
                              {note.slice(0, i)}
                              <span style={{ color: accent, fontWeight: 700 }}>{hl}</span>
                              {note.slice(i + hl.length)}
                            </>
                          );
                        }
                        if (hl) {
                          return (
                            <>
                              {note} <span style={{ color: accent, fontWeight: 700 }}>{hl}</span>
                            </>
                          );
                        }
                        const m = note.match(/([$₹€£]\s?\d+(?:\.\d{1,2})?(?:\s*\/\s*\w+)?)/);
                        if (m && m.index !== undefined) {
                          return (
                            <>
                              {note.slice(0, m.index)}
                              <span style={{ color: accent, fontWeight: 700 }}>{m[0]}</span>
                              {note.slice(m.index + m[0].length)}
                            </>
                          );
                        }
                        return note;
                      })()}
                    </div>
                  </div>
                  <img src={content.hero.heroImageUrl} alt="Hero preview" />
                </div>
                <div className="preview-plans">
                  {(dbPlans.length > 0 ? dbPlans : content.pricing.plans).map(p => (
                    <div
                      className="preview-plan"
                      key={p.id}
                      style={{ borderColor: (p.isPopular || p.popular) ? accent : 'var(--border)' }}
                    >
                      <span>{p.name}</span>
                      <strong>
                        {p.priceMonthlyCents !== undefined
                          ? `$${(Number(p.priceMonthlyCents) / 100).toFixed(2)}`
                          : p.priceMonthly}
                        /mo
                      </strong>
                    </div>
                  ))}
                </div>
                <div className="preview-footer">
                  <span>{content.footer.copyright}</span>
                  <span>{content.footer.links.map(l => l.label).join(' · ')}</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
