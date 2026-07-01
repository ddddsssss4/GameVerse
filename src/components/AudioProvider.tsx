"use client";

import { createContext, useContext, useEffect, useRef, useState, ReactNode } from "react";

interface AudioContextType {
  isMuted: boolean;
  toggleMute: () => void;
  playSelectCard: () => void;
  playPlayCard: () => void;
  playBluffCatch: () => void;
  setInPlayground: (inPlayground: boolean) => void;
}

const AudioContext = createContext<AudioContextType | null>(null);

export function AudioProvider({ children }: { children: ReactNode }) {
  const [isMuted, setIsMuted] = useState(false);
  const [inPlayground, setInPlayground] = useState(false);
  const [hasInteracted, setHasInteracted] = useState(false);
  const lobbyMusicRef = useRef<HTMLAudioElement | null>(null);
  const selectCardRef = useRef<HTMLAudioElement | null>(null);
  const playCardRef = useRef<HTMLAudioElement | null>(null);
  const bluffCatchRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    lobbyMusicRef.current = new Audio("/voice.mp3");
    lobbyMusicRef.current.loop = true;
    selectCardRef.current = new Audio("/voice2.wav");
    playCardRef.current = new Audio("/voice3.wav");
    bluffCatchRef.current = new Audio("/voicefah.mp3");

    const handleInteraction = () => setHasInteracted(true);
    document.addEventListener("click", handleInteraction, { once: true });
    document.addEventListener("keydown", handleInteraction, { once: true });
    return () => {
      document.removeEventListener("click", handleInteraction);
      document.removeEventListener("keydown", handleInteraction);
    };
  }, []);

  useEffect(() => {
    if (lobbyMusicRef.current) {
      if (!isMuted && !inPlayground && hasInteracted) {
        lobbyMusicRef.current.play().catch(() => {
          // Autoplay might still be blocked, wait for next interaction
        });
      } else {
        lobbyMusicRef.current.pause();
      }
    }
  }, [isMuted, inPlayground, hasInteracted]);

  const toggleMute = () => {
    setHasInteracted(true);
    setIsMuted(prev => !prev);
  };

  const playSelectCard = () => {
    if (!isMuted && selectCardRef.current) {
      selectCardRef.current.currentTime = 0;
      selectCardRef.current.play().catch(() => { });
    }
  };

  const playPlayCard = () => {
    if (!isMuted && playCardRef.current) {
      playCardRef.current.currentTime = 0;
      playCardRef.current.play().catch(() => { });
    }
  };

  const playBluffCatch = () => {
    if (!isMuted && bluffCatchRef.current) {
      bluffCatchRef.current.currentTime = 0;
      bluffCatchRef.current.play().catch(() => { });
    }
  };

  return (
    <AudioContext.Provider value={{ isMuted, toggleMute, playSelectCard, playPlayCard, playBluffCatch, setInPlayground }}>
      {children}
    </AudioContext.Provider>
  );
}

export function useAudio() {
  const context = useContext(AudioContext);
  if (!context) throw new Error("useAudio must be used within AudioProvider");
  return context;
}
