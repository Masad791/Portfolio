import React from 'react';
import { sound, useSound } from '../lib/sound';

export default function MusicButton() {
  const { music } = useSound();
  return (
    <button
      type="button"
      className={`music-btn${music ? ' is-on' : ''}`}
      aria-label="Music"
      aria-pressed={music}
      title={music ? 'Turn music off' : 'Turn music on'}
      onClick={() => sound.setMusic(!music)}
    >
      <i /><i /><i /><i />
    </button>
  );
}
