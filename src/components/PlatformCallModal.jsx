import React from 'react';
import {
  PhoneCall,
  PhoneOff,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  ShieldCheck
} from 'lucide-react';
import { useRealtime } from '../context/RealtimeContext';
import { resolveMediaUrl } from '../api/client';

function formatCallTimer(sec = 0) {
  const mins = String(Math.floor(sec / 60)).padStart(2, '0');
  const rem = String(sec % 60).padStart(2, '0');
  return `${mins}:${rem}`;
}

export default function PlatformCallModal() {
  const {
    callState,
    acceptIncomingCall,
    rejectIncomingCall,
    endVoiceCall,
    toggleMute,
    toggleSpeaker
  } = useRealtime();

  if (!callState) return null;

  const { direction, status, peer, muted, speakerOn, micWarning, seconds } = callState;
  const isIncomingRinging = direction === 'incoming' && status === 'ringing';

  if (isIncomingRinging) {
    return (
      <div className="modal-backdrop" style={{ zIndex: 2300 }}>
        <div className="call-modal-dark" role="dialog" aria-label="Incoming platform voice call">
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '11.5px',
              fontWeight: 600,
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              color: '#a3a39b',
              marginBottom: '18px'
            }}
          >
            <ShieldCheck size={14} color="var(--accent)" />
            <span>Protected QuickRepair Call</span>
          </div>

          <img
            src={resolveMediaUrl(peer?.avatarUrl)}
            alt={peer?.fullName || 'Caller'}
            width="82"
            height="82"
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = '/brand/default-avatar.svg';
            }}
            style={{
              width: '82px',
              height: '82px',
              borderRadius: '50%',
              objectFit: 'cover',
              margin: '0 auto 14px',
              border: '2px solid rgba(255,255,255,0.22)'
            }}
          />

          <h2 style={{ color: '#ffffff', fontSize: '21px', fontWeight: 700, marginBottom: '4px' }}>
            {peer?.fullName || 'QuickRepair Member'}
          </h2>
          <p style={{ color: '#b5b5ad', fontSize: '13.5px', marginBottom: '6px' }}>
            {peer?.profession || (peer?.role === 'laborer' ? 'Service Provider' : 'Homeowner')}
          </p>
          <p style={{ color: '#8a8a82', fontSize: '12px', marginBottom: '26px' }}>
            Encrypted in-app audio · Personal numbers hidden
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <button
              type="button"
              onClick={rejectIncomingCall}
              className="btn"
              style={{
                background: 'rgba(220, 38, 38, 0.18)',
                border: '1px solid rgba(220, 38, 38, 0.45)',
                color: '#fca5a5',
                minHeight: '46px'
              }}
            >
              <PhoneOff size={16} />
              <span>Decline</span>
            </button>

            <button
              type="button"
              onClick={acceptIncomingCall}
              className="btn btn-primary"
              style={{ minHeight: '46px' }}
            >
              <PhoneCall size={16} />
              <span>Answer Call</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="call-floating-dock" role="dialog" aria-label="Active platform voice call">
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '14px' }}>
        <img
          src={resolveMediaUrl(peer?.avatarUrl)}
          alt={peer?.fullName || 'Counterpart'}
          width="46"
          height="46"
          onError={(e) => {
            e.currentTarget.onerror = null;
            e.currentTarget.src = '/brand/default-avatar.svg';
          }}
          style={{
            width: '46px',
            height: '46px',
            borderRadius: '50%',
            objectFit: 'cover',
            border: '1.5px solid rgba(255,255,255,0.2)',
            flexShrink: 0
          }}
        />

        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: 700, fontSize: '15px', color: '#ffffff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {peer?.fullName || 'QuickRepair Member'}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12.5px', color: '#b5b5ad', marginTop: '2px' }}>
            <span className="live-dot" />
            <span>
              {status === 'connected'
                ? `${formatCallTimer(seconds)} · Encrypted Platform Audio`
                : 'Ringing on QuickRepair...'}
            </span>
          </div>
        </div>
      </div>

      {micWarning && (
        <div
          style={{
            fontSize: '11.5px',
            color: '#d4d4cc',
            background: 'rgba(255,255,255,0.07)',
            borderRadius: 'var(--radius-sm)',
            padding: '7px 10px',
            marginBottom: '12px',
            lineHeight: 1.45
          }}
        >
          {micWarning}
        </div>
      )}

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingTop: '12px',
          borderTop: '1px solid rgba(255,255,255,0.1)'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <button
            type="button"
            onClick={toggleMute}
            className={`call-ctrl-btn ${muted ? 'active' : ''}`}
            title={muted ? 'Unmute microphone' : 'Mute microphone'}
            aria-label={muted ? 'Unmute microphone' : 'Mute microphone'}
          >
            {muted ? <MicOff size={17} /> : <Mic size={17} />}
          </button>

          <button
            type="button"
            onClick={toggleSpeaker}
            className={`call-ctrl-btn ${!speakerOn ? 'active' : ''}`}
            title={speakerOn ? 'Mute speaker' : 'Unmute speaker'}
            aria-label={speakerOn ? 'Mute speaker' : 'Unmute speaker'}
          >
            {speakerOn ? <Volume2 size={17} /> : <VolumeX size={17} />}
          </button>
        </div>

        <button
          type="button"
          onClick={endVoiceCall}
          className="btn"
          style={{
            background: '#dc2626',
            color: '#ffffff',
            borderRadius: '999px',
            minHeight: '42px',
            padding: '0 18px',
            fontWeight: 600,
            fontSize: '13.5px'
          }}
        >
          <PhoneOff size={15} />
          <span>End Call</span>
        </button>
      </div>
    </div>
  );
}
