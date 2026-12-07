import React, { useState, useRef, useEffect } from 'react';
import { Mic, Square, Trash2, CheckCircle2, Loader2 } from 'lucide-react';
import { uploadMediaFile, resolveMediaUrl } from '../api/client';
import { useApp } from '../context/AppContext';

export default function VoiceRecorder({
  valueUrl = '',
  onUploaded,
  maxSeconds = 30,
  helperText = 'Tap the green microphone and speak for 15–30 seconds about your work experience (Urdu or English). No typing required!'
}) {
  const { notify } = useApp();
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [uploading, setUploading] = useState(false);
  const recorderRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        recorderRef.current.stop();
      }
    };
  }, []);

  const startRecording = async () => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      notify('Microphone recording is not available on this device.', 'error');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : MediaRecorder.isTypeSupported('audio/mp4')
          ? 'audio/mp4'
          : '';
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      chunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunksRef.current.push(ev.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((tr) => tr.stop());
        if (timerRef.current) clearInterval(timerRef.current);
        setRecording(false);

        if (chunksRef.current.length === 0) return;
        const ext = mimeType.includes('mp4') ? 'mp4' : 'webm';
        const blob = new Blob(chunksRef.current, { type: mimeType || 'audio/webm' });
        try {
          setUploading(true);
          const res = await uploadMediaFile('audio', blob, `voice-intro.${ext}`);
          onUploaded(res.url);
          notify('Voice recording saved!');
        } catch (err) {
          notify(err.message || 'Voice upload failed', 'error');
        } finally {
          setUploading(false);
        }
      };

      recorderRef.current = recorder;
      recorder.start();
      setSeconds(0);
      setRecording(true);
      timerRef.current = setInterval(() => {
        setSeconds((prev) => {
          if (prev + 1 >= maxSeconds) {
            recorder.stop();
            return maxSeconds;
          }
          return prev + 1;
        });
      }, 1000);
    } catch (_err) {
      notify('Microphone permission was denied. You can still type a short note instead.', 'error');
    }
  };

  const stopRecording = () => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
  };

  return (
    <div
      style={{
        padding: '16px',
        borderRadius: '12px',
        background: 'var(--qrs-green-tint)',
        border: '1.5px dashed var(--qrs-green-border)'
      }}
    >
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '12px' }}>
        {!recording ? (
          <button
            type="button"
            onClick={startRecording}
            disabled={uploading}
            className="btn btn-primary"
          >
            {uploading ? <Loader2 size={18} /> : <Mic size={18} />}
            <span>
              {uploading
                ? 'Saving Voice...'
                : valueUrl
                  ? 'Re-Record Voice Intro'
                  : 'Tap to Record Voice Intro (30s)'}
            </span>
          </button>
        ) : (
          <button type="button" onClick={stopRecording} className="btn btn-danger">
            <Square size={17} />
            <span>
              Stop Recording ({seconds}s / {maxSeconds}s)
            </span>
          </button>
        )}

        {valueUrl && !recording && (
          <button
            type="button"
            onClick={() => onUploaded('')}
            className="btn btn-ghost btn-sm"
            title="Remove voice intro"
          >
            <Trash2 size={15} />
            <span>Remove</span>
          </button>
        )}
      </div>

      <p style={{ fontSize: '13px', color: 'var(--qrs-muted)', marginTop: '10px' }}>{helperText}</p>

      {valueUrl && (
        <div
          style={{
            marginTop: '12px',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: '10px',
            background: '#fff',
            padding: '10px 12px',
            borderRadius: '10px',
            border: '1px solid var(--qrs-border-light)'
          }}
        >
          <span className="badge badge-green">
            <CheckCircle2 size={13} /> Voice Intro Ready
          </span>
          <audio
            controls
            src={resolveMediaUrl(valueUrl)}
            style={{ height: '34px', flex: '1 1 220px', maxWidth: '100%' }}
          />
        </div>
      )}
    </div>
  );
}
