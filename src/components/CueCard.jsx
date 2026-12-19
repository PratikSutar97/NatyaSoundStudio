import React, { useState } from 'react';
import {
  Play,
  Square,
  Edit3,
  Trash2,
  Music,
  Volume2,
  ArrowDownToLine,
  TrendingDown,
  Copy,
  Shuffle,
  SlidersHorizontal,
  RotateCcw,
  Headphones,
} from 'lucide-react';
import { SYNTH_PRESETS } from '../audio/WebAudioEngine';

const CATEGORY_STYLES = {
  BGM: 'border-amber-500/40 bg-amber-500/10 text-amber-300',
  Ambience: 'border-sky-500/40 bg-sky-500/10 text-sky-300',
  SFX: 'border-purple-500/40 bg-purple-500/10 text-purple-300',
  Percussion: 'border-orange-500/40 bg-orange-500/10 text-orange-300',
  'Fade Out': 'border-rose-500/40 bg-rose-500/10 text-rose-300',
};

const FLAT_DSP = {
  preDelay: 0,
  fadeIn: 1.5,
  fadeOut: 1.5,
  bass: 0,
  mid: 0,
  treble: 0,
  pan: 0,
  reverb: 0.25,
  playbackRate: 1.0,
};

function formatDb(val) {
  const n = Number(val ?? 0);
  return `${n > 0 ? '+' : ''}${n.toFixed(1)} dB`;
}

function formatPan(val) {
  const n = Number(val ?? 0);
  if (Math.abs(n) < 0.05) return 'Center (C)';
  return n < 0 ? `L ${Math.round(Math.abs(n) * 100)}%` : `R ${Math.round(n * 100)}%`;
}

export default function CueCard({
  cue,
  isPlaying,
  isPflPlaying = false,
  hasPflDevice = false,
  isNextCue,
  hasOtherPlaying,
  onPlayCue,
  onCrossfadeCue,
  onStopCue,
  onFadeOutCue,
  onToggleDuck,
  onTogglePfl,
  onUpdateCueSound,
  onDuplicateCue,
  onEditCue,
  onDeleteCue,
}) {
  const [isDucked, setIsDucked] = useState(false);
  const [showQuickDsp, setShowQuickDsp] = useState(true);
  const sound = cue.sound || {};

  const badgeStyle =
    CATEGORY_STYLES[cue.category] || 'border-slate-700 bg-slate-800 text-slate-300';

  const sourceLabel = sound.hasUploadedAudio
    ? sound.fileName || 'Custom Audio'
    : SYNTH_PRESETS.find((p) => p.id === sound.synthPreset)?.label || 'Synth Cue';

  const panText =
    Math.abs(Number(sound.pan || 0)) < 0.05
      ? 'C'
      : Number(sound.pan) < 0
      ? `L${Math.round(Math.abs(sound.pan) * 100)}`
      : `R${Math.round(sound.pan * 100)}`;

  const bassVal = Number(sound.bass || 0);
  const bassText = `${bassVal > 0 ? '+' : ''}${bassVal}dB`;

  const handleDuckClick = () => {
    const next = !isDucked;
    setIsDucked(next);
    onToggleDuck(cue.id, next);
  };

  const handleSliderChange = (key, value) => {
    onUpdateCueSound(cue.id, { [key]: value });
  };

  return (
    <div
      className={`my-2 rounded-xl border px-3.5 py-2.5 transition ${
        isPlaying
          ? 'border-emerald-500/60 bg-emerald-950/25 shadow-lg shadow-emerald-950/20'
          : isNextCue
          ? 'border-amber-400/50 bg-slate-900/95 ring-1 ring-amber-400/20'
          : 'border-slate-800 bg-slate-900/85 hover:border-slate-700'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <span
            className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide ${badgeStyle}`}
          >
            <Music className="h-3 w-3" />
            {cue.category}
          </span>

          <span className="text-sm font-semibold text-slate-100 truncate">
            {cue.title || 'Untitled Cue'}
          </span>

          <span className="rounded bg-slate-800/90 px-2 py-0.5 text-[11px] text-slate-400">
            {sourceLabel}
          </span>

          {isPlaying && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-300 animate-pulse">
              Live
            </span>
          )}
          {isPflPlaying && (
            <span className="inline-flex items-center gap-1 rounded-full bg-cyan-500/20 border border-cyan-400/40 px-2 py-0.5 text-[10px] font-bold uppercase text-cyan-300 animate-pulse">
              PFL
            </span>
          )}
          {!isPlaying && isNextCue && (
            <span className="inline-flex items-center rounded-full bg-amber-500/15 border border-amber-400/30 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-300">
              Next
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 no-print">
          {!isPlaying ? (
            <>
              <button
                type="button"
                onClick={() => onPlayCue(cue)}
                className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/15 border border-emerald-500/40 px-2.5 py-1 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/25 transition cursor-pointer"
                title="Play cue with pre-delay, fade-in, and DSP"
              >
                <Play className="h-3.5 w-3.5" /> Play
              </button>
              {hasOtherPlaying && (
                <button
                  type="button"
                  onClick={() => onCrossfadeCue(cue)}
                  className="inline-flex items-center gap-1 rounded-lg bg-sky-500/15 border border-sky-500/40 px-2 py-1 text-xs font-semibold text-sky-200 hover:bg-sky-500/25 transition cursor-pointer"
                  title="Fade out active cues and bring this cue in"
                >
                  <Shuffle className="h-3.5 w-3.5" /> X-Fade
                </button>
              )}
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => onFadeOutCue(cue)}
                className="inline-flex items-center gap-1 rounded-lg bg-amber-500/20 border border-amber-500/40 px-2 py-1 text-xs font-semibold text-amber-200 hover:bg-amber-500/30 transition cursor-pointer"
                title={`Fade out over ${Number(sound.fadeOut ?? 1.5).toFixed(1)}s`}
              >
                <TrendingDown className="h-3.5 w-3.5" /> Fade
              </button>
              <button
                type="button"
                onClick={() => onStopCue(cue.id)}
                className="inline-flex items-center gap-1 rounded-lg bg-rose-500/20 border border-rose-500/40 px-2 py-1 text-xs font-semibold text-rose-200 hover:bg-rose-500/30 transition cursor-pointer"
                title="Stop immediately"
              >
                <Square className="h-3.5 w-3.5" /> Stop
              </button>
            </>
          )}

          {/* PFL / Headphone Cue Preview Button */}
          <button
            type="button"
            onClick={() => onTogglePfl?.(cue)}
            disabled={!hasPflDevice}
            className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-xs font-semibold transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
              isPflPlaying
                ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200 animate-pulse'
                : 'border-slate-700 bg-slate-800 text-cyan-300 hover:border-cyan-400/60'
            }`}
            title={
              hasPflDevice
                ? 'Listen in headphones (PFL) without playing on Main PA speakers'
                : 'Select Headphones (PFL) in the top bar first'
            }
          >
            <Headphones className="h-3.5 w-3.5" />
            {isPflPlaying ? 'Stop PFL' : 'PFL'}
          </button>

          <button
            type="button"
            onClick={() => setShowQuickDsp((v) => !v)}
            className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-xs font-medium transition cursor-pointer ${
              showQuickDsp
                ? 'border-amber-500/50 bg-amber-500/15 text-amber-200'
                : 'border-slate-700 bg-slate-800 text-slate-300 hover:border-slate-600'
            }`}
            title="Toggle inline sound sliders"
          >
            <SlidersHorizontal className="h-3 w-3" />
            Faders
          </button>

          <button
            type="button"
            onClick={handleDuckClick}
            className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-xs font-medium transition cursor-pointer ${
              isDucked
                ? 'border-sky-400 bg-sky-500/25 text-sky-200'
                : 'border-slate-700 bg-slate-800 text-slate-300 hover:border-slate-600'
            }`}
            title="Duck volume under actor dialogue"
          >
            <ArrowDownToLine className="h-3 w-3" />
            Duck
          </button>

          <button
            type="button"
            onClick={() => onDuplicateCue(cue)}
            className="rounded-lg border border-slate-700 bg-slate-800 p-1.5 text-slate-300 hover:border-sky-500/50 hover:text-sky-300 transition cursor-pointer"
            title="Duplicate cue"
          >
            <Copy className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => onEditCue(cue)}
            className="rounded-lg border border-slate-700 bg-slate-800 p-1.5 text-slate-300 hover:border-amber-500/50 hover:text-amber-300 transition cursor-pointer"
            title="Edit cue & audio source"
          >
            <Edit3 className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => onDeleteCue(cue.id)}
            className="rounded-lg border border-slate-700 bg-slate-800 p-1.5 text-slate-400 hover:border-rose-500/50 hover:text-rose-300 transition cursor-pointer"
            title="Remove cue"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Summary Chips */}
      <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] font-mono text-slate-400">
        <span className="inline-flex items-center gap-1 rounded bg-slate-950/80 px-2 py-0.5 border border-slate-800/80">
          <Volume2 className="h-3 w-3 text-amber-400" />
          Vol {Math.round((sound.volume ?? 0.8) * 100)}%
        </span>
        {Number(sound.preDelay || 0) > 0 && (
          <span className="rounded bg-slate-950/80 px-2 py-0.5 border border-slate-800/80 text-sky-300">
            Delay {Number(sound.preDelay).toFixed(1)}s
          </span>
        )}
        <span className="rounded bg-slate-950/80 px-2 py-0.5 border border-slate-800/80 text-emerald-300/90">
          In {Number(sound.fadeIn ?? 1.5).toFixed(1)}s
        </span>
        <span className="rounded bg-slate-950/80 px-2 py-0.5 border border-slate-800/80 text-rose-300/90">
          Out {Number(sound.fadeOut ?? 1.5).toFixed(1)}s
        </span>
        <span className="rounded bg-slate-950/80 px-2 py-0.5 border border-slate-800/80 text-amber-200/90">
          Bass {bassText}
        </span>
        <span className="rounded bg-slate-950/80 px-2 py-0.5 border border-slate-800/80 text-sky-200/90">
          Pan {panText}
        </span>
        <span className="rounded bg-slate-950/80 px-2 py-0.5 border border-slate-800/80 text-purple-200/90">
          Rev {Math.round((sound.reverb ?? 0.25) * 100)}%
        </span>
        {sound.loop && (
          <span className="rounded bg-amber-500/15 px-2 py-0.5 border border-amber-500/30 text-amber-300">
            LOOP
          </span>
        )}
      </div>

      {/* Inline Quick DSP Faders */}
      {showQuickDsp && (
        <div className="mt-2.5 space-y-2 no-print">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-xl border border-slate-800/90 bg-slate-950/80 px-3 py-2.5">
            <div>
              <div className="flex justify-between text-[11px] mb-1">
                <span className="font-medium text-amber-300">Level</span>
                <span className="font-mono text-amber-300">
                  {Math.round((sound.volume ?? 0.8) * 100)}%
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="1.3"
                step="0.02"
                value={sound.volume ?? 0.8}
                onChange={(e) => handleSliderChange('volume', parseFloat(e.target.value))}
                className="w-full"
              />
            </div>

            <div>
              <div className="flex justify-between text-[11px] mb-1">
                <span className="font-medium text-slate-300">Pre-Delay</span>
                <span className="font-mono text-sky-300">
                  {Number(sound.preDelay ?? 0).toFixed(1)}s
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="5"
                step="0.1"
                value={sound.preDelay ?? 0}
                onChange={(e) => handleSliderChange('preDelay', parseFloat(e.target.value))}
                className="w-full"
              />
            </div>

            <div>
              <div className="flex justify-between text-[11px] mb-1">
                <span className="font-medium text-slate-300">Fade In</span>
                <span className="font-mono text-emerald-300">
                  {Number(sound.fadeIn ?? 1.5).toFixed(1)}s
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="12"
                step="0.1"
                value={sound.fadeIn ?? 1.5}
                onChange={(e) => handleSliderChange('fadeIn', parseFloat(e.target.value))}
                className="w-full"
              />
            </div>

            <div>
              <div className="flex justify-between text-[11px] mb-1">
                <span className="font-medium text-slate-300">Fade Out</span>
                <span className="font-mono text-rose-300">
                  {Number(sound.fadeOut ?? 1.5).toFixed(1)}s
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="12"
                step="0.1"
                value={sound.fadeOut ?? 1.5}
                onChange={(e) => handleSliderChange('fadeOut', parseFloat(e.target.value))}
                className="w-full"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-xl border border-slate-800/90 bg-slate-950/80 px-3 py-2.5">
            <div>
              <div className="flex justify-between text-[11px] mb-1">
                <span className="font-semibold text-amber-300">Bass (200Hz)</span>
                <span className="font-mono text-slate-200">{formatDb(sound.bass)}</span>
              </div>
              <input
                type="range"
                min="-12"
                max="12"
                step="0.5"
                value={sound.bass ?? 0}
                onChange={(e) => handleSliderChange('bass', parseFloat(e.target.value))}
                className="w-full"
              />
            </div>

            <div>
              <div className="flex justify-between text-[11px] mb-1">
                <span className="font-medium text-slate-300">Mid (1kHz)</span>
                <span className="font-mono text-slate-200">{formatDb(sound.mid)}</span>
              </div>
              <input
                type="range"
                min="-12"
                max="12"
                step="0.5"
                value={sound.mid ?? 0}
                onChange={(e) => handleSliderChange('mid', parseFloat(e.target.value))}
                className="w-full"
              />
            </div>

            <div>
              <div className="flex justify-between text-[11px] mb-1">
                <span className="font-medium text-slate-300">Treble (3.5kHz)</span>
                <span className="font-mono text-slate-200">{formatDb(sound.treble)}</span>
              </div>
              <input
                type="range"
                min="-12"
                max="12"
                step="0.5"
                value={sound.treble ?? 0}
                onChange={(e) => handleSliderChange('treble', parseFloat(e.target.value))}
                className="w-full"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-xl border border-slate-800/90 bg-slate-950/80 px-3 py-2.5">
            <div>
              <div className="flex justify-between text-[11px] mb-1">
                <span className="font-medium text-slate-300">Stage Pan</span>
                <span className="font-mono text-sky-300">{formatPan(sound.pan)}</span>
              </div>
              <input
                type="range"
                min="-1"
                max="1"
                step="0.05"
                value={sound.pan ?? 0}
                onChange={(e) => handleSliderChange('pan', parseFloat(e.target.value))}
                className="w-full"
              />
            </div>

            <div>
              <div className="flex justify-between text-[11px] mb-1">
                <span className="font-medium text-slate-300">Hall Reverb</span>
                <span className="font-mono text-purple-300">
                  {Math.round((sound.reverb ?? 0.25) * 100)}%
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={sound.reverb ?? 0.25}
                onChange={(e) => handleSliderChange('reverb', parseFloat(e.target.value))}
                className="w-full"
              />
            </div>

            <div>
              <div className="flex justify-between text-[11px] mb-1">
                <span className="font-medium text-slate-300">Speed / Pitch</span>
                <span className="font-mono text-amber-300">
                  {Number(sound.playbackRate ?? 1.0).toFixed(2)}x
                </span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="range"
                  min="0.5"
                  max="1.5"
                  step="0.05"
                  value={sound.playbackRate ?? 1.0}
                  onChange={(e) => handleSliderChange('playbackRate', parseFloat(e.target.value))}
                  className="flex-1"
                />
                <button
                  type="button"
                  onClick={() => onUpdateCueSound(cue.id, FLAT_DSP)}
                  className="rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-[10px] text-slate-300 hover:border-amber-500/50 hover:text-amber-300 cursor-pointer"
                  title="Reset EQ, pan, reverb, fades & speed"
                >
                  <RotateCcw className="h-3 w-3" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {cue.notes && (
        <p className="mt-1.5 text-xs text-slate-400 border-l-2 border-slate-700 pl-2">
          {cue.notes}
        </p>
      )}
    </div>
  );
}