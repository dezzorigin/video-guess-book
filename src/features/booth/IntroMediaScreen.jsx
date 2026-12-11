import React from 'react';
import { ArrowRight, PlayCircle } from 'lucide-react';

export function IntroMediaScreen({ event, introVideoUrl, onDone }) {
  return (
    <div className="bv-card bv-media-card">
      <div className="bv-media-head">
        <span className="bv-media-badge">
          <PlayCircle size={15} />
          <span>Sapaan dari {event?.title || 'Kedua Mempelai'}</span>
        </span>
        <button type="button" className="bv-btn-ghost" onClick={onDone}>
          <span>Lewati &amp; Rekam</span>
          <ArrowRight size={16} />
        </button>
      </div>

      <div className="bv-media-stage">
        <video
          src={introVideoUrl}
          autoPlay
          playsInline
          controls
          onEnded={onDone}
          className="bv-media-video"
        />
      </div>
    </div>
  );
}
