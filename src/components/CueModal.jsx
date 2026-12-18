import React, { useState, useRef } from 'react';
import {
  X,
  Music,
  Volume2,
  Sliders,
  Upload,
  Play,
  Square,
  Sparkles,
  Repeat,
  ArrowDownToLine,
} from 'lucide-react';
import { SYNTH_PRESETS } from '../audio/WebAudioEngine';

const CUE_CATEGORIES = ['BGM', 'Ambience', 'SFX', 'Percussion', 'Fade Out'];

const THEATER_PRESETS = [
  {
    name: 'Flat / Natural',
    patch: { preDelay: 0, volume: 0.8, fadeIn: 1.5, fadeOut: 1.5, bass: 0, mid: 0, treble: 0, pan: 0, reverb: 0.25, playbackRate: 1.0 },
  },
  {
    name: 'Deep Bass Boost',
    patch: { preDelay: 0, volume: 0.9, fadeIn: 1.0, fadeOut: 1.5, bass: 8, mid: -1, treble: 2, pan: 0, reverb: 0.35, playbackRate: 1.0 },
  },
  {
    name: 'Off-Stage / Curtain',
    patch: { preDelay: 0.4, volume: 0.65, fadeIn: 2.0, fadeOut: 2.0, bass: 3, mid: -4, treble: -7, pan: -0.65, reverb: 0.55, playbackRate: 1.0 },
  },
  {
    name: 'Distant Hall Echo',
    patch: { preDelay: 0.2, volume: 0.75, fadeIn: 1.8, fadeOut: 2.5, bass: -2, mid: 1, treble: 3, pan: 0.45, reverb: 0.8, playbackRate: 1.0 },
  },
  {
    name: 'Dialogue Underscore',
    patch: { preDelay: 0.3, volume: 0.5, fadeIn: 2.0, fadeOut: 2.0, bass: 2, mid: -3, treble: -2, pan: 0, reverb: 0.2, playbackRate: 1.0, autoDuck: true },
  },
];

export default function CueModal({
  isOpen,
  onClose,
  initialCue,
  afterLineIndex,
  scriptLines,
  onSaveCue,
  onAuditionCue,
  onStopAudition,
  isAuditioning,
}) {
  const fileInputRef = useRef(null);

  const defaultSound = {
    preDelay: 0,
    volume: 0.8,
    fadeIn: 1.5,
    fadeOut: 1.5,
    bass: 0,
    mid: 0,
    treble: 0,
    pan: 0,
    reverb: 0.25,
    playbackRate: 1.0,
    loop: false,
    autoDuck: false,
    synthPreset: 'tension_drone',
    fileName: '',
    hasUploadedAudio: false,
  };

  const [category, setCategory] = useState(initialCue?.category || 'BGM');
  const [title, setTitle] = useState(initialCue?.title || '');
  const [notes, setNotes] = useState(initialCue?.notes || '');
  const [selectedAfterLine, setSelectedAfterLine] = useState(
    typeof initialCue?.afterLineIndex === 'number'
      ? initialCue.afterLineIndex
      : typeof afterLineIndex === 'number'
      ? afterLineIndex
      : 0
  );
  const [sound, setSound] = useState({
    ...defaultSound,
    ...(initialCue?.sound || {}),
  });
  const [pendingAudioFile, setPendingAudioFile] = useState(null);

  if (!isOpen) return null;

  const updateSoundField = (key, value) => {
    setSound((prev) => ({ ...prev, [key]: value }));
  };

  const applyTheaterPreset = (preset) => {
    setSound((prev) => ({ ...prev, ...preset.patch }));
  };

  const handleAudioFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPendingAudioFile(file);
    setSound((prev) => ({
      ...prev,
      fileName: file.name,
      hasUploadedAudio: true,
    }));
    if (!title.trim()) {
      setTitle(file.name.replace(/\.[^/.]+$/, ''));
    }
  };

  const buildDraftCue = () => ({
    id: initialCue?.id || `cue_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    afterLineIndex: Number(selectedAfterLine),
    category,
    title: title.trim() || `${category} Cue`,
    notes: notes.trim(),
    sound,
    updatedAt: Date.now(),
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    onStopAudition();
    onSaveCue(buildDraftCue(), pendingAudioFile);
    onClose();
  };

  const formatPanLabel = (panVal) => {
    const n = Number(panVal);
    if (Math.abs(n) < 0.05) return 'Center (C)';
    if (n < 0) return `Stage Left ${Math.round(Math.abs(n) * 100)}%`;
    return `Stage Right ${Math.round(n * 100)}%`;
  };

  const formatDb = (val) => {
    const n = Number(val);
    return `${n > 0 ? '+' : ''}${n.toFixed(1)} dB`;
  };

  const anchorLine = scriptLines[selectedAfterLine];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-5 backdrop-blur-sm overflow-y-auto">
      <div className="my-auto w-full max-w-2xl rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-800 bg-slate-950 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400 border border-amber-500/30">
              <Sliders className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-100">
                {initialCue ? 'Edit Music / Ambience Cue & DSP' : 'Insert Music / Ambience Cue'}
              </h2>
              <p className="text-xs text-slate-400">
                Pre-delay, fade ramps, bass/EQ, stage panning & audio source between lines
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              onStopAudition();
              onClose();
            }}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="max-h-[82vh] overflow-y-auto p-5 space-y-5">
          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5 space-y-2">
            <label className="block text-xs font-semibold uppercase tracking-wider text-amber-400">
              Placement in Script (After Line)
            </label>
            <select
              value={selectedAfterLine}
              onChange={(e) => setSelectedAfterLine(Number(e.target.value))}
              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs sm:text-sm text-slate-100 focus:border-amber-500 focus:outline-none"
            >
              {scriptLines.map((ln, idx) => (
                <option key={ln.id} value={idx}>
                  After Line #{idx + 1} {ln.character ? `(${ln.character})` : `[${ln.type}]`} —{' '}
                  {ln.text.slice(0, 58)}
                  {ln.text.length > 58 ? '...' : ''}
                </option>
              ))}
            </select>
            {anchorLine && (
              <p className="text-xs text-slate-400 italic">
                Cue triggers right after: &ldquo;{anchorLine.text}&rdquo;
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Cue Type</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:border-amber-500 focus:outline-none"
              >
                {CUE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Cue Title / Sound Description
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Rain on window glass / Tabla suspense build"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-600 focus:border-amber-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-sky-400">
                <Music className="h-3.5 w-3.5" />
                Audio Source (Uploaded Track or Built-in Synth)
              </span>

              <div className="flex items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="audio/*,.mp3,.wav,.ogg,.m4a"
                  onChange={handleAudioFileSelect}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-sky-500/40 bg-sky-500/10 px-2.5 py-1 text-xs font-medium text-sky-300 hover:bg-sky-500/20 cursor-pointer"
                >
                  <Upload className="h-3.5 w-3.5" />
                  {sound.hasUploadedAudio ? 'Replace Audio File' : 'Attach MP3 / WAV'}
                </button>
                {sound.hasUploadedAudio && (
                  <button
                    type="button"
                    onClick={() => {
                      setPendingAudioFile(null);
                      setSound((prev) => ({ ...prev, hasUploadedAudio: false, fileName: '' }));
                    }}
                    className="rounded-lg border border-slate-700 px-2 py-1 text-[11px] text-slate-400 hover:text-rose-300 cursor-pointer"
                  >
                    Use Synth
                  </button>
                )}
              </div>
            </div>

            {sound.hasUploadedAudio ? (
              <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200 flex items-center justify-between">
                <span>
                  Attached Audio File: <strong>{sound.fileName || 'Custom Track'}</strong>
                </span>
                <span className="text-[11px] text-emerald-400">Saved locally</span>
              </div>
            ) : (
              <div>
                <label className="block text-xs text-slate-400 mb-1">
                  Built-in Real-Time Synth / Ambience Generator
                </label>
                <select
                  value={sound.synthPreset}
                  onChange={(e) => updateSoundField('synthPreset', e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs sm:text-sm text-slate-100 focus:border-amber-500 focus:outline-none"
                >
                  {SYNTH_PRESETS.map((p) => (
                    <option key={p.id} value={p.id}>
                      [{p.category}] {p.label}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
              <Sparkles className="h-3.5 w-3.5 text-amber-400" />
              Quick Theater Sound Presets
            </div>
            <div className="flex flex-wrap gap-1.5">
              {THEATER_PRESETS.map((preset) => (
                <button
                  key={preset.name}
                  type="button"
                  onClick={() => applyTheaterPreset(preset)}
                  className="rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-1 text-xs font-medium text-slate-200 hover:border-amber-500/60 hover:text-amber-300 transition cursor-pointer"
                >
                  {preset.name}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 rounded-xl border border-slate-800 bg-slate-950/60 p-4">
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="font-medium text-slate-300 flex items-center gap-1">
                  <Volume2 className="h-3.5 w-3.5 text-amber-400" /> Level
                </span>
                <span className="font-mono text-amber-300">{Math.round(sound.volume * 100)}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="1.3"
                step="0.02"
                value={sound.volume}
                onChange={(e) => updateSoundField('volume', parseFloat(e.target.value))}
                className="w-full"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="font-medium text-slate-300">Pre-Delay</span>
                <span className="font-mono text-sky-300">{Number(sound.preDelay ?? 0).toFixed(1)}s</span>
              </div>
              <input
                type="range"
                min="0"
                max="5"
                step="0.1"
                value={sound.preDelay ?? 0}
                onChange={(e) => updateSoundField('preDelay', parseFloat(e.target.value))}
                className="w-full"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="font-medium text-slate-300">Fade In</span>
                <span className="font-mono text-emerald-300">{Number(sound.fadeIn).toFixed(1)}s</span>
              </div>
              <input
                type="range"
                min="0"
                max="12"
                step="0.1"
                value={sound.fadeIn}
                onChange={(e) => updateSoundField('fadeIn', parseFloat(e.target.value))}
                className="w-full"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="font-medium text-slate-300">Fade Out</span>
                <span className="font-mono text-rose-300">{Number(sound.fadeOut).toFixed(1)}s</span>
              </div>
              <input
                type="range"
                min="0"
                max="12"
                step="0.1"
                value={sound.fadeOut}
                onChange={(e) => updateSoundField('fadeOut', parseFloat(e.target.value))}
                className="w-full"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 rounded-xl border border-slate-800 bg-slate-950/60 p-4">
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="font-semibold text-amber-300">Bass (200Hz)</span>
                <span className="font-mono text-slate-200">{formatDb(sound.bass)}</span>
              </div>
              <input
                type="range"
                min="-12"
                max="12"
                step="0.5"
                value={sound.bass}
                onChange={(e) => updateSoundField('bass', parseFloat(e.target.value))}
                className="w-full"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="font-medium text-slate-300">Mid (1kHz)</span>
                <span className="font-mono text-slate-200">{formatDb(sound.mid)}</span>
              </div>
              <input
                type="range"
                min="-12"
                max="12"
                step="0.5"
                value={sound.mid}
                onChange={(e) => updateSoundField('mid', parseFloat(e.target.value))}
                className="w-full"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="font-medium text-slate-300">Treble (3.5kHz)</span>
                <span className="font-mono text-slate-200">{formatDb(sound.treble)}</span>
              </div>
              <input
                type="range"
                min="-12"
                max="12"
                step="0.5"
                value={sound.treble}
                onChange={(e) => updateSoundField('treble', parseFloat(e.target.value))}
                className="w-full"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 rounded-xl border border-slate-800 bg-slate-950/60 p-4">
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="font-medium text-slate-300">Stage Pan</span>
                <span className="font-mono text-sky-300">{formatPanLabel(sound.pan)}</span>
              </div>
              <input
                type="range"
                min="-1"
                max="1"
                step="0.05"
                value={sound.pan}
                onChange={(e) => updateSoundField('pan', parseFloat(e.target.value))}
                className="w-full"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="font-medium text-slate-300">Hall Reverb</span>
                <span className="font-mono text-purple-300">
                  {Math.round(sound.reverb * 100)}%
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={sound.reverb}
                onChange={(e) => updateSoundField('reverb', parseFloat(e.target.value))}
                className="w-full"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="font-medium text-slate-300">Speed / Pitch</span>
                <span className="font-mono text-amber-300">
                  {Number(sound.playbackRate).toFixed(2)}x
                </span>
              </div>
              <input
                type="range"
                min="0.5"
                max="1.5"
                step="0.05"
                value={sound.playbackRate}
                onChange={(e) => updateSoundField('playbackRate', parseFloat(e.target.value))}
                className="w-full"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(sound.loop)}
                onChange={(e) => updateSoundField('loop', e.target.checked)}
                className="h-4 w-4 rounded border-slate-600 bg-slate-900 text-amber-500"
              />
              <Repeat className="h-3.5 w-3.5 text-amber-400" />
              Loop Cue Continuously
            </label>

            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(sound.autoDuck)}
                onChange={(e) => updateSoundField('autoDuck', e.target.checked)}
                className="h-4 w-4 rounded border-slate-600 bg-slate-900 text-amber-500"
              />
              <ArrowDownToLine className="h-3.5 w-3.5 text-sky-400" />
              Duck Level Under Actor Dialogue
            </label>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              Sound Operator / Director Notes
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g., Start softly on actor's pause, fade out as Samartha reaches door..."
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs sm:text-sm text-slate-100 placeholder:text-slate-600 focus:border-amber-500 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-4">
            <button
              type="button"
              onClick={() => {
                if (isAuditioning) {
                  onStopAudition();
                } else {
                  onAuditionCue(buildDraftCue(), pendingAudioFile);
                }
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                isAuditioning
                  ? 'bg-rose-500/20 text-rose-200 border border-rose-500/40 hover:bg-rose-500/30'
                  : 'bg-sky-500/15 text-sky-300 border border-sky-500/40 hover:bg-sky-500/25'
              }`}
            >
              {isAuditioning ? (
                <>
                  <Square className="h-3.5 w-3.5" /> Stop Preview
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" /> Audition Sound
                </>
              )}
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onStopAudition();
                  onClose();
                }}
                className="rounded-lg border border-slate-700 px-4 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400 transition cursor-pointer"
              >
                Save Cue to Script
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}