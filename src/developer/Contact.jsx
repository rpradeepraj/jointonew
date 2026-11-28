import React, { useState, useEffect } from 'react';
import { portfolioData } from '../mock/portfolioData';
import '../features/contact/contact.css';

const EMPTY_FORM = { name: '', email: '', subject: '', message: '' };

export default function Contact() {
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [submitted, setSubmitted] = useState(false);
  const [mailtoUrl, setMailtoUrl] = useState('');
  const { email, phone, location, linkedin, linkedinDisplay, resumeUrl } = portfolioData.personalInfo;
  const whatsappDigits = phone.replace(/\D/g, '');

  useEffect(() => {
    if (window.lucide) {
      window.lucide.createIcons();
    }
  }, [submitted]);

  const update = (field) => (e) => setFormData((prev) => ({ ...prev, [field]: e.target.value }));

  // The site has no backend, so the message is handed to the visitor's
  // email app with everything filled in — nothing is silently dropped.
  const handleSubmit = (e) => {
    e.preventDefault();
    const subject = formData.subject.trim() || `Message from ${formData.name}`;
    const body = `${formData.message}\n\n— ${formData.name}\n${formData.email}`;
    const url = `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    setMailtoUrl(url);
    setSubmitted(true);
    window.location.href = url;
  };

  const channels = [
    { icon: 'mail', label: 'Email', value: email, href: `mailto:${email}`, action: 'Send an email', tone: 'primary' },
    { icon: 'message-circle', label: 'WhatsApp / Call', value: phone, href: `https://wa.me/${whatsappDigits}`, action: 'Start a chat', tone: 'secondary', external: true },
    { icon: null, iconText: 'in', label: 'LinkedIn', value: linkedinDisplay.replace('linkedin.com/in/', '@'), href: linkedin, action: 'View profile', tone: 'accent', external: true },
    { icon: 'map-pin', label: 'Location', value: location.replace(/\s*\d{6}$/, ''), action: 'Open to remote work', tone: 'warning' }
  ];

  return (
    <section id="contact" className="section-padding section-alt">
      <div className="container">
        <div className="section-header text-center">
          <span className="section-tag">Say Hello</span>
          <h2 className="section-title">Get In Touch</h2>
          <p className="section-intro">Job opportunities, consultations or a new project — pick whichever way suits you.</p>
          <div className="title-underline"></div>
        </div>

        {/* Contact channels */}
        <ul className="ct-channels">
          {channels.map((c) => {
            const content = (
              <>
                <span className="ct-channel-icon" aria-hidden="true">{c.icon ? <i data-lucide={c.icon}></i> : <b className="ct-channel-icon-text">{c.iconText}</b>}</span>
                <span className="ct-channel-label">{c.label}</span>
                <span className="ct-channel-value">{c.value}</span>
                <span className="ct-channel-action">
                  {c.action}
                  {c.href && <i data-lucide="arrow-up-right" aria-hidden="true"></i>}
                </span>
              </>
            );
            return (
              <li key={c.label} className={`tone-${c.tone}`}>
                {c.href ? (
                  <a
                    className="ct-channel"
                    href={c.href}
                    {...(c.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                  >
                    {content}
                  </a>
                ) : (
                  <div className="ct-channel">{content}</div>
                )}
              </li>
            );
          })}
        </ul>

        <div className="ct-grid">
          {/* Message form */}
          <div className="ct-form-card">
            {!submitted ? (
              <form className="fx-form" onSubmit={handleSubmit}>
                <h3 className="fx-form-title">Send me a message</h3>
                <div className="fx-row">
                  <div className="fx-field">
                    <label htmlFor="ct-name">Name</label>
                    <input id="ct-name" type="text" required autoComplete="name" placeholder="Your name" value={formData.name} onChange={update('name')} />
                  </div>
                  <div className="fx-field">
                    <label htmlFor="ct-email">Email address</label>
                    <input id="ct-email" type="email" required autoComplete="email" placeholder="you@example.com" value={formData.email} onChange={update('email')} />
                  </div>
                </div>
                <div className="fx-field">
                  <label htmlFor="ct-subject">Subject <span className="fx-optional">(optional)</span></label>
                  <input id="ct-subject" type="text" placeholder="Project inquiry / Job opportunity" value={formData.subject} onChange={update('subject')} />
                </div>
                <div className="fx-field">
                  <label htmlFor="ct-message">Message</label>
                  <textarea id="ct-message" rows="5" required placeholder="Write your message here…" value={formData.message} onChange={update('message')}></textarea>
                </div>
                <button type="submit" className="btn btn-primary btn-full">
                  <i data-lucide="send"></i> Send Message
                </button>
                <p className="fx-note">Opens your email app with the message ready to send.</p>
              </form>
            ) : (
              <div className="fx-success">
                <span className="fx-success-icon" aria-hidden="true"><i data-lucide="check"></i></span>
                <h4>Your email is ready to send</h4>
                <p>Your email app should have opened with the message filled in — just press send. If nothing opened, use the button below or email {email} directly.</p>
                <div className="fx-success-actions">
                  <a href={mailtoUrl} className="btn btn-primary btn-small">
                    <i data-lucide="mail"></i> Open email app
                  </a>
                  <button type="button" onClick={() => { setSubmitted(false); setFormData(EMPTY_FORM); }} className="btn btn-secondary btn-small">
                    Write another
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Side card */}
          <aside className="ct-side">
            <div className="ct-side-card ct-side-primary">
              <span className="ct-side-icon" aria-hidden="true"><i data-lucide="zap"></i></span>
              <h3>Prefer a quick chat?</h3>
              <p>Message me on WhatsApp for the fastest reply about projects or opportunities.</p>
              <a href={`https://wa.me/${whatsappDigits}`} target="_blank" rel="noopener noreferrer" className="btn ct-btn-light btn-full">
                <i data-lucide="message-circle"></i> Chat on WhatsApp
              </a>
            </div>

            <div className="ct-side-card">
              <span className="ct-side-icon ct-side-icon--soft" aria-hidden="true"><i data-lucide="file-text"></i></span>
              <h3>Résumé</h3>
              <p>6+ years across React.js, React Native and ColdFusion — full details in PDF.</p>
              <a href={resumeUrl} download className="btn btn-secondary btn-full">
                <i data-lucide="download"></i> Download Résumé
              </a>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
