import React, { useState, useRef, useEffect } from 'react';
import { Mic, Square, Trash2, Loader2 } from 'lucide-react';
import { uploadMediaFile } from '../api/client';
import { useApp } from '../context/AppContext';
import AudioWavePlayer from './AudioWavePlayer';

export default function VoiceRecorder({
  valueUrl = '',
  onUploaded,
  maxSeconds = 30,
  helperText = 'Speak for 15–30 seconds in Urdu or English about your trade experience. No typing needed.'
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
          notify('Voice recording saved.');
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
      notify('Microphone access declined — you may type a short summary instead.', 'error');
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
        padding: '18px',
        borderRadius: 'var(--radius-md)',
        background: 'var(--bg-stone)',
        border: '1px solid var(--border-hairline)'
      }}
    >
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px' }}>
        {!recording ? (
          <button
            type="button"
            onClick={startRecording}
            disabled={uploading}
            className="btn btn-dark btn-sm"
          >
            {uploading ? <Loader2 size={15} /> : <Mic size={15} />}
            <span>
              {uploading
                ? 'Saving recording...'
                : valueUrl
                  ? 'Re-record voice intro'
                  : 'Record 30s voice intro'}
            </span>
          </button>
        ) : (
          <button type="button" onClick={stopRecording} className="btn btn-danger btn-sm">
            <Square size={14} />
            <span>
              Stop ({seconds}s / {maxSeconds}s)
            </span>
          </button>
        )}

        {valueUrl && !recording && (
          <button
            type="button"
            onClick={() => onUploaded('')}
            className="btn btn-secondary btn-sm"
          >
            <Trash2 size={14} />
            <span>Remove</span>
          </button>
        )}
      </div>

      <p style={{ fontSize: '12.8px', color: 'var(--ink-tertiary)', marginTop: '8px' }}>
        {helperText}
      </p>

      {valueUrl && (
        <div style={{ marginTop: '12px' }}>
          <AudioWavePlayer src={valueUrl} label="Recorded voice introduction" />
        </div>
      )}
    </div>
  );
}
