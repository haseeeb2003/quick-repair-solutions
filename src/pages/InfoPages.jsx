import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  MapPin,
  Mic,
  Award,
  CheckCircle2,
  Search,
  AlertTriangle
} from 'lucide-react';
import { apiRequest } from '../api/client';
import { useApp } from '../context/AppContext';
import ListenButton from '../components/ListenButton';

export function HowItWorksPage() {
  return (
    <div className="qrs-container" style={{ padding: '56px 28px' }}>
      <div style={{ maxWidth: '720px', marginBottom: '44px' }}>
        <div className="eyebrow" style={{ marginBottom: '10px' }}>How It Works</div>
        <h1 style={{ fontSize: '36px', fontWeight: 700, lineHeight: 1.15, marginBottom: '14px' }}>
          A direct bridge between households and local service providers.
        </h1>
        <p style={{ color: 'var(--ink-tertiary)', fontSize: '16px', lineHeight: 1.65 }}>
          No online payment walls or platform markups. Discover service providers closest to your street,
          review verified client history, and settle directly on-site after work.
        </p>
      </div>

      <div className="grid-2">
        <div className="qrs-card" style={{ padding: '32px' }}>
          <div className="eyebrow" style={{ marginBottom: '8px' }}>For Homeowners</div>
          <h2 style={{ fontSize: '22px', fontWeight: 700, marginBottom: '18px' }}>
            Hiring a verified service provider
          </h2>
          <ol style={{ paddingLeft: '18px', display: 'grid', gap: '14px', color: 'var(--ink-secondary)', fontSize: '14.5px' }}>
            <li>
              <strong style={{ color: 'var(--ink-primary)' }}>Anchor your street:</strong> Select
              your neighborhood or use GPS so the nearest craftsmen appear first.
            </li>
            <li>
              <strong style={{ color: 'var(--ink-primary)' }}>Compare credibility:</strong> Review
              0–100% credibility scores, four-pillar ratings, and voice introductions.
            </li>
            <li>
              <strong style={{ color: 'var(--ink-primary)' }}>Inspect 3-tier scope:</strong> Compare
              visit, standard repair, and major work estimates before calling.
            </li>
            <li>
              <strong style={{ color: 'var(--ink-primary)' }}>Settle directly on site:</strong> Pay
              cash or direct transfer after inspecting finished work — Rs. 0 platform fee.
            </li>
          </ol>
          <div style={{ marginTop: '26px' }}>
            <Link to="/explore" className="btn btn-dark">
              Explore service providers
            </Link>
          </div>
        </div>

        <div className="qrs-card" style={{ padding: '32px' }}>
          <div className="eyebrow" style={{ marginBottom: '8px' }}>For Service Providers · سروس پرووائیڈرز</div>
          <h2 style={{ fontSize: '22px', fontWeight: 700, marginBottom: '18px' }}>
            Earning steady neighborhood work
          </h2>
          <ol style={{ paddingLeft: '18px', display: 'grid', gap: '14px', color: 'var(--ink-secondary)', fontSize: '14.5px' }}>
            <li>
              <strong style={{ color: 'var(--ink-primary)' }}>60-second visual signup:</strong>{' '}
              Register with your mobile number only, pick your trade photo, and record a short voice
              intro.
            </li>
            <li>
              <strong style={{ color: 'var(--ink-primary)' }}>Toggle live availability:</strong>{' '}
              Flip your status to Available during working hours to surface higher nearby.
            </li>
            <li>
              <strong style={{ color: 'var(--ink-primary)' }}>Urdu & audio read-aloud:</strong> Use
              one-tap Urdu mode and the Listen speaker button on any guide or instruction.
            </li>
            <li>
              <strong style={{ color: 'var(--ink-primary)' }}>Keep 100% of earnings:</strong>{' '}
              Punctual arrival and clean workmanship elevate your rank and repeat bookings.
            </li>
          </ol>
          <div style={{ marginTop: '26px' }}>
            <Link to="/signup?role=laborer" className="btn btn-primary">
              Join as service provider
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export function AboutPage() {
  return (
    <div className="qrs-container" style={{ padding: '56px 28px' }}>
      <div style={{ maxWidth: '760px', marginBottom: '48px' }}>
        <div className="eyebrow" style={{ marginBottom: '10px' }}>Our Mission</div>
        <h1 style={{ fontSize: '36px', fontWeight: 700, lineHeight: 1.15, marginBottom: '16px' }}>
          Empowering skilled hands with dignified local opportunity.
        </h1>
        <p style={{ fontSize: '16px', color: 'var(--ink-secondary)', lineHeight: 1.72 }}>
          Thousands of master electricians, plumbers, carpenters, masons, welders, and technicians
          across Pakistan rely on word-of-mouth or street-corner waiting for daily income—while
          nearby families struggle to locate dependable craftsmen. QuickRepair connects them
          directly, without middlemen or commissions.
        </p>
      </div>

      <div className="grid-3">
        <div className="qrs-card" style={{ padding: '28px' }}>
          <MapPin size={22} color="var(--accent)" />
          <h3 style={{ fontSize: '17px', fontWeight: 700, margin: '14px 0 8px' }}>
            Proximity-first discovery
          </h3>
          <p style={{ fontSize: '14px', color: 'var(--ink-tertiary)', lineHeight: 1.6 }}>
            Shorter travel distances mean faster doorstep arrival for families and lower fuel cost
            for craftsmen.
          </p>
        </div>
        <div className="qrs-card" style={{ padding: '28px' }}>
          <Mic size={22} color="var(--accent)" />
          <h3 style={{ fontSize: '17px', fontWeight: 700, margin: '14px 0 8px' }}>
            Voice & low-literacy friendly
          </h3>
          <p style={{ fontSize: '14px', color: 'var(--ink-tertiary)', lineHeight: 1.6 }}>
            Mobile-number sign-in, visual trade cards, voice introductions, and audio read-aloud
            remove literacy barriers.
          </p>
        </div>
        <div className="qrs-card" style={{ padding: '28px' }}>
          <Award size={22} color="var(--accent)" />
          <h3 style={{ fontSize: '17px', fontWeight: 700, margin: '14px 0 8px' }}>
            Merit-driven credibility
          </h3>
          <p style={{ fontSize: '14px', color: 'var(--ink-tertiary)', lineHeight: 1.6 }}>
            Four-pillar ratings reward punctuality, fair rates, and clean workmanship so great
            craftsmen thrive.
          </p>
        </div>
      </div>
    </div>
  );
}

export function ContactPage() {
  const { notify } = useApp();
  const [form, setForm] = useState({
    name: '',
    phoneOrEmail: '',
    roleType: 'client',
    category: 'General Help',
    subject: '',
    message: ''
  });
  const [submitting, setSubmitting] = useState(false);
  const [ticketId, setTicketId] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      const res = await apiRequest('/api/contact', {
        method: 'POST',
        body: form
      });
      setTicketId(res.ticketId);
      notify(res.message);
      setForm({
        name: '',
        phoneOrEmail: '',
        roleType: 'client',
        category: 'General Help',
        subject: '',
        message: ''
      });
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="qrs-container" style={{ padding: '56px 20px', maxWidth: '680px' }}>
      <div className="qrs-card" style={{ padding: '36px 32px' }}>
        <div className="eyebrow" style={{ marginBottom: '8px' }}>Support</div>
        <h1 style={{ fontSize: '28px', fontWeight: 700, marginBottom: '8px' }}>
          Contact our team
        </h1>
        <p style={{ color: 'var(--ink-tertiary)', fontSize: '14.5px', marginBottom: '26px' }}>
          Need assistance with craftsman onboarding, neighborhood coverage, or reporting an issue?
        </p>

        {ticketId && (
          <div className="direct-settlement-box" style={{ marginBottom: '20px' }}>
            <CheckCircle2 size={17} color="var(--accent)" />
            <div>
              <strong>Ticket logged.</strong> Reference: <code>{ticketId}</code>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '16px' }}>
          <div className="grid-2">
            <div>
              <label className="form-label">Full name</label>
              <input
                className="form-input"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Your name"
              />
            </div>
            <div>
              <label className="form-label">Mobile or email</label>
              <input
                className="form-input"
                required
                value={form.phoneOrEmail}
                onChange={(e) => setForm({ ...form, phoneOrEmail: e.target.value })}
                placeholder="03001234567"
              />
            </div>
          </div>

          <div className="grid-2">
            <div>
              <label className="form-label">Role</label>
              <select
                className="form-select"
                value={form.roleType}
                onChange={(e) => setForm({ ...form, roleType: e.target.value })}
              >
                <option value="client">Homeowner</option>
                <option value="laborer">Service Provider</option>
                <option value="general">Visitor</option>
              </select>
            </div>
            <div>
              <label className="form-label">Topic</label>
              <select
                className="form-select"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              >
                <option value="General Help">General Help</option>
                <option value="Provider Verification">Provider Verification</option>
                <option value="Trust & Safety Report">Trust & Safety Report</option>
                <option value="City Expansion">City Expansion</option>
              </select>
            </div>
          </div>

          <div>
            <label className="form-label">Subject</label>
            <input
              className="form-input"
              required
              value={form.subject}
              onChange={(e) => setForm({ ...form, subject: e.target.value })}
              placeholder="Summary"
            />
          </div>

          <div>
            <label className="form-label">Message</label>
            <textarea
              className="form-textarea"
              required
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              placeholder="How can we help?"
            />
          </div>

          <button type="submit" disabled={submitting} className="btn btn-dark btn-lg">
            <span>{submitting ? 'Sending...' : 'Send message'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}

const FAQS = [
  {
    q: 'Does QuickRepair charge any online payment or commission?',
    a: 'No. Connecting and scheduling on QuickRepair is completely free. There is no online checkout or platform fee — you settle directly with the service provider on-site after work.'
  },
  {
    q: 'Can a service provider register without an email address or typing long English text?',
    a: 'Yes. Service providers register with only their Pakistani mobile number (03XX-XXXXXXX, kept private for login only), tap visual trade cards, record a 30-second voice introduction, and can tap Listen on any guide.'
  },
  {
    q: 'How are service providers ranked in search results?',
    a: 'Results combine proximity distance from your GPS or neighborhood pin (45%), verified client credibility score (40%), live availability (+10%), and response speed (5%).'
  },
  {
    q: 'What does the starting visit estimate represent?',
    a: 'It is the service provider’s transparent doorstep inspection estimate for diagnosing the fault on-site and quoting final labor before starting major repairs.'
  }
];

export function HelpPage() {
  const [filter, setFilter] = useState('');
  const filtered = FAQS.filter(
    (f) =>
      f.q.toLowerCase().includes(filter.toLowerCase()) ||
      f.a.toLowerCase().includes(filter.toLowerCase())
  );

  return (
    <div className="qrs-container" style={{ padding: '56px 20px', maxWidth: '780px' }}>
      <div style={{ marginBottom: '32px' }}>
        <div className="eyebrow" style={{ marginBottom: '8px' }}>Help Center</div>
        <h1 style={{ fontSize: '30px', fontWeight: 700, marginBottom: '8px' }}>
          Guided answers & audio read-aloud
        </h1>
        <p style={{ color: 'var(--ink-tertiary)', marginBottom: '20px', fontSize: '14.5px' }}>
          Select <strong>Listen</strong> beside any question to hear it read aloud.
        </p>

        <div style={{ position: 'relative' }}>
          <input
            type="text"
            className="form-input"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filter topics (commission, voice, ranking, visit fee)..."
          />
          <Search
            size={16}
            color="var(--ink-tertiary)"
            style={{ position: 'absolute', right: '14px', top: '15px' }}
          />
        </div>
      </div>

      <div>
        {filtered.map((item, idx) => (
          <div
            key={idx}
            style={{
              padding: '22px 0',
              borderTop: '1px solid var(--border-hairline)'
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                gap: '16px',
                marginBottom: '8px'
              }}
            >
              <h3 style={{ fontSize: '16.5px', fontWeight: 600 }}>{item.q}</h3>
              <ListenButton text={`${item.q} ${item.a}`} />
            </div>
            <p style={{ fontSize: '14.5px', color: 'var(--ink-secondary)', lineHeight: 1.65 }}>
              {item.a}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function TrustSafetyPage() {
  return (
    <div className="qrs-container" style={{ padding: '56px 20px', maxWidth: '760px' }}>
      <div className="qrs-card" style={{ padding: '36px' }}>
        <ShieldCheck size={26} color="var(--accent)" />
        <h1 style={{ fontSize: '28px', fontWeight: 700, margin: '12px 0 16px' }}>
          Trust, verification & home-visit standards
        </h1>
        <div style={{ display: 'grid', gap: '16px', fontSize: '14.5px', color: 'var(--ink-secondary)', lineHeight: 1.65 }}>
          <p>
            <strong style={{ color: 'var(--ink-primary)' }}>1. Identity & trade verification:</strong>{' '}
            Verified checkmarks indicate reviewed CNIC and workshop/trade credentials.
          </p>
          <p>
            <strong style={{ color: 'var(--ink-primary)' }}>2. Clear on-site agreement:</strong>{' '}
            Confirm final labor and material costs right after doorstep fault diagnosis before work
            begins.
          </p>
          <p>
            <strong style={{ color: 'var(--ink-primary)' }}>3. Community accountability:</strong>{' '}
            Honest four-pillar reviews directly determine search visibility and tier standing.
          </p>
        </div>
      </div>
    </div>
  );
}

export function TermsPage() {
  return (
    <div className="qrs-container" style={{ padding: '56px 20px', maxWidth: '760px' }}>
      <div className="qrs-card" style={{ padding: '36px' }}>
        <h1 style={{ fontSize: '26px', fontWeight: 700, marginBottom: '12px' }}>
          Terms of Service
        </h1>
        <p style={{ fontSize: '14.5px', color: 'var(--ink-secondary)', lineHeight: 1.7 }}>
          QuickRepair operates strictly as a free discovery, communication, scheduling, and
          credibility-review directory connecting households with independent skilled tradespeople.
          All repair work and direct settlements take place directly between the client and the
          craftsman.
        </p>
      </div>
    </div>
  );
}

export function PrivacyPage() {
  return (
    <div className="qrs-container" style={{ padding: '56px 20px', maxWidth: '760px' }}>
      <div className="qrs-card" style={{ padding: '36px' }}>
        <h1 style={{ fontSize: '26px', fontWeight: 700, marginBottom: '12px' }}>
          Privacy Policy
        </h1>
        <p style={{ fontSize: '14.5px', color: 'var(--ink-secondary)', lineHeight: 1.7 }}>
          We store only the profile details, approximate neighborhood coordinates, and optional
          voice introductions required to match nearby craftsmen with local households. Passwords
          are bcrypt-hashed and never exposed.
        </p>
      </div>
    </div>
  );
}

export function NotAuthorizedPage() {
  return (
    <div className="qrs-container" style={{ padding: '72px 20px', textAlign: 'center' }}>
      <div className="qrs-card" style={{ padding: '44px', maxWidth: '440px', margin: '0 auto' }}>
        <AlertTriangle size={28} color="var(--danger)" style={{ margin: '0 auto 12px' }} />
        <h1 style={{ fontSize: '20px', fontWeight: 700, marginBottom: '8px' }}>
          Access restricted
        </h1>
        <p style={{ color: 'var(--ink-tertiary)', fontSize: '14px', marginBottom: '20px' }}>
          Your current role does not have access to this view.
        </p>
        <Link to="/" className="btn btn-dark">
          Return home
        </Link>
      </div>
    </div>
  );
}

export function NotFoundPage() {
  return (
    <div className="qrs-container" style={{ padding: '72px 20px', textAlign: 'center' }}>
      <div className="qrs-card" style={{ padding: '44px', maxWidth: '440px', margin: '0 auto' }}>
        <div className="eyebrow" style={{ justifyContent: 'center', marginBottom: '8px' }}>404</div>
        <h1 style={{ fontSize: '22px', fontWeight: 700, marginBottom: '8px' }}>
          Page not found
        </h1>
        <p style={{ color: 'var(--ink-tertiary)', fontSize: '14px', marginBottom: '20px' }}>
          Return to the directory of verified local service providers.
        </p>
        <Link to="/explore" className="btn btn-dark">
          Explore service providers
        </Link>
      </div>
    </div>
  );
}
