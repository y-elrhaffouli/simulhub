/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { Mic, Square, Play, Pause, RefreshCw, Volume2, CheckCircle2 } from 'lucide-react';

interface AudioRecorderProps {
  onRecordingComplete: (base64Data: string, durationSec: number) => void;
  onRecordingStart?: () => void;
  onRecordingStop?: () => void;
  onRecordingReset?: () => void;
  disabled?: boolean;
}

export default function AudioRecorder({
  onRecordingComplete,
  onRecordingStart,
  onRecordingStop,
  onRecordingReset,
  disabled = false
}: AudioRecorderProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [duration, setDuration] = useState(0);
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [isPlayingBack, setIsPlayingBack] = useState(false);
  const [audioLevels, setAudioLevels] = useState<number[]>(Array(24).fill(10));

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const dataArrayRef = useRef<Uint8Array | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const playbackAudioRef = useRef<HTMLAudioElement | null>(null);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      stopTimer();
      stopAudioAnalysis();
      if (playbackAudioRef.current) {
        playbackAudioRef.current.pause();
      }
    };
  }, []);

  const startTimer = () => {
    stopTimer();
    timerRef.current = window.setInterval(() => {
      setDuration((prev) => prev + 1);
    }, 1000);
  };

  const stopTimer = () => {
    if (timerRef.current !== null) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const startAudioAnalysis = (stream: MediaStream) => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;

      const audioContext = new AudioCtx();
      const analyser = audioContext.createAnalyser();
      const source = audioContext.createMediaStreamSource(stream);
      
      source.connect(analyser);
      analyser.fftSize = 64;
      const bufferLength = analyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);

      audioContextRef.current = audioContext;
      analyserRef.current = analyser;
      dataArrayRef.current = dataArray;

      const updateLevels = () => {
        if (!analyserRef.current || !dataArrayRef.current) return;
        analyserRef.current.getByteFrequencyData(dataArrayRef.current);
        
        // Take a subset of frequencies and map to heights (10 to 80%)
        const newLevels = Array.from(dataArrayRef.current)
          .slice(0, 24)
          .map((val: number) => Math.max(10, Math.min(85, (val / 255) * 100)));

        // If there aren't enough points, pad
        while (newLevels.length < 24) {
          newLevels.push(10);
        }
        
        setAudioLevels(newLevels);
        animationFrameRef.current = requestAnimationFrame(updateLevels);
      };

      updateLevels();
    } catch (err) {
      console.warn('Could not initialize audio visualizer context', err);
    }
  };

  const stopAudioAnalysis = () => {
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    if (audioContextRef.current) {
      audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }
    analyserRef.current = null;
    dataArrayRef.current = null;
    setAudioLevels(Array(24).fill(10));
  };

  const startRecording = async () => {
    if (disabled) return;
    try {
      if (playbackAudioRef.current) {
        playbackAudioRef.current.pause();
        setIsPlayingBack(false);
      }
      
      audioChunksRef.current = [];
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      
      const mediaRecorder = new MediaRecorder(stream, {
        mimeType: 'audio/webm',
      });
      
      mediaRecorderRef.current = mediaRecorder;
      
      mediaRecorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        setRecordedBlob(audioBlob);
        
        // Stop stream tracks
        stream.getTracks().forEach((track) => track.stop());
        
        // Convert to base64 immediately for submission readiness
        const reader = new FileReader();
        reader.readAsDataURL(audioBlob);
        reader.onloadend = () => {
          const base64Data = reader.result as string;
          // Pass the base64 code and current recorded duration to parent
          onRecordingComplete(base64Data, duration);
        };
      };

      mediaRecorder.start(250); // Slice every 250ms
      setIsRecording(true);
      setIsPaused(false);
      setDuration(0);
      startTimer();
      startAudioAnalysis(stream);
      if (onRecordingStart) onRecordingStart();
    } catch (err) {
      console.error('Failed to start recording:', err);
      alert('Could not access microphone. Please grant permission in your browser settings.');
    }
  };

  const pauseRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      if (isPaused) {
        mediaRecorderRef.current.resume();
        setIsPaused(false);
        startTimer();
      } else {
        mediaRecorderRef.current.pause();
        setIsPaused(true);
        stopTimer();
      }
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      setIsPaused(false);
      stopTimer();
      stopAudioAnalysis();
      if (onRecordingStop) onRecordingStop();
    }
  };

  const startPlayback = () => {
    if (!recordedBlob) return;
    
    if (isPlayingBack && playbackAudioRef.current) {
      playbackAudioRef.current.pause();
      setIsPlayingBack(false);
      return;
    }

    const audioUrl = URL.createObjectURL(recordedBlob);
    const audio = new Audio(audioUrl);
    playbackAudioRef.current = audio;
    
    audio.onended = () => {
      setIsPlayingBack(false);
    };

    audio.play();
    setIsPlayingBack(true);
  };

  const resetRecorder = () => {
    if (playbackAudioRef.current) {
      playbackAudioRef.current.pause();
    }
    setRecordedBlob(null);
    setIsPlayingBack(false);
    setDuration(0);
    if (onRecordingReset) onRecordingReset();
  };

  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const remaining = secs % 60;
    return `${mins.toString().padStart(2, '0')}:${remaining.toString().padStart(2, '0')}`;
  };

  return (
    <div id="audio-recorder-widget" className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h4 className="text-sm font-semibold text-slate-800 uppercase tracking-wider">Interpret Recording Tool</h4>
          <p className="text-xs text-slate-500">Record your speech rendition while practicing</p>
        </div>
        <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-medium ${
          isRecording 
            ? isPaused ? 'bg-amber-100 text-amber-800 animate-pulse' : 'bg-red-100 text-red-600 animate-pulse'
            : recordedBlob ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'
        }`}>
          <span className={`w-2 h-2 rounded-full ${
            isRecording ? isPaused ? 'bg-amber-500' : 'bg-red-500' : recordedBlob ? 'bg-emerald-500' : 'bg-slate-400'
          }`} />
          {isRecording ? isPaused ? 'PAUSED' : 'RECORDING' : recordedBlob ? 'READY FOR SUBMISSION' : 'IDLE'}
        </div>
      </div>

      {/* Waveform Visualization Stream */}
      <div className="bg-slate-900 rounded-xl h-24 mb-6 flex items-center justify-center gap-0.5 px-6 overflow-hidden relative">
        {isRecording ? (
          audioLevels.map((val, idx) => (
            <div
              key={idx}
              className={`w-1 rounded-full transition-all duration-75 ${
                isPaused ? 'bg-slate-600' : 'bg-blue-400 shadow-sm shadow-blue-500/50'
              }`}
              style={{ height: `${val}%` }}
            />
          ))
        ) : recordedBlob ? (
          <div className="flex flex-col items-center gap-1 text-emerald-400">
            <CheckCircle2 size={28} className="animate-bounce" />
            <span className="text-xs font-mono">Audio capture finalized ({formatTime(duration)})</span>
          </div>
        ) : (
          <div className="text-slate-500 text-sm flex items-center gap-2">
            <Mic size={18} className="animate-pulse" />
            <span>Click Record to start simultaneous capture</span>
          </div>
        )}

        <div className="absolute bottom-2 right-3 font-mono text-xs text-slate-400 bg-slate-850 px-2 py-0.5 rounded border border-slate-700">
          {formatTime(duration)}
        </div>
      </div>

      {/* Control Buttons */}
      <div className="flex items-center justify-center gap-3">
        {!isRecording && !recordedBlob && (
          <button
            id="btn-start-record"
            onClick={startRecording}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-medium py-2.5 px-6 rounded-xl transition shadow-sm hover:shadow-blue-500/20"
          >
            <Mic size={18} />
            Start Recording
          </button>
        )}

        {isRecording && (
          <>
            <button
              id="btn-pause-record"
              onClick={pauseRecording}
              className="flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium py-2 px-4 rounded-xl transition"
            >
              {isPaused ? 'Resume' : 'Pause'}
            </button>
            <button
              id="btn-stop-record"
              onClick={stopRecording}
              className="flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white font-medium py-2.5 px-6 rounded-xl transition shadow-sm hover:shadow-red-500/20 animate-pulse"
            >
              <Square size={16} fill="white" />
              Stop & Save
            </button>
          </>
        )}

        {recordedBlob && !isRecording && (
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              id="btn-playback-recording"
              onClick={startPlayback}
              className={`flex items-center gap-2 font-medium py-2 px-5 rounded-xl transition shadow-sm ${
                isPlayingBack 
                  ? 'bg-amber-100 text-amber-800 border border-amber-200' 
                  : 'bg-emerald-600 hover:bg-emerald-700 text-white hover:shadow-emerald-500/20'
              }`}
            >
              {isPlayingBack ? <Pause size={18} /> : <Play size={18} />}
              {isPlayingBack ? 'Pause Rendition' : 'Listen to Rendition'}
            </button>
            
            <button
              id="btn-reset-recording"
              onClick={resetRecorder}
              className="flex items-center justify-center p-2.5 bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-805 rounded-xl transition border border-slate-200"
              title="Record Again"
            >
              <RefreshCw size={18} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
