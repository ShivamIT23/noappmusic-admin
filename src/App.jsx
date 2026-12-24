import React, { useEffect, useRef, useState } from 'react';
import { DEFAULT_CONTENT } from './defaultContent.js';

const STORAGE_KEY = 'noappmusic_admin_site_content_v1';

const TABS = [
  { id: 'hero', label: 'Hero & Photo' },
  { id: 'brand', label: 'Brand & Color' },
  { id: 'nav', label: 'Menu Links' },
  { id: 'pricing', label: 'Pricing Plans' },
  { id: 'footer', label: 'Footer' },
  { id: 'publish', label: 'Publish / API' }
];

function loadInitial() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_CONTENT;
    return { ...DEFAULT_CONTENT, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_CONTENT;
  }
}

export default function App() {
  const [content, setContent] = useState(loadInitial);
  const [tab, setTab] = useState('hero');
  const [toast, setToast] = useState('');
  const [apiUrl, setApiUrl] = useState('https://api.noappmusic.online');
  const [adminToken, setAdminToken] = useState('');
  const fileInputRef = useRef(null);

  const notify = msg => {
    setToast(msg);
    setTimeout(() => setToast(''), 2600);
  };

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(content));
    } catch {
      // Ignore quota errors
    }
  }, [content]);

  const updateHero = (key, value) => {
    setContent(prev => ({ ...prev, hero: { ...prev.hero, [key]: value } }));
  };

  const updateBrand = (key, value) => {
    setContent(prev => ({ ...prev, brand: { ...prev.brand, [key]: value } }));
  };

  const handleHeroImageFile = e => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateHero('heroImageUrl', reader.result);
        notify('Hero image updated in preview');
      }
    };
    reader.readAsDataURL(file);
  };

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(content, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'site-content.json';
    a.click();
    URL.revokeObjectURL(url);
    notify('Exported site-content.json');
  };

  const importJson = e => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        setContent({ ...DEFAULT_CONTENT, ...parsed });
        notify('Imported site-content.json');
      } catch {
        notify('Invalid JSON file');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const resetAll = () => {
    setContent(DEFAULT_CONTENT);
    notify('Reset to defaults');
  };

  const publishToApi = async () => {
    const base = apiUrl.trim().replace(/\/+$/, '');
    if (!base) {
      notify('Enter your backend API URL');
      return;
    }
    try {
      const res = await fetch(`${base}/api/admin/site-content/default`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(adminToken ? { Authorization: `Bearer ${adminToken}` } : {})
        },
        body: JSON.stringify(content)
      });
      if (!res.ok) {
        notify(`Backend returned HTTP ${res.status} (check URL & admin token)`);
        return;
      }
      notify('Published to backend!');
    } catch {
      notify('Could not reach backend — use Export site-content.json');
    }
  };

  const accent = content.brand.accentColor || '#e84118';

  return (
    <div className="admin-shell" style={{ '--accent': accent }}>
      <aside className="admin-sidebar">
        <div className="brand">
          <span className="brand-dot" />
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
      </aside>

      <main className="admin-main">
        <div className="topbar">
          <h1>{TABS.find(t => t.id === tab)?.label}</h1>
          <div className="actions">
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              hidden
              onChange={importJson}
            />
            <button type="button" className="btn" onClick={() => fileInputRef.current?.click()}>
              Import JSON
            </button>
            <button type="button" className="btn btn-primary" onClick={exportJson}>
              Export site-content.json
            </button>
            <button type="button" className="btn btn-danger" onClick={resetAll}>
              Reset
            </button>
          </div>
        </div>

        <div className="workspace-grid">
          {/* Editor Column */}
          <div className="card">
            {tab === 'hero' && (
              <>
                <h2>Home Page Hero</h2>
                <div className="field">
                  <label>Headline</label>
                  <input
                    value={content.hero.headline}
                    onChange={e => updateHero('headline', e.target.value)}
                  />
                </div>
                <div className="field">
                  <label>Subheading (1 line)</label>
                  <textarea
                    value={content.hero.subtext}
                    onChange={e => updateHero('subtext', e.target.value)}
                  />
                </div>
                <div className="row-inline">
                  <div className="field">
                    <label>Primary Button</label>
                    <input
                      value={content.hero.primaryButtonText}
                      onChange={e => updateHero('primaryButtonText', e.target.value)}
                    />
                  </div>
                  <div className="field">
                    <label>Secondary Button</label>
                    <input
                      value={content.hero.secondaryButtonText}
                      onChange={e => updateHero('secondaryButtonText', e.target.value)}
                    />
                  </div>
                </div>
                <div className="field">
                  <label>Hero Image URL</label>
                  <input
                    value={content.hero.heroImageUrl}
                    onChange={e => updateHero('heroImageUrl', e.target.value)}
                  />
                </div>
                <div className="field">
                  <label>Or Upload Local Photo (Preview)</label>
                  <input type="file" accept="image/*" onChange={handleHeroImageFile} />
                </div>
                <div className="field">
                  <label>Pricing Line Under Button</label>
                  <input
                    value={content.hero.priceNote}
                    onChange={e => updateHero('priceNote', e.target.value)}
                  />
                </div>
              </>
            )}

            {tab === 'brand' && (
              <>
                <h2>Brand & Theme</h2>
                <div className="field">
                  <label>Site Name</label>
                  <input
                    value={content.brand.name}
                    onChange={e => updateBrand('name', e.target.value)}
                  />
                </div>
                <div className="field">
                  <label>Logo URL</label>
                  <input
                    value={content.brand.logoUrl}
                    onChange={e => updateBrand('logoUrl', e.target.value)}
                  />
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
                    <select
                      value={content.brand.defaultTheme}
                      onChange={e => updateBrand('defaultTheme', e.target.value)}
                    >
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
                      onClick={() =>
                        setContent(prev => ({
                          ...prev,
                          nav: prev.nav.filter((_, i) => i !== idx)
                        }))
                      }
                    >
                      Remove Link
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  className="btn"
                  onClick={() =>
                    setContent(prev => ({
                      ...prev,
                      nav: [...prev.nav, { id: `nav_${Date.now()}`, label: 'New Link', href: '/' }]
                    }))
                  }
                >
                  + Add Link
                </button>
              </>
            )}

            {tab === 'pricing' && (
              <>
                <h2>Pricing Page</h2>
                <div className="field">
                  <label>Heading</label>
                  <input
                    value={content.pricing.heading}
                    onChange={e =>
                      setContent(prev => ({
                        ...prev,
                        pricing: { ...prev.pricing, heading: e.target.value }
                      }))
                    }
                  />
                </div>
                <div className="field">
                  <label>Subheading</label>
                  <input
                    value={content.pricing.subheading}
                    onChange={e =>
                      setContent(prev => ({
                        ...prev,
                        pricing: { ...prev.pricing, subheading: e.target.value }
                      }))
                    }
                  />
                </div>
                {content.pricing.plans.map((plan, idx) => (
                  <div className="item-box" key={plan.id}>
                    <div className="row-inline">
                      <div className="field">
                        <label>Plan Name</label>
                        <input
                          value={plan.name}
                          onChange={e => {
                            const plans = [...content.pricing.plans];
                            plans[idx] = { ...plan, name: e.target.value };
                            setContent(prev => ({ ...prev, pricing: { ...prev.pricing, plans } }));
                          }}
                        />
                      </div>
                      <div className="field">
                        <label>Monthly Price</label>
                        <input
                          value={plan.priceMonthly}
                          onChange={e => {
                            const plans = [...content.pricing.plans];
                            plans[idx] = { ...plan, priceMonthly: e.target.value };
                            setContent(prev => ({ ...prev, pricing: { ...prev.pricing, plans } }));
                          }}
                        />
                      </div>
                    </div>
                    <div className="field">
                      <label>Description</label>
                      <input
                        value={plan.description}
                        onChange={e => {
                          const plans = [...content.pricing.plans];
                          plans[idx] = { ...plan, description: e.target.value };
                          setContent(prev => ({ ...prev, pricing: { ...prev.pricing, plans } }));
                        }}
                      />
                    </div>
                    <div className="field">
                      <label>Features (one per line)</label>
                      <textarea
                        value={plan.features.join('\n')}
                        onChange={e => {
                          const plans = [...content.pricing.plans];
                          plans[idx] = {
                            ...plan,
                            features: e.target.value.split('\n').filter(Boolean)
                          };
                          setContent(prev => ({ ...prev, pricing: { ...prev.pricing, plans } }));
                        }}
                      />
                    </div>
                  </div>
                ))}
              </>
            )}

            {tab === 'footer' && (
              <>
                <h2>Footer</h2>
                <div className="field">
                  <label>Copyright Text</label>
                  <input
                    value={content.footer.copyright}
                    onChange={e =>
                      setContent(prev => ({
                        ...prev,
                        footer: { ...prev.footer, copyright: e.target.value }
                      }))
                    }
                  />
                </div>
                {content.footer.links.map((lk, idx) => (
                  <div className="row-inline" key={idx}>
                    <div className="field">
                      <label>Link Label</label>
                      <input
                        value={lk.label}
                        onChange={e => {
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

            {tab === 'publish' && (
              <>
                <h2>Publish to Backend (Optional)</h2>
                <p style={{ margin: 0, fontSize: 13, color: 'var(--muted)' }}>
                  Your edits auto-save in this browser. Export <code>site-content.json</code> to
                  update the site manually, or push directly to a Go backend admin endpoint.
                </p>
                <div className="field">
                  <label>Go Backend URL</label>
                  <input value={apiUrl} onChange={e => setApiUrl(e.target.value)} />
                </div>
                <div className="field">
                  <label>Admin Bearer Token</label>
                  <input
                    type="password"
                    placeholder="Optional"
                    value={adminToken}
                    onChange={e => setAdminToken(e.target.value)}
                  />
                </div>
                <button type="button" className="btn btn-primary" onClick={publishToApi}>
                  Push Changes to API
                </button>
              </>
            )}
          </div>

          {/* Live Preview Column */}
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
                    {content.hero.priceNote}
                  </div>
                </div>
                <img src={content.hero.heroImageUrl} alt="Hero preview" />
              </div>
              <div className="preview-plans">
                {content.pricing.plans.map(p => (
                  <div
                    className="preview-plan"
                    key={p.id}
                    style={{ borderColor: p.popular ? accent : 'var(--border)' }}
                  >
                    <span>{p.name}</span>
                    <strong>{p.priceMonthly}/mo</strong>
                    <div style={{ color: 'var(--muted)' }}>{p.storageLabel}</div>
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
      </main>

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
