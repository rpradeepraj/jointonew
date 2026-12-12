import React, { useEffect } from 'react';
import { portfolioData } from '../mock/portfolioData';
import '../features/hero/hero.css';
import HeroArt from '../features/themes/HeroArt';

const CORE_STACK = ['React.js', 'React Native', 'Redux', 'ColdFusion', 'AWS', 'OpenLayers'];

export default function Hero({ profile }) {
  const staticInfo = portfolioData.personalInfo;

  // Bind name and bio dynamically to live GitHub profile
  const name = profile && profile.name ? profile.name : staticInfo.name;
  const [firstName, ...restOfName] = name.trim().split(/\s+/);
  const lastName = restOfName.join(' ');
  const bio = profile && profile.bio ? profile.bio : staticInfo.bio;

  // Always use the local profile.jpg with correct prefix depending on env
  const isProd = import.meta.env.PROD;
  const profileImg = isProd ? '/jointonew/profile.jpg' : '/profile.jpg';

  const stats = [
    { value: '6+', label: 'Years of experience', icon: 'briefcase', tone: 'primary' },
    { value: '10+', label: 'Major systems delivered', icon: 'layers', tone: 'secondary' },
    { value: '2', label: 'State governments served', icon: 'landmark', tone: 'accent' },
    { value: String(portfolioData.awardsData.length), label: 'Delivery awards won', icon: 'trophy', tone: 'warning' }
  ];

  useEffect(() => {
    if (window.lucide) {
      window.lucide.createIcons();
    }
  }, []);

  return (
    <section id="hero">
      <HeroArt />
      <div className="container">
        <div className="hx-grid">
          {/* Text column */}
          <div className="hx-content">
            <p className="hx-status">
              <span className="hx-status-dot" aria-hidden="true" />
              Available for freelance &amp; remote work
              <span className="hx-status-sep" aria-hidden="true">·</span>
              <span className="hx-status-loc">
                <i data-lucide="map-pin" aria-hidden="true"></i>
                Chennai, India
              </span>
            </p>

            <h1 className="hx-title">
              <span className="hx-hello">Hi, I'm</span>
              <span className="hx-name">
                <span className="hx-name-first">{firstName}</span> <span className="hx-name-last">{lastName}</span>
              </span>
            </h1>

            <p className="hx-role">
              <span className="hx-role-main">Senior Software Engineer</span>
              <span className="hx-role-sub">React.js &amp; React Native</span>
            </p>

            <p className="hx-bio">{bio}</p>

            <div className="hx-actions">
              <a href="#develop-app" className="btn btn-primary">
                <i data-lucide="rocket"></i> Develop Your Application
              </a>
              <a href="#contact" className="btn btn-secondary">
                <i data-lucide="mail"></i> Get In Touch
              </a>
            </div>

            <div className="hx-stack">
              <span className="hx-stack-label">Core stack</span>
              <ul className="hx-stack-list">
                {CORE_STACK.map((tech) => (
                  <li key={tech}>{tech}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* Photo column */}
          <div className="hx-visual">
            <div className="hx-photo-wrap">
              <span className="hx-photo-block" aria-hidden="true" />
              <img src={profileImg} alt={name} className="hx-photo" />

              <div className="hx-float hx-float-top">
                <span className="hx-float-icon tone-secondary" aria-hidden="true">
                  <i data-lucide="smartphone"></i>
                </span>
                <span>
                  <strong>React Native</strong>
                  <small>Android apps</small>
                </span>
              </div>

              <div className="hx-float hx-float-bottom">
                <span className="hx-float-icon tone-primary" aria-hidden="true">
                  <i data-lucide="atom"></i>
                </span>
                <span>
                  <strong>React.js</strong>
                  <small>Web platforms</small>
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Stats strip */}
        <ul className="hx-stats">
          {stats.map((s) => (
            <li key={s.label} className={`hx-stat tone-${s.tone}`}>
              <span className="hx-stat-icon" aria-hidden="true">
                <i data-lucide={s.icon}></i>
              </span>
              <span className="hx-stat-text">
                <span className="hx-stat-value">{s.value}</span>
                <span className="hx-stat-label">{s.label}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
