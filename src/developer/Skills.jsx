import React, { useEffect } from 'react';
import { portfolioData } from '../mock/portfolioData';
import '../features/skills/skills.css';

// Level → filled dots (out of 4).
const LEVELS = [
  { key: 'expert', label: 'Expert', dots: 4 },
  { key: 'advanced', label: 'Advanced', dots: 3 },
  { key: 'intermediate', label: 'Intermediate', dots: 2 },
  { key: 'basics', label: 'Basics', dots: 1 }
];
const DOTS = Object.fromEntries(LEVELS.map((l) => [l.key, l.dots]));

// One colour per category card, cycling through the palette.
const TONES = ['primary', 'secondary', 'accent', 'warning'];

function LevelDots({ count, label }) {
  return (
    <span className="sk-dots" {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}>
      {[1, 2, 3, 4].map((i) => (
        <span key={i} className={i <= count ? 'on' : ''} />
      ))}
    </span>
  );
}

export default function Skills() {
  useEffect(() => {
    if (window.lucide) {
      window.lucide.createIcons();
    }
  }, []);

  return (
    <section id="skills" className="section-padding section-alt">
      <div className="container">
        <div className="section-header text-center">
          <span className="section-tag">Technical Competence</span>
          <h2 className="section-title">Skills & Technologies</h2>
          <div className="title-underline"></div>
        </div>

        <ul className="sk-legend" aria-label="Skill level legend">
          {LEVELS.map((l) => (
            <li key={l.key}>
              <LevelDots count={l.dots} label="" />
              {l.label}
            </li>
          ))}
        </ul>

        <div className="sk-grid">
          {portfolioData.skillsData.map((category, index) => (
            <article key={category.id} className={`sk-card sk-tone-${TONES[index % TONES.length]}`}>
              <div className="sk-card-head">
                <span className="sk-icon" aria-hidden="true">
                  <i data-lucide={category.icon}></i>
                </span>
                <h3 className="sk-card-title">{category.label}</h3>
                <span className="sk-count">{category.skills.length} skills</span>
              </div>

              <ul className="sk-chips">
                {category.skills.map((skill) => {
                  const key = skill.level.toLowerCase();
                  return (
                    <li key={skill.name} className="sk-chip" title={`${skill.name} — ${skill.level}`}>
                      <span className="sk-chip-name">{skill.name}</span>
                      <LevelDots count={DOTS[key] ?? 2} label={skill.level} />
                    </li>
                  );
                })}
              </ul>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
