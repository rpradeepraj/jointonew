import React, { useState, useEffect } from 'react';
import { portfolioData } from '../mock/portfolioData';
import '../features/develop-app/develop-app.css';

const WHATSAPP_NUMBER = '918428402482';

const PROJECT_TYPES = [
  { id: 'mobile-app', label: 'Mobile App', icon: 'smartphone' },
  { id: 'web-app', label: 'Web Portal', icon: 'globe' },
  { id: 'gis-map', label: 'GIS & Maps', icon: 'map' },
  { id: 'coldfusion', label: 'Backend / APIs', icon: 'server' },
  { id: 'other', label: 'Something else', icon: 'sparkles' }
];

const PROCESS = [
  { title: 'Share your idea', desc: 'Tell me what you want to build and who it is for.' },
  { title: 'Free consultation', desc: 'We agree on scope, features, timeline and cost.' },
  { title: 'Design & build', desc: 'Regular demos so you see progress every week.' },
  { title: 'Launch & support', desc: 'Deployment, handover and help after go-live.' }
];

const TONES = ['primary', 'secondary', 'accent', 'warning'];
const EMPTY_FORM = { name: '', email: '', appType: '', desc: '' };

export default function DevelopApp() {
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [typeError, setTypeError] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [whatsappUrl, setWhatsappUrl] = useState('');

  useEffect(() => {
    if (window.lucide) {
      window.lucide.createIcons();
    }
  }, [submitted]);

  const update = (field) => (e) => setFormData((prev) => ({ ...prev, [field]: e.target.value }));

  const pickType = (id) => {
    setFormData((prev) => ({ ...prev, appType: id }));
    setTypeError(false);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.appType) {
      setTypeError(true);
      return;
    }
    const typeLabel = PROJECT_TYPES.find((t) => t.id === formData.appType)?.label || 'Custom Application';
    const message = `Hello Pradeep! I'd like to discuss a new application project.

👤 Name: ${formData.name}
📧 Email: ${formData.email}
📱 Project type: ${typeLabel}
📝 Details: ${formData.desc}`;

    const link = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
    setWhatsappUrl(link);
    setSubmitted(true);
    window.open(link, '_blank', 'noopener,noreferrer');
  };

  const handleReset = () => {
    setSubmitted(false);
    setFormData(EMPTY_FORM);
    setWhatsappUrl('');
  };

  return (
    <section id="develop-app" className="section-padding">
      <div className="container">
        <div className="section-header text-center">
          <span className="section-tag">Work With Me</span>
          <h2 className="section-title">Want to Develop an Application?</h2>
          <p className="section-intro">Have a project idea? Let's turn it into a high-performance web or mobile app.</p>
          <div className="title-underline"></div>
        </div>

        {/* Services */}
        <ul className="da-services">
          {portfolioData.servicesData.map((service, index) => (
            <li key={service.title} className={`da-service tone-${TONES[index % TONES.length]}`}>
              <span className="da-service-icon" aria-hidden="true">
                <i data-lucide={service.icon}></i>
              </span>
              <h3 className="da-service-title">{service.title}</h3>
              <p className="da-service-desc">{service.desc}</p>
            </li>
          ))}
        </ul>

        {/* Process + form panel */}
        <div className="da-panel">
          <div className="da-panel-info">
            <span className="da-panel-tag">Free project consultation</span>
            <h3 className="da-panel-title">Have an idea? Let's build it together.</h3>
            <p className="da-panel-text">
              I work with businesses, start-ups and government teams to design and deliver production-ready software.
            </p>

            <ol className="da-steps">
              {PROCESS.map((step, i) => (
                <li key={step.title}>
                  <span className="da-step-num">{i + 1}</span>
                  <span>
                    <strong>{step.title}</strong>
                    <small>{step.desc}</small>
                  </span>
                </li>
              ))}
            </ol>
          </div>

          <div className="da-form-card">
            {!submitted ? (
              <form className="fx-form" onSubmit={handleSubmit}>
                <h4 className="fx-form-title">Tell me about your project</h4>

                <div className="fx-row">
                  <div className="fx-field">
                    <label htmlFor="da-name">Your name</label>
                    <input id="da-name" type="text" required autoComplete="name" placeholder="John Doe" value={formData.name} onChange={update('name')} />
                  </div>
                  <div className="fx-field">
                    <label htmlFor="da-email">Email address</label>
                    <input id="da-email" type="email" required autoComplete="email" placeholder="john@example.com" value={formData.email} onChange={update('email')} />
                  </div>
                </div>

                <fieldset className="fx-field">
                  <legend>Project type</legend>
                  <div className="fx-chips" role="radiogroup">
                    {PROJECT_TYPES.map((type) => (
                      <label key={type.id} className={`fx-chip ${formData.appType === type.id ? 'active' : ''}`}>
                        <input
                          type="radio"
                          name="da-type"
                          value={type.id}
                          checked={formData.appType === type.id}
                          onChange={() => pickType(type.id)}
                        />
                        <i data-lucide={type.icon} aria-hidden="true"></i>
                        {type.label}
                      </label>
                    ))}
                  </div>
                  {typeError && <p className="fx-error" role="alert">Please choose a project type.</p>}
                </fieldset>

                <div className="fx-field">
                  <label htmlFor="da-desc">Project details</label>
                  <textarea
                    id="da-desc"
                    rows="4"
                    required
                    placeholder="What do you want to build? Who will use it? Key features?"
                    value={formData.desc}
                    onChange={update('desc')}
                  ></textarea>
                </div>

                <button type="submit" className="btn btn-primary btn-full">
                  <i data-lucide="message-circle"></i> Send via WhatsApp
                </button>
                <p className="fx-note">Opens WhatsApp with your details filled in — nothing is stored on this site.</p>
              </form>
            ) : (
              <div className="fx-success">
                <span className="fx-success-icon" aria-hidden="true"><i data-lucide="check"></i></span>
                <h4>Your project details are ready!</h4>
                <p>
                  WhatsApp should have opened in a new tab. If it didn't, use the button below to send your details to Pradeep.
                </p>
                <div className="fx-success-actions">
                  <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="btn btn-primary btn-small">
                    <i data-lucide="message-circle"></i> Open WhatsApp
                  </a>
                  <button type="button" onClick={handleReset} className="btn btn-secondary btn-small">
                    Start again
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
