/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { Play, Pause, RotateCcw, Volume2, Eye, EyeOff, FastForward, BookOpen } from 'lucide-react';
import { Material } from '../types';

interface MediaViewerProps {
  material: Material;
  onPlaybackStateChange?: (playing: boolean) => void;
  playbackCommand?: { action: 'play' | 'pause' | 'stop'; timestamp: number } | null;
}

export default function MediaViewer({ material, onPlaybackStateChange, playbackCommand }: MediaViewerProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [currentTime, setCurrentTime] = useState(0);
  const [totalDuration, setTotalDuration] = useState(0);
  const [volume, setVolume] = useState(0.8);
  const [showPrompt, setShowPrompt] = useState(material.type === 'text');

  const mediaRef = useRef<HTMLAudioElement | HTMLVideoElement | null>(null);

  // Sync state changes when material swaps
  useEffect(() => {
    setIsPlaying(false);
    setCurrentTime(0);
    setTotalDuration(0);
    setShowPrompt(material.type === 'text');
    if (mediaRef.current) {
      mediaRef.current.load();
    }
  }, [material]);

  // Synchronize playback from audio recording trigger commands (for simultaneous training)
  useEffect(() => {
    if (!playbackCommand || !mediaRef.current) return;

    if (playbackCommand.action === 'play') {
      mediaRef.current.play().then(() => {
        setIsPlaying(true);
        if (onPlaybackStateChange) onPlaybackStateChange(true);
      }).catch((err) => {
        console.warn('Simultaneous media play failed or was blocked by gesture rules:', err);
      });
    } else if (playbackCommand.action === 'pause') {
      mediaRef.current.pause();
      setIsPlaying(false);
      if (onPlaybackStateChange) onPlaybackStateChange(false);
    } else if (playbackCommand.action === 'stop' || playbackCommand.action === 'reset') {
      mediaRef.current.pause();
      mediaRef.current.currentTime = 0;
      setCurrentTime(0);
      setIsPlaying(false);
      if (onPlaybackStateChange) onPlaybackStateChange(false);
    }
  }, [playbackCommand]);

  const handlePlayPause = () => {
    if (!mediaRef.current) return;

    if (isPlaying) {
      mediaRef.current.pause();
      setIsPlaying(false);
      if (onPlaybackStateChange) onPlaybackStateChange(false);
    } else {
      mediaRef.current.play().then(() => {
        setIsPlaying(true);
        if (onPlaybackStateChange) onPlaybackStateChange(true);
      }).catch((err) => {
        console.error('Audio play failed:', err);
      });
    }
  };

  const handleRestart = () => {
    if (!mediaRef.current) return;
    mediaRef.current.currentTime = 0;
    setCurrentTime(0);
    if (!isPlaying) {
      mediaRef.current.play().then(() => {
        setIsPlaying(true);
        if (onPlaybackStateChange) onPlaybackStateChange(true);
      });
    }
  };

  const handleSpeedChange = (rate: number) => {
    setPlaybackRate(rate);
    if (mediaRef.current) {
      mediaRef.current.playbackRate = rate;
    }
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    setVolume(val);
    if (mediaRef.current) {
      mediaRef.current.volume = val;
    }
  };

  const handleTimeUpdate = () => {
    if (!mediaRef.current) return;
    setCurrentTime(mediaRef.current.currentTime);
  };

  const handleLoadedMetadata = () => {
    if (!mediaRef.current) return;
    setTotalDuration(mediaRef.current.duration || 60);
  };

  const handleSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const time = parseFloat(e.target.value);
    setCurrentTime(time);
    if (mediaRef.current) {
      mediaRef.current.currentTime = time;
    }
  };

  const formatTime = (secs: number) => {
    if (isNaN(secs)) return '00:00';
    const mins = Math.floor(secs / 60);
    const remaining = Math.floor(secs % 60);
    return `${mins.toString().padStart(2, '0')}:${remaining.toString().padStart(2, '0')}`;
  };

  const speedOptions = [0.5, 0.75, 1.0, 1.25, 1.5, 2.0];

  return (
    <div id={`media-viewer-${material.id}`} className="bg-slate-900 text-white rounded-2xl p-6 shadow-md border border-slate-800">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-4 pb-4 border-b border-slate-800">
        <div>
          <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase tracking-wider bg-blue-500/20 text-blue-300 border border-blue-500/30">
            {material.topic}
          </span>
          <h3 className="text-xl font-bold mt-1 text-slate-100">{material.title}</h3>
          <p className="text-xs text-slate-400 mt-1">{material.description}</p>
        </div>
        <div className="flex flex-col items-end gap-1 font-mono text-xs">
          <div className="text-slate-400">Language: <span className="text-blue-400 font-bold">{material.languagePair}</span></div>
          <div className="text-slate-400">Difficulty: <span className={`font-bold capitalize ${
            material.difficulty === 'beginner' ? 'text-emerald-400' :
            material.difficulty === 'intermediate' ? 'text-amber-400' : 'text-rose-450'
          }`}>{material.difficulty}</span></div>
        </div>
      </div>

      {/* Hidden layout elements or HTML Audio Element */}
      {material.type === 'audio' && (
        <audio
          ref={mediaRef as React.RefObject<HTMLAudioElement>}
          src={material.url || "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3"}
          onTimeUpdate={handleTimeUpdate}
          onLoadedMetadata={handleLoadedMetadata}
          onEnded={() => setIsPlaying(false)}
        />
      )}

      {material.type === 'video' && (
        <div className="mb-4 aspect-video bg-black rounded-xl overflow-hidden border border-slate-800 relative flex items-center justify-center max-h-80 shadow-inner">
          <video
            ref={mediaRef as React.RefObject<HTMLVideoElement>}
            src={material.url || "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4"}
            onTimeUpdate={handleTimeUpdate}
            onLoadedMetadata={handleLoadedMetadata}
            onEnded={() => setIsPlaying(false)}
            className="w-full h-full object-contain"
            playsInline
          />
        </div>
      )}

      {material.type !== 'text' && (
        <div className="mb-6">
          {/* Progress Slider */}
          <div className="flex items-center justify-between text-xs font-mono text-slate-400 mb-1">
            <span>{formatTime(currentTime)}</span>
            <span>{formatTime(totalDuration)}</span>
          </div>
          <input
            id="media-progress-slider"
            type="range"
            min="0"
            max={totalDuration || 100}
            value={currentTime}
            onChange={handleSliderChange}
            className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500 focus:outline-none"
          />

          {/* Controls Bar */}
          <div className="flex flex-wrap items-center justify-between gap-4 mt-4">
            <div className="flex items-center gap-3">
              <button
                id="btn-play-material"
                onClick={handlePlayPause}
                className="w-12 h-12 flex items-center justify-center bg-blue-600 hover:bg-blue-500 rounded-full transition text-white shadow-lg shadow-blue-600/20"
                title={isPlaying ? 'Pause Speech' : 'Play Speech'}
              >
                {isPlaying ? <Pause size={20} fill="white" /> : <Play size={20} className="ml-1" fill="white" />}
              </button>
              <button
                id="btn-restart-material"
                onClick={handleRestart}
                className="p-2.5 hover:bg-slate-800 text-slate-400 hover:text-white rounded-xl transition border border-slate-850"
                title="Restart Speech"
              >
                <RotateCcw size={18} />
              </button>
            </div>

            {/* Custom Speed Selectors for Interpreters */}
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-400 flex items-center gap-1">
                <FastForward size={14} />
                Speed:
              </span>
              <div className="flex bg-slate-800 rounded-lg p-0.5 border border-slate-750">
                {speedOptions.map((speed) => (
                  <button
                    key={speed}
                    onClick={() => handleSpeedChange(speed)}
                    className={`px-2 py-1 text-xs font-mono font-bold rounded-md transition ${
                      playbackRate === speed
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'text-slate-400 hover:text-white hover:bg-slate-750'
                    }`}
                  >
                    {speed}x
                  </button>
                ))}
              </div>
            </div>

            {/* Volume */}
            <div className="flex items-center gap-2">
              <Volume2 size={16} className="text-slate-450" />
              <input
                id="media-volume-slider"
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={volume}
                onChange={handleVolumeChange}
                className="w-20 sm:w-24 h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500 focus:outline-none"
              />
            </div>
          </div>
        </div>
      )}

      {/* Transcript or Document Prompt Viewer */}
      <div id="media-transcript-box" className="mt-4 bg-slate-950 rounded-xl p-4 border border-slate-850">
        <div className="flex items-center justify-between mb-2">
          <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
            <span>Speech Prompt / Sight Screen</span>
            {material.type === 'text' && (
              <span className="bg-purple-900/100 text-purple-200 text-[10px] px-1.5 py-0.5 rounded border border-purple-500/30">
                SIGHT TRANSLATION SOURCE
              </span>
            )}
          </h4>
          {material.type !== 'text' && (
            <button
              onClick={() => setShowPrompt(!showPrompt)}
              className="flex items-center gap-1 text-xs font-medium text-blue-400 hover:text-blue-300 transition"
            >
              {showPrompt ? (
                <>
                  <EyeOff size={14} />
                  Hide script for active training
                </>
              ) : (
                <>
                  <Eye size={14} />
                  Reveal transcript
                </>
              )}
            </button>
          )}
        </div>

        {showPrompt ? (
          <div className="text-sm font-serif leading-relaxed text-slate-200 border-l-2 border-blue-500 pl-4 py-1 select-none whitespace-pre-wrap font-sans select-text">
            {material.textPrompt || 'No transcript provided for this training material.'}
          </div>
        ) : (
          <div className="text-xs text-center py-4 text-slate-500 border border-dashed border-slate-850 rounded-lg">
            Transcript is hidden. Use your consecutive listening note-taking or simultaneous skills.
          </div>
        )}
      </div>

      {/* Dynamic Termbase (Terminology Glossary Metadata Grid) */}
      <div id="media-termbase-box" className="mt-4 bg-slate-950 rounded-xl p-4 border border-slate-850">
        <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-widest flex items-center gap-1.5 mb-3">
          <BookOpen size={14} className="text-blue-400" />
          <span>Interactive Termbase / Glossary Grid</span>
          {material.termbase && material.termbase.length > 0 ? (
            <span className="bg-blue-900/50 text-blue-300 text-[9px] px-1.5 py-0.5 rounded border border-blue-500/20 font-mono font-bold">
              {material.termbase.length} verified terms
            </span>
          ) : null}
        </h4>

        {material.termbase && material.termbase.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3" id="termbase-entries-grid">
            {material.termbase.map((entry, idx) => (
              <div
                key={idx}
                className="bg-slate-900/80 rounded-lg p-3 border border-slate-800 hover:border-slate-700 transition"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-1.5 font-sans">
                  <span className="text-xs font-bold text-amber-400 font-mono select-text bg-amber-400/5 px-1 py-0.5 rounded">{entry.term}</span>
                  <span className="text-[10px] text-slate-500 font-bold">&rarr;</span>
                  <span className="text-xs font-bold text-emerald-400 select-text bg-emerald-400/5 px-1 py-0.5 rounded">{entry.translation}</span>
                </div>
                {entry.notes && (
                  <p className="text-[11px] text-slate-400 mt-1.5 pl-2 border-l border-slate-700 leading-snug font-light select-text">
                    {entry.notes}
                  </p>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="text-xs text-center py-4 text-slate-500 border border-dashed border-slate-850 rounded-lg italic font-sans">
            No terminology definitions supplied inside this prompt file. General vocab adjustments remain consecutive.
          </div>
        )}
      </div>
    </div>
  );
}
