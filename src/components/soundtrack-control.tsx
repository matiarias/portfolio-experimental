"use client";

import { useEffect, useRef, useState } from "react";
import { FiPause, FiPlay } from "react-icons/fi";
import type { Dictionary } from "@/content/portfolio";
import type { Soundtrack } from "@/content/soundtrack";

export default function SoundtrackControl({ track, labels }: { track: Soundtrack; labels: Dictionary["soundtrack"] }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const audio = audioRef.current;
    return () => {
      if (audio && !audio.paused) audio.pause();
    };
  }, []);

  function toggle() {
    const audio = audioRef.current;
    if (!audio) return;
    if (!audio.paused) {
      audio.pause();
      setPlaying(false);
      return;
    }
    setFailed(false);
    setPlaying(true);
    // El src se asigna y play() se llama dentro del gesto, también en iOS.
    if (!audio.hasAttribute("src") || audio.error) audio.src = track.src;
    void audio.play().then(
      () => {
        if (audio.paused) setPlaying(false);
      },
      (error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
        if (!audio.paused) return;
        setPlaying(false);
        setFailed(true);
      },
    );
  }

  const Icon = playing ? FiPause : FiPlay;
  return (
    <div className="hud-soundtrack">
      <audio
        ref={audioRef}
        preload="none"
        loop
        onPause={() => setPlaying(false)}
        onError={() => {
          setPlaying(false);
          setFailed(true);
        }}
      />
      <button
        type="button"
        className="hud-soundtrack-toggle"
        aria-label={playing ? labels.pause : labels.play}
        data-playing={playing}
        onClick={toggle}
      >
        <Icon aria-hidden="true" />
      </button>
      <div role="status" className="hud-soundtrack-status">
        {failed && <span className="hud-soundtrack-error">{labels.error}</span>}
      </div>
      {playing && track.title && <span className="hud-soundtrack-title">{track.title}</span>}
    </div>
  );
}
