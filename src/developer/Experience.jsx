import React, { useEffect } from 'react';
import { portfolioData } from '../mock/portfolioData';
import '../features/experience/experience.css';
import KeyProjects from './KeyProjects';

function initials(name) {
  return name
    .split(/\s+/)
    .filter((w) => /^[A-Za-z]/.test(w) && !/^(pvt|ltd|private|limited)$/i.test(w))
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');
}

/** "2021-01", "2026-05" → "5 yrs 4 mos" (whole months between the two dates). */
function duration(start, end) {
  const [sy, sm] = start.split('-').map(Number);
  const [ey, em] = end.split('-').map(Number);
  const months = (ey - sy) * 12 + (em - sm);
  const y = Math.floor(months / 12);
  const m = months % 12;
  const part = (n, unit) => (n ? `${n} ${unit}${n > 1 ? 's' : ''}` : '');
  return [part(y, 'yr'), part(m, 'mo')].filter(Boolean).join(' ');
}

export default function Experience() {
  useEffect(() => {
    if (window.lucide) {
      window.lucide.createIcons();
    }
  }, []);

  return (
    <section id="experience" className="section-padding">
      <div className="container">
        <div className="section-header text-center">
          <span className="section-tag">Career History</span>
          <h2 className="section-title">Professional Experience</h2>
          <div className="title-underline"></div>
        </div>

        <div className="xp-list">
          {portfolioData.experienceData.map((job) => (
            <article key={job.company} className={`xp-card reveal tone-${job.tone || 'primary'}`}>
              {/* Tinted cover band */}
              <div className="xp-cover">
                <div className="xp-logo" aria-hidden="true">{initials(job.companyName || job.company)}</div>
                <div className="xp-head-main">
                  <div className="xp-title-row">
                    <h3 className="xp-title">{job.title}</h3>
                    {job.badge && <span className="xp-badge">{job.badge}</span>}
                  </div>
                  <p className="xp-company">
                    <span className="xp-company-name">{job.companyName || job.company}</span>
                    {job.location && (
                      <span className="xp-meta">
                        <i data-lucide="map-pin" aria-hidden="true"></i>
                        {job.location}
                      </span>
                    )}
                  </p>
                </div>
                <div className="xp-dates">
                  <span className="xp-date-range">
                    <i data-lucide="calendar" aria-hidden="true"></i>
                    {job.date}
                  </span>
                  {job.start && job.end && <span className="xp-duration">{duration(job.start, job.end)}</span>}
                </div>
              </div>

              <div className="xp-body">
                {/* Main column */}
                <div className="xp-main">
                  <p className="xp-desc">{job.desc}</p>
                  <h4 className="xp-label">Key contributions</h4>
                  <ul className="xp-bullets">
                    {job.bullets.map((bullet) => (
                      <li key={bullet}>
                        <i data-lucide="check" aria-hidden="true"></i>
                        <span>{bullet}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Side column */}
                <aside className="xp-side">
                  {job.highlights?.length > 0 && (
                    <div className="xp-side-block">
                      <h4 className="xp-label">Impact</h4>
                      <dl className="xp-highlights">
                        {job.highlights.map((h) => (
                          <div key={h.label} className="xp-highlight">
                            <dd>{h.value}</dd>
                            <dt>{h.label}</dt>
                          </div>
                        ))}
                      </dl>
                    </div>
                  )}
                  <div className="xp-side-block">
                    <h4 className="xp-label">Tech stack</h4>
                    <ul className="xp-tags" aria-label="Technologies">
                      {job.tags.map((tag) => (
                        <li key={tag}>{tag}</li>
                      ))}
                    </ul>
                  </div>
                </aside>
              </div>
            </article>
          ))}
        </div>

        <div className="section-header text-center" style={{ marginTop: '5rem' }}>
          <span className="section-tag">Delivered Work</span>
          <h2 className="section-title">Key Projects</h2>
          <div className="title-underline"></div>
        </div>
        <KeyProjects />

        <div className="hl-grid">
          <article className="hl-card hl-tone-warning">
            <div className="hl-head">
              <span className="hl-icon" aria-hidden="true"><i data-lucide="trophy"></i></span>
              <h3 className="hl-title">Awards & Achievements</h3>
              <span className="hl-count">{portfolioData.awardsData.length} awards</span>
            </div>
            <ul className="hl-list">
              {portfolioData.awardsData.map((a) => (
                <li key={a.title} className="hl-item">
                  <span className="hl-item-icon" aria-hidden="true"><i data-lucide={a.icon || 'award'}></i></span>
                  <div>
                    <h4 className="hl-item-title">{a.title}</h4>
                    <p className="hl-item-desc">{a.desc}</p>
                  </div>
                </li>
              ))}
            </ul>
          </article>

          <article className="hl-card hl-tone-accent">
            <div className="hl-head">
              <span className="hl-icon" aria-hidden="true"><i data-lucide="rocket"></i></span>
              <h3 className="hl-title">Learning & Exploration</h3>
              <span className="hl-count">In progress</span>
            </div>
            <ul className="hl-list">
              {portfolioData.learningData.map((item) => (
                <li key={item.title} className="hl-item">
                  <span className="hl-item-icon" aria-hidden="true"><i data-lucide={item.icon || 'sparkles'}></i></span>
                  <div>
                    <h4 className="hl-item-title">{item.title}</h4>
                    <p className="hl-item-desc">{item.desc}</p>
                    {item.tags?.length > 0 && (
                      <ul className="hl-tags" aria-label="Technologies">
                        {item.tags.map((tag) => <li key={tag}>{tag}</li>)}
                      </ul>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </article>
        </div>
      </div>
    </section>
  );
}
