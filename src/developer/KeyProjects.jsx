import React, { useState } from 'react';
import { portfolioData } from '../mock/portfolioData';

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'mobile', label: 'Mobile' },
  { id: 'web', label: 'Web' },
  { id: 'gis', label: 'GIS & Maps' }
];

// Which filter buckets a project belongs to, derived from its category text.
function platformsOf(project) {
  const c = (project.category || '').toLowerCase();
  const set = new Set();
  if (c.includes('mobile')) set.add('mobile');
  if (c.includes('web')) set.add('web');
  if (c.includes('gis') || c.includes('remote sensing')) set.add('gis');
  return set;
}

export default function KeyProjects() {
  const [filter, setFilter] = useState('all');
  const projects = portfolioData.keyProjects;
  const counts = Object.fromEntries(
    FILTERS.map((f) => [f.id, f.id === 'all' ? projects.length : projects.filter((p) => platformsOf(p).has(f.id)).length])
  );

  return (
    <>
      <div className="kp-filters" role="group" aria-label="Filter projects">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            className={`kp-filter ${filter === f.id ? 'active' : ''}`}
            aria-pressed={filter === f.id}
            onClick={() => setFilter(f.id)}
          >
            {f.label}
            <span className="kp-filter-count">{counts[f.id]}</span>
          </button>
        ))}
      </div>

      <div className="kp-grid">
        {projects.map((proj) => {
          const [title, subtitle] = proj.name.split(' – ');
          // Cards stay mounted and are hidden instead, so their icons survive filtering.
          const visible = filter === 'all' || platformsOf(proj).has(filter);
          return (
            <article key={proj.name} className={`kp-card tone-${proj.tone || 'primary'}`} hidden={!visible}>
              <div className="kp-cover">
                <span className="kp-icon" aria-hidden="true">
                  <i data-lucide={proj.icon || 'folder'}></i>
                </span>
                <span className="kp-cover-meta">
                  <span className="kp-category">{proj.category}</span>
                  <span className="kp-date">{proj.date}</span>
                </span>
              </div>

              <div className="kp-body">
                <h3 className="kp-title">{title}</h3>
                {subtitle && <p className="kp-subtitle">{subtitle}</p>}

                <p className="kp-client">
                  <i data-lucide="building-2" aria-hidden="true"></i>
                  <span>{proj.client}</span>
                </p>

                <p className="kp-desc">{proj.desc}</p>

                <ul className="kp-tags" aria-label="Technologies">
                  {proj.tags.map((tag) => (
                    <li key={tag}>{tag}</li>
                  ))}
                </ul>
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}
