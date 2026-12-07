import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  MapPin,
  Mic,
  Award,
  CheckCircle2,
  HelpCircle,
  Send,
  Search,
  AlertTriangle
} from 'lucide-react';
import { apiRequest } from '../api/client';
import { useApp } from '../context/AppContext';
import ListenButton from '../components/ListenButton';

export function HowItWorksPage() {
  return (
    <div className="qrs-container" style={{ padding: '40px 20px' }}>
      <div className="qrs-card" style={{ padding: '32px', marginBottom: '24px' }}>
        <span className="badge badge-green" style={{ marginBottom: '10px' }}>
          100% Free Connection Platform • Zero Commission
        </span>
        <h1 style={{ fontSize: '30px', fontWeight: 800, color: 'var(--qrs-ink)', marginBottom: '10px' }}>
          How Quick Repair Solutions Works
        </h1>
        <p style={{ color: 'var(--qrs-muted)', maxWidth: '760px', fontSize: '15.5px' }}>
          We eliminated confusing online payment walls and built a fast, transparent bridge between
          households needing urgent repairs and skilled local craftsmen closest to their street.
        </p>
      </div>

      <div className="grid-2">
        <div className="qrs-card" style={{ padding: '26px' }}>
          <h2 style={{ fontSize: '20px', fontWeight: 800, color: 'var(--qrs-ink)', marginBottom: '14px' }}>
            For Homeowners & Clients
          </h2>
          <ol style={{ paddingLeft: '18px', display: 'grid', gap: '12px', color: 'var(--qrs-text)' }}>
            <li>
              <strong>Set Your GPS or Neighborhood:</strong> Our geospatial ranking immediately
              places Ustads closest to your doorstep at the top.
            </li>
            <li>
              <strong>Verify Skill & Credibility:</strong> Inspect 0–100% Credibility Scores,
              verified neighborhood reviews, 3-tier scope estimates, and listen to the Ustad’s Voice
              Bio.
            </li>
            <li>
              <strong>Schedule & Communicate Easily:</strong> Share fault photos, voice notes, and
              your exact location pin so the Ustad arrives on time.
            </li>
            <li>
              <strong>Pay Ustad Directly After Work:</strong> Settle cash or direct transfer with
              the craftsman once the job is completed — Rs. 0 platform fee.
            </li>
          </ol>
          <div style={{ marginTop: '20px' }}>
            <Link to="/explore" className="btn btn-primary">
              Find Nearby Ustads
            </Link>
          </div>
        </div>

        <div className="qrs-card" style={{ padding: '26px' }}>
          <h2 style={{ fontSize: '20px', fontWeight: 800, color: 'var(--qrs-ink)', marginBottom: '14px' }}>
            For Skilled Ustads (کاریگر بھائیوں کے لیے)
          </h2>
          <ol style={{ paddingLeft: '18px', display: 'grid', gap: '12px', color: 'var(--qrs-text)' }}>
            <li>
              <strong>60-Second Icon & Voice Signup:</strong> Register with your mobile number (no
              email required!), tap your trade card, and record a short 30-second voice intro.
            </li>
            <li>
              <strong>Toggle "Available Now":</strong> Whenever you are free for work, flip your
              green availability switch to rank higher in your area.
            </li>
            <li>
              <strong>Audio Assistance Everywhere:</strong> Switch to Urdu anytime and tap the
              speaker button (`🔊 Listen`) to hear instructions read aloud.
            </li>
            <li>
              <strong>Earn Top Rated Badges:</strong> Arrive on your promised ETA and deliver clean
              workmanship to boost your Credibility Score and attract repeat clients!
            </li>
          </ol>
          <div style={{ marginTop: '20px' }}>
            <Link to="/signup?role=laborer" className="btn btn-outline">
              Register as Skilled Ustad
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export function AboutPage() {
  return (
    <div className="qrs-container" style={{ padding: '40px 20px' }}>
      <div className="qrs-card" style={{ padding: '36px', marginBottom: '24px' }}>
        <span className="badge badge-green" style={{ marginBottom: '10px' }}>
          Our Mission
        </span>
        <h1 style={{ fontSize: '32px', fontWeight: 800, color: 'var(--qrs-ink)', marginBottom: '12px' }}>
          Empowering Skilled Hands to Build Better Lives
        </h1>
        <p style={{ fontSize: '15.5px', color: 'var(--qrs-text)', maxWidth: '820px', lineHeight: 1.7 }}>
          Across Pakistan, thousands of talented electricians, plumbers, carpenters, masons, welders,
          and AC technicians sit at street corners waiting for daily work, while families struggle to
          find reliable, verified craftsmen near their homes. Quick Repair Solutions bridges that
          gap with dignity, zero commission fees, and low-literacy-friendly voice & icon technology.
        </p>
      </div>

      <div className="grid-3">
        <div className="qrs-card" style={{ padding: '24px' }}>
          <MapPin size={26} color="var(--qrs-green)" />
          <h3 style={{ fontSize: '17px', fontWeight: 700, margin: '10px 0 6px' }}>
            Hyper-Local Proximity First
          </h3>
          <p style={{ fontSize: '13.8px', color: 'var(--qrs-muted)' }}>
            Faster arrival times and lower travel costs by matching homeowners with top-rated Ustads
            right inside their own neighborhood.
          </p>
        </div>
        <div className="qrs-card" style={{ padding: '24px' }}>
          <Mic size={26} color="var(--qrs-green)" />
          <h3 style={{ fontSize: '17px', fontWeight: 700, margin: '10px 0 6px' }}>
            Accessible to Every Craftsman
          </h3>
          <p style={{ fontSize: '13.8px', color: 'var(--qrs-muted)' }}>
            Built with Urdu/English support, audio read-aloud buttons, mobile-number login, and
            voice bios so literacy is never a barrier to earning fairly.
          </p>
        </div>
        <div className="qrs-card" style={{ padding: '24px' }}>
          <Award size={26} color="var(--qrs-green)" />
          <h3 style={{ fontSize: '17px', fontWeight: 700, margin: '10px 0 6px' }}>
            Merit & Credibility Driven
          </h3>
          <p style={{ fontSize: '13.8px', color: 'var(--qrs-muted)' }}>
            Transparent 4-pillar ratings reward honest pricing, punctuality, and neat craftsmanship,
            creating healthy competition that uplifts service quality.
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
    <div className="qrs-container" style={{ padding: '40px 20px', maxWidth: '760px' }}>
      <div className="qrs-card" style={{ padding: '32px' }}>
        <h1 style={{ fontSize: '28px', fontWeight: 800, color: 'var(--qrs-ink)', marginBottom: '6px' }}>
          Contact QRS Support Desk
        </h1>
        <p style={{ color: 'var(--qrs-muted)', fontSize: '14.5px', marginBottom: '22px' }}>
          Need help registering as an Ustad, reporting an issue, or suggesting a neighborhood? Send
          us a message below.
        </p>

        {ticketId && (
          <div className="direct-settlement-box" style={{ marginBottom: '18px' }}>
            <CheckCircle2 size={18} color="var(--qrs-green)" />
            <div>
              <strong>Support Ticket Logged!</strong> Reference ID: <code>{ticketId}</code>. Our
              team will respond shortly.
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '14px' }}>
          <div className="grid-2">
            <div>
              <label className="form-label">Your Full Name *</label>
              <input
                className="form-input"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Ali Raza or Ustad Ahmed"
              />
            </div>
            <div>
              <label className="form-label">Mobile Number or Email *</label>
              <input
                className="form-input"
                required
                value={form.phoneOrEmail}
                onChange={(e) => setForm({ ...form, phoneOrEmail: e.target.value })}
                placeholder="0300-1234567 or email"
              />
            </div>
          </div>

          <div className="grid-2">
            <div>
              <label className="form-label">I am contacting as</label>
              <select
                className="form-select"
                value={form.roleType}
                onChange={(e) => setForm({ ...form, roleType: e.target.value })}
              >
                <option value="client">Homeowner / Client</option>
                <option value="laborer">Skilled Ustad / Laborer</option>
                <option value="general">General Visitor</option>
              </select>
            </div>
            <div>
              <label className="form-label">Topic</label>
              <select
                className="form-select"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              >
                <option value="General Help">General Help & Navigation</option>
                <option value="Ustad Onboarding">Ustad Registration / Verification</option>
                <option value="Trust & Safety Report">Report No-Show or Misconduct</option>
                <option value="City Expansion">Request New City / Neighborhood</option>
              </select>
            </div>
          </div>

          <div>
            <label className="form-label">Subject *</label>
            <input
              className="form-input"
              required
              value={form.subject}
              onChange={(e) => setForm({ ...form, subject: e.target.value })}
              placeholder="Brief summary of your question"
            />
          </div>

          <div>
            <label className="form-label">Message *</label>
            <textarea
              className="form-textarea"
              required
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              placeholder="Describe how we can help..."
            />
          </div>

          <button type="submit" disabled={submitting} className="btn btn-primary">
            <Send size={16} />
            <span>{submitting ? 'Sending...' : 'Submit Inquiry'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}

const FAQS = [
  {
    q: 'Does Quick Repair Solutions charge any online payment or commission?',
    a: 'No! Booking and connecting on QRS is 100% free. You do not enter any credit card or wallet payment on our website. Payment is settled directly between the homeowner and the Ustad after inspection or completion of work.'
  },
  {
    q: 'How can a skilled Ustad register if he does not have an email or cannot type long English paragraphs?',
    a: 'Ustads can register using ONLY their Pakistani mobile number (03XX-XXXXXXX). Our 3-step visual onboarding uses trade pictures, tappable skill buttons, a 30-second microphone Voice Bio recorder, Urdu translation, and a Listen speaker button on every step.'
  },
  {
    q: 'How does QRS decide which Ustad shows up first in search?',
    a: 'Our Smart Local Match ranks craftsmen using your GPS or neighborhood pin (45% proximity distance), verified Credibility Score from previous clients (40%), live Available Now status (+10%), and response speed (5%).'
  },
  {
    q: 'What does the Visit / Inspection Fee on a profile mean?',
    a: 'It is an informational estimate set by the Ustad for coming to your doorstep, checking the fault, and giving a final labor quote. If you proceed with the full repair, most Ustads adjust the visit fee into the final repair labor.'
  },
  {
    q: 'How do Credibility Scores and Badges work without online payments?',
    a: 'Every completed booking unlocks a verified 4-pillar review (Workmanship, Punctuality, Behavior, Fair Rate). Ustads who arrive on time and deliver quality work earn Trusted Ustad and Top Rated Pro badges, while no-shows reduce credibility and search visibility.'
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
    <div className="qrs-container" style={{ padding: '40px 20px', maxWidth: '880px' }}>
      <div className="qrs-card" style={{ padding: '30px', marginBottom: '20px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
          <HelpCircle size={22} color="var(--qrs-green)" />
          <h1 style={{ fontSize: '26px', fontWeight: 800, color: 'var(--qrs-ink)' }}>
            Guided Help Center & Audio FAQs
          </h1>
        </div>
        <p style={{ color: 'var(--qrs-muted)', marginBottom: '16px', fontSize: '14.5px' }}>
          Tap the green <strong>Listen</strong> button next to any question to hear it read aloud.
        </p>

        <div style={{ position: 'relative' }}>
          <input
            type="text"
            className="form-input"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Search help topics (e.g. free, voice, registration, location)..."
          />
          <Search
            size={17}
            color="var(--qrs-muted)"
            style={{ position: 'absolute', right: '14px', top: '14px' }}
          />
        </div>
      </div>

      <div style={{ display: 'grid', gap: '14px' }}>
        {filtered.map((item, idx) => (
          <div key={idx} className="qrs-card" style={{ padding: '22px' }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                gap: '12px',
                marginBottom: '8px'
              }}
            >
              <h3 style={{ fontSize: '16.5px', fontWeight: 700, color: 'var(--qrs-ink)' }}>
                {item.q}
              </h3>
              <ListenButton text={`${item.q} ${item.a}`} />
            </div>
            <p style={{ fontSize: '14px', color: 'var(--qrs-text)' }}>{item.a}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function TrustSafetyPage() {
  return (
    <div className="qrs-container" style={{ padding: '40px 20px', maxWidth: '880px' }}>
      <div className="qrs-card" style={{ padding: '32px' }}>
        <ShieldCheck size={32} color="var(--qrs-green)" />
        <h1 style={{ fontSize: '28px', fontWeight: 800, color: 'var(--qrs-ink)', margin: '10px 0' }}>
          Credibility, Trust & Home-Visit Safety Guidelines
        </h1>
        <div style={{ display: 'grid', gap: '14px', marginTop: '16px', fontSize: '14.5px' }}>
          <p>
            <strong>1. CNIC & Trade Verification Badges:</strong> Look for the green checkmark next
            to an Ustad’s name indicating verified identity and trade credentials.
          </p>
          <p>
            <strong>2. Agree on Scope Before Work Starts:</strong> Because settlement is direct
            between client and Ustad, always confirm the final labor & spare-parts cost right after
            on-site fault diagnosis before major work begins.
          </p>
          <p>
            <strong>3. Honest Reviews Protect the Community:</strong> Leave accurate 4-pillar
            ratings after every appointment so skilled, punctual craftsmen rise to the top.
          </p>
        </div>
      </div>
    </div>
  );
}

export function TermsPage() {
  return (
    <div className="qrs-container" style={{ padding: '40px 20px', maxWidth: '880px' }}>
      <div className="qrs-card" style={{ padding: '32px' }}>
        <h1 style={{ fontSize: '26px', fontWeight: 800, color: 'var(--qrs-ink)', marginBottom: '12px' }}>
          Terms of Service
        </h1>
        <p style={{ fontSize: '14.5px', color: 'var(--qrs-text)', lineHeight: 1.7 }}>
          Quick Repair Solutions operates strictly as a free discovery, communication, appointment
          scheduling, and credibility-review directory connecting households with independent
          hard-labor craftsmen. All service execution, spare-part purchases, and direct cash or
          transfer settlements occur directly between the Client and the independent Ustad on-site.
        </p>
      </div>
    </div>
  );
}

export function PrivacyPage() {
  return (
    <div className="qrs-container" style={{ padding: '40px 20px', maxWidth: '880px' }}>
      <div className="qrs-card" style={{ padding: '32px' }}>
        <h1 style={{ fontSize: '26px', fontWeight: 800, color: 'var(--qrs-ink)', marginBottom: '12px' }}>
          Privacy Policy
        </h1>
        <p style={{ fontSize: '14.5px', color: 'var(--qrs-text)', lineHeight: 1.7 }}>
          We collect only the profile details, approximate neighborhood/GPS coordinates, and optional
          voice introductions needed to match nearby skilled Ustads with local clients. Passwords
          are encrypted using bcrypt hashing, and exact doorstep landmarks are only shared when you
          initiate a booking or share a location pin.
        </p>
      </div>
    </div>
  );
}

export function NotAuthorizedPage() {
  return (
    <div className="qrs-container" style={{ padding: '64px 20px', textAlign: 'center' }}>
      <div className="qrs-card" style={{ padding: '40px', maxWidth: '480px', margin: '0 auto' }}>
        <AlertTriangle size={36} color="var(--qrs-danger)" style={{ margin: '0 auto 12px' }} />
        <h1 style={{ fontSize: '22px', fontWeight: 800, marginBottom: '8px' }}>
          Access Restricted
        </h1>
        <p style={{ color: 'var(--qrs-muted)', marginBottom: '20px' }}>
          Your current account role does not have permission to view this page.
        </p>
        <Link to="/" className="btn btn-primary">
          Back to Home
        </Link>
      </div>
    </div>
  );
}

export function NotFoundPage() {
  return (
    <div className="qrs-container" style={{ padding: '64px 20px', textAlign: 'center' }}>
      <div className="qrs-card" style={{ padding: '40px', maxWidth: '480px', margin: '0 auto' }}>
        <h1 style={{ fontSize: '32px', fontWeight: 800, color: 'var(--qrs-green)', marginBottom: '8px' }}>
          404
        </h1>
        <h2 style={{ fontSize: '20px', fontWeight: 700, marginBottom: '8px' }}>
          Page Not Found
        </h2>
        <p style={{ color: 'var(--qrs-muted)', marginBottom: '20px' }}>
          Let’s take you back to nearby verified skilled Ustads.
        </p>
        <Link to="/explore" className="btn btn-primary">
          Explore Local Ustads
        </Link>
      </div>
    </div>
  );
}
