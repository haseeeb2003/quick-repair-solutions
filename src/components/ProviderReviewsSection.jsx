import React, { useEffect, useState, useCallback } from 'react';
import { Star, CheckCircle2, MessageSquare, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiRequest, resolveMediaUrl } from '../api/client';
import ListenButton from './ListenButton';
import AudioWavePlayer from './AudioWavePlayer';

const REPLY_QUICK_CHIPS = [
  'Thank you very much for trusting my work! Always available on QuickRepair.',
  'JazakAllah for the kind review. Glad everything is working smoothly!',
  'آپ کے اعتماد اور حوصلہ افزائی کا بہت شکریہ۔'
];

function formatReviewDate(iso) {
  if (!iso) return 'Verified Visit';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Verified Visit';
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
}

export default function ProviderReviewsSection({
  providerId,
  providerName = 'Service Provider'
}) {
  const { user, notify } = useApp();
  const [summary, setSummary] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  const [replyOpenId, setReplyOpenId] = useState('');
  const [replyText, setReplyText] = useState('');
  const [submittingReply, setSubmittingReply] = useState(false);
  const [lightboxUrl, setLightboxUrl] = useState('');

  const isOwner = Boolean(user && providerId && String(user._id) === String(providerId));

  const loadReviews = useCallback(async () => {
    if (!providerId) return;
    try {
      setLoading(true);
      const res = await apiRequest(`/api/reviews/provider/${providerId}`);
      setSummary(res.summary || null);
      setReviews(res.reviews || []);
    } catch (_err) {
      setReviews([]);
    } finally {
      setLoading(false);
    }
  }, [providerId]);

  useEffect(() => {
    loadReviews();
  }, [loadReviews]);

  const handleSubmitReply = async (e, reviewId) => {
    e.preventDefault();
    if (!replyText.trim()) return;
    try {
      setSubmittingReply(true);
      const res = await apiRequest(`/api/reviews/${reviewId}/reply`, {
        method: 'POST',
        body: { text: replyText.trim() }
      });
      setReviews((prev) =>
        prev.map((r) => (String(r._id) === String(reviewId) ? res.review : r))
      );
      setReplyOpenId('');
      setReplyText('');
      notify('Public response posted to review.');
    } catch (err) {
      notify(err.message || 'Could not post reply', 'error');
    } finally {
      setSubmittingReply(false);
    }
  };

  if (loading) {
    return (
      <section className="profile-section">
        <div className="skeleton" style={{ height: '180px' }} />
      </section>
    );
  }

  const total = summary?.totalVerifiedReviews || reviews.length;
  const avg = summary?.averageRating || 0;
  const hist = summary?.histogram || { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };

  return (
    <section className="profile-section">
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '12px',
          marginBottom: '18px'
        }}
      >
        <h2 style={{ fontSize: '19px', fontWeight: 700 }}>
          Verified client reviews ({total})
        </h2>
        <span style={{ fontSize: '12.5px', color: 'var(--ink-tertiary)' }}>
          100% from completed QuickRepair bookings
        </span>
      </div>

      {total > 0 ? (
        <>
          {/* 5-Star Histogram & Aggregate Score Box */}
          <div className="reviews-summary-grid">
            <div>
              <div
                style={{
                  fontFamily: 'Plus Jakarta Sans, sans-serif',
                  fontSize: '38px',
                  fontWeight: 800,
                  lineHeight: 1.05,
                  color: 'var(--ink-primary)'
                }}
              >
                {avg.toFixed(1)}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '3px', margin: '6px 0 4px' }}>
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star
                    key={s}
                    size={14}
                    fill={s <= Math.round(avg) ? 'var(--ink-primary)' : 'none'}
                    color="var(--ink-primary)"
                  />
                ))}
              </div>
              <div style={{ fontSize: '12.5px', color: 'var(--ink-tertiary)' }}>
                {total} verified {total === 1 ? 'visit' : 'visits'}
              </div>
            </div>

            <div style={{ display: 'grid', gap: '6px' }}>
              {[5, 4, 3, 2, 1].map((star) => {
                const cnt = hist[star] || 0;
                const pct = total > 0 ? Math.round((cnt / total) * 100) : 0;
                return (
                  <div key={star} className="hist-row">
                    <span style={{ fontWeight: 600 }}>{star} ★</span>
                    <div className="hist-track">
                      <div className="hist-fill" style={{ width: `${pct}%` }} />
                    </div>
                    <span style={{ textAlign: 'right', color: 'var(--ink-tertiary)' }}>
                      {cnt}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Top Endorsement Tags */}
          {summary?.topTags?.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '22px' }}>
              {summary.topTags.map((item) => (
                <span
                  key={item.tag}
                  className="tag-quiet"
                  style={{ padding: '6px 12px', fontSize: '12.5px' }}
                >
                  <CheckCircle2 size={12} color="var(--accent)" />
                  <span>{item.tag}</span>
                  <strong style={{ color: 'var(--ink-primary)' }}>· {item.count}</strong>
                </span>
              ))}
            </div>
          )}

          {/* Individual Verified Reviews List */}
          <div>
            {reviews.map((rev, idx) => {
              const reviewerName = rev.reviewer?.fullName || 'Verified Homeowner';
              const sr = rev.subRatings || {};
              const speechText = `Verified review by ${reviewerName} in ${
                rev.area || ''
              }. Rating ${rev.overallRating} out of 5 stars. ${rev.comment || ''} ${
                rev.providerReply?.text
                  ? `Provider response: ${rev.providerReply.text}`
                  : ''
              }`;

              return (
                <article
                  key={rev._id}
                  style={{
                    padding: '22px 0',
                    borderTop: idx === 0 ? '1px solid var(--border-hairline)' : 'none',
                    borderBottom: '1px solid var(--border-hairline)'
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      gap: '12px'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '11px' }}>
                      <img
                        src={resolveMediaUrl(rev.reviewer?.avatarUrl)}
                        alt={reviewerName}
                        width="38"
                        height="38"
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = '/brand/default-avatar.svg';
                        }}
                        style={{
                          width: '38px',
                          height: '38px',
                          borderRadius: '50%',
                          objectFit: 'cover',
                          background: 'var(--bg-muted)'
                        }}
                      />
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '7px', flexWrap: 'wrap' }}>
                          <strong style={{ fontSize: '14.5px', color: 'var(--ink-primary)' }}>
                            {reviewerName}
                          </strong>
                          {rev.bookingCode && (
                            <span className="tag-quiet" style={{ fontSize: '11px', padding: '2px 8px' }}>
                              Verified #{rev.bookingCode}
                            </span>
                          )}
                        </div>
                        <div style={{ fontSize: '12.5px', color: 'var(--ink-tertiary)' }}>
                          {rev.area ? `${rev.area}, ` : ''}
                          {rev.city} · {formatReviewDate(rev.createdAt)}
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          fontWeight: 700,
                          fontSize: '14px',
                          color: 'var(--ink-primary)'
                        }}
                      >
                        <Star size={14} fill="var(--ink-primary)" color="var(--ink-primary)" />
                        {(rev.overallRating || 5).toFixed(1)}
                      </span>
                      <ListenButton text={speechText} />
                    </div>
                  </div>

                  {/* 4-Pillar Mini Scores */}
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      gap: '6px 14px',
                      marginTop: '10px',
                      fontSize: '12px',
                      color: 'var(--ink-tertiary)'
                    }}
                  >
                    <span>Skill: <strong style={{ color: 'var(--ink-secondary)' }}>{sr.skillQuality || 5}.0</strong></span>
                    <span>·</span>
                    <span>Punctuality: <strong style={{ color: 'var(--ink-secondary)' }}>{sr.punctuality || 5}.0</strong></span>
                    <span>·</span>
                    <span>Neatness: <strong style={{ color: 'var(--ink-secondary)' }}>{sr.behavior || 5}.0</strong></span>
                    <span>·</span>
                    <span>Fair Rate: <strong style={{ color: 'var(--ink-secondary)' }}>{sr.fairPricing || 5}.0</strong></span>
                  </div>

                  {rev.comment && (
                    <p
                      style={{
                        fontSize: '14.5px',
                        color: 'var(--ink-primary)',
                        lineHeight: 1.65,
                        marginTop: '10px'
                      }}
                    >
                      {rev.comment}
                    </p>
                  )}

                  {rev.voiceReviewUrl && (
                    <div style={{ marginTop: '12px', maxWidth: '360px' }}>
                      <AudioWavePlayer
                        src={rev.voiceReviewUrl}
                        compact
                        label="Recorded voice review by homeowner"
                      />
                    </div>
                  )}

                  {rev.endorsementTags?.length > 0 && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '10px' }}>
                      {rev.endorsementTags.map((tag) => (
                        <span key={tag} className="tag-quiet" style={{ fontSize: '11.5px' }}>
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}

                  {rev.workPhotos?.length > 0 && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', marginTop: '12px' }}>
                      {rev.workPhotos.map((photo, pIdx) => (
                        <img
                          key={pIdx}
                          src={resolveMediaUrl(photo)}
                          alt="Completed job verification"
                          width="112"
                          height="76"
                          loading="lazy"
                          onClick={() => setLightboxUrl(resolveMediaUrl(photo))}
                          style={{
                            width: '112px',
                            height: '76px',
                            borderRadius: 'var(--radius-sm)',
                            objectFit: 'cover',
                            border: '1px solid var(--border-hairline)',
                            cursor: 'zoom-in'
                          }}
                        />
                      ))}
                    </div>
                  )}

                  {/* Service Provider Public Reply */}
                  {rev.providerReply?.text ? (
                    <div
                      style={{
                        marginTop: '14px',
                        padding: '12px 15px',
                        borderRadius: 'var(--radius-sm)',
                        background: 'var(--bg-stone)',
                        borderLeft: '2.5px solid var(--ink-primary)',
                        fontSize: '13.5px'
                      }}
                    >
                      <div style={{ fontWeight: 700, fontSize: '12.5px', color: 'var(--ink-primary)', marginBottom: '3px' }}>
                        Response from {providerName}
                      </div>
                      <p style={{ color: 'var(--ink-secondary)', lineHeight: 1.55 }}>
                        {rev.providerReply.text}
                      </p>
                    </div>
                  ) : isOwner ? (
                    <div style={{ marginTop: '12px' }}>
                      {replyOpenId === String(rev._id) ? (
                        <form
                          onSubmit={(e) => handleSubmitReply(e, rev._id)}
                          style={{
                            padding: '14px',
                            borderRadius: 'var(--radius-md)',
                            background: 'var(--bg-stone)',
                            border: '1px solid var(--border-hairline)',
                            display: 'grid',
                            gap: '10px'
                          }}
                        >
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                            {REPLY_QUICK_CHIPS.map((chip, cIdx) => (
                              <button
                                key={cIdx}
                                type="button"
                                onClick={() => setReplyText(chip)}
                                className="quick-chip-btn"
                              >
                                {chip.slice(0, 38)}...
                              </button>
                            ))}
                          </div>
                          <textarea
                            className="form-textarea"
                            style={{ minHeight: '72px' }}
                            required
                            value={replyText}
                            onChange={(e) => setReplyText(e.target.value)}
                            placeholder="Write a polite public response to this homeowner..."
                          />
                          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                            <button
                              type="button"
                              onClick={() => {
                                setReplyOpenId('');
                                setReplyText('');
                              }}
                              className="btn btn-secondary btn-sm"
                            >
                              Cancel
                            </button>
                            <button
                              type="submit"
                              disabled={submittingReply}
                              className="btn btn-primary btn-sm"
                            >
                              {submittingReply ? 'Posting...' : 'Post Reply'}
                            </button>
                          </div>
                        </form>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setReplyOpenId(String(rev._id));
                            setReplyText('');
                          }}
                          className="btn-text"
                          style={{ fontSize: '12.5px', fontWeight: 600, padding: '4px 8px' }}
                        >
                          <MessageSquare size={13} style={{ display: 'inline', marginRight: '5px' }} />
                          Reply to client review
                        </button>
                      )}
                    </div>
                  ) : null}
                </article>
              );
            })}
          </div>
        </>
      ) : (
        <div
          style={{
            padding: '28px 20px',
            borderRadius: 'var(--radius-md)',
            background: 'var(--bg-stone)',
            border: '1px solid var(--border-hairline)',
            fontSize: '14px',
            color: 'var(--ink-tertiary)'
          }}
        >
          No verified booking reviews yet for this profile. Reviews unlock automatically as homeowners complete visits on QuickRepair.
        </div>
      )}

      {lightboxUrl && (
        <div className="modal-backdrop" onClick={() => setLightboxUrl('')}>
          <div
            style={{ position: 'relative', maxWidth: '90vw', maxHeight: '88vh' }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLightboxUrl('')}
              className="btn btn-dark btn-sm"
              style={{ position: 'absolute', top: '12px', right: '12px' }}
            >
              <X size={16} />
              <span>Close</span>
            </button>
            <img
              src={lightboxUrl}
              alt="Verified work preview"
              style={{
                maxWidth: '90vw',
                maxHeight: '86vh',
                borderRadius: 'var(--radius-md)',
                objectFit: 'contain'
              }}
            />
          </div>
        </div>
      )}
    </section>
  );
}
