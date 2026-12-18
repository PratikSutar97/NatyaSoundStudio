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
} from 'lucide-react';
import { SYNTH_PRESETS } from '../audio/WebAudioEngine';

const CATEGORY_STYLES = {
  BGM: 'border-amber-500/40 bg-amber-500/10 text-amber-300',
  Ambience: 'border-sky-500/40 bg-sky-500/10 text-sky-300',
  SFX: 'border-purple-500/40 bg-purple-500/10 text-purple-300',
  Percussion: 'border-orange-500/40 bg-orange-500/10 text-orange-300',
  'Fade Out': 'border-rose-500/40 bg-rose-500/10 text-rose-300',
};

export default function CueCard({
  cue,
  isPlaying,
  isNextCue,
  hasOtherPlaying,
  onPlayCue,
  onCrossfadeCue,
  onStopCue,
  onFadeOutCue,
  onToggleDuck,
  onDuplicateCue,
  onEditCue,
  onDeleteCue,
}) {
  const [isDucked, setIsDucked] = useState(false);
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
            title="Edit cue & sound settings"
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

      {cue.notes && (
        <p className="mt-1.5 text-xs text-slate-400 border-l-2 border-slate-700 pl-2">
          {cue.notes}
        </p>
      )}
    </div>
  );
}