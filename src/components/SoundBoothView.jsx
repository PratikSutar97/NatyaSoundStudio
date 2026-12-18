import React from 'react';
import {
  Play,
  Square,
  TrendingDown,
  Edit3,
  Trash2,
  Printer,
  Sliders,
  Shuffle,
} from 'lucide-react';
import { SYNTH_PRESETS } from '../audio/WebAudioEngine';

export default function SoundBoothView({
  projectTitle,
  scriptLines,
  cues,
  activePlayingIds,
  nextCueId,
  onPlayCue,
  onCrossfadeCue,
  onStopCue,
  onFadeOutCue,
  onEditCue,
  onDeleteCue,
}) {
  const sortedCues = [...cues].sort((a, b) => a.afterLineIndex - b.afterLineIndex);
  const hasOtherPlaying = activePlayingIds.length > 0;

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 pb-24 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900/90 p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400">
            <Sliders className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-base sm:text-lg font-bold text-slate-100">
              Sound Booth Cue Sheet — {projectTitle}
            </h1>
            <p className="text-xs text-slate-400">
              Hotkeys: <span className="font-mono text-amber-300">Space</span> Go Next Cue •{' '}
              <span className="font-mono text-amber-300">N</span> Advance •{' '}
              <span className="font-mono text-rose-300">Esc</span> Fade All
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-200 hover:border-amber-500/50 hover:text-amber-300 transition cursor-pointer no-print"
        >
          <Printer className="h-3.5 w-3.5 text-amber-400" />
          Print Cue Sheet
        </button>
      </div>

      {sortedCues.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 p-10 text-center">
          <p className="text-sm font-medium text-slate-300">
            No music, ambience, or SFX cues added yet.
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Switch to the Script tab and click &ldquo;+ Add Music / Ambience Cue&rdquo; after any line.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900/80">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/90 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                <th className="px-3.5 py-3">Cue #</th>
                <th className="px-3.5 py-3">After Line</th>
                <th className="px-3.5 py-3">Type & Title</th>
                <th className="px-3.5 py-3">Source</th>
                <th className="px-3.5 py-3">Vol / Delay / Fade</th>
                <th className="px-3.5 py-3">EQ (B / M / T)</th>
                <th className="px-3.5 py-3">Pan / Rev</th>
                <th className="px-3.5 py-3 text-right no-print">Booth Controls</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {sortedCues.map((cue, index) => {
                const anchor = scriptLines[cue.afterLineIndex];
                const isPlaying = activePlayingIds.includes(cue.id);
                const isNext = cue.id === nextCueId;
                const sound = cue.sound || {};

                const sourceName = sound.hasUploadedAudio
                  ? sound.fileName || 'Custom Track'
                  : SYNTH_PRESETS.find((p) => p.id === sound.synthPreset)?.label || 'Synth';

                const panVal = Number(sound.pan || 0);
                const panLabel =
                  Math.abs(panVal) < 0.05
                    ? 'Center'
                    : panVal < 0
                    ? `L ${Math.round(Math.abs(panVal) * 100)}%`
                    : `R ${Math.round(panVal * 100)}%`;

                return (
                  <tr
                    key={cue.id}
                    className={`transition ${
                      isPlaying
                        ? 'bg-emerald-950/25'
                        : isNext
                        ? 'bg-amber-500/10'
                        : 'hover:bg-slate-800/40'
                    }`}
                  >
                    <td className="px-3.5 py-3 font-mono font-bold text-amber-400 whitespace-nowrap">
                      Q-{String(index + 1).padStart(2, '0')}
                    </td>

                    <td className="px-3.5 py-3 max-w-xs">
                      <div className="font-mono text-[11px] text-slate-400">
                        Line #{cue.afterLineIndex + 1}
                        {anchor?.character ? ` (${anchor.character})` : ''}
                      </div>
                      <div className="truncate text-slate-200">{anchor?.text || 'End of script'}</div>
                    </td>

                    <td className="px-3.5 py-3">
                      <div className="font-bold text-slate-100">{cue.title || 'Untitled Cue'}</div>
                      <div className="text-[11px] text-amber-300/90">{cue.category}</div>
                      {cue.notes && <div className="mt-0.5 text-[11px] text-slate-400">{cue.notes}</div>}
                    </td>

                    <td className="px-3.5 py-3 text-slate-300 whitespace-nowrap">{sourceName}</td>

                    <td className="px-3.5 py-3 font-mono whitespace-nowrap">
                      <div className="text-slate-100">Vol {Math.round((sound.volume ?? 0.8) * 100)}%</div>
                      <div className="text-[11px] text-slate-400">
                        D {Number(sound.preDelay ?? 0).toFixed(1)}s • In {Number(sound.fadeIn ?? 1.5).toFixed(1)}s / Out{' '}
                        {Number(sound.fadeOut ?? 1.5).toFixed(1)}s
                      </div>
                    </td>

                    <td className="px-3.5 py-3 font-mono whitespace-nowrap text-slate-200">
                      {Number(sound.bass ?? 0) > 0 ? `+${sound.bass}` : sound.bass ?? 0} /{' '}
                      {Number(sound.mid ?? 0) > 0 ? `+${sound.mid}` : sound.mid ?? 0} /{' '}
                      {Number(sound.treble ?? 0) > 0 ? `+${sound.treble}` : sound.treble ?? 0} dB
                    </td>

                    <td className="px-3.5 py-3 font-mono whitespace-nowrap text-slate-300">
                      <div>{panLabel}</div>
                      <div className="text-[11px] text-purple-300">
                        Rev {Math.round((sound.reverb ?? 0.25) * 100)}%
                      </div>
                    </td>

                    <td className="px-3.5 py-3 text-right whitespace-nowrap no-print">
                      <div className="inline-flex items-center gap-1">
                        {!isPlaying ? (
                          <>
                            <button
                              type="button"
                              onClick={() => onPlayCue(cue)}
                              className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-1 font-semibold text-emerald-300 hover:bg-emerald-500/25 cursor-pointer"
                            >
                              <Play className="h-3 w-3" /> Go
                            </button>
                            {hasOtherPlaying && (
                              <button
                                type="button"
                                onClick={() => onCrossfadeCue(cue)}
                                className="inline-flex items-center gap-1 rounded-lg border border-sky-500/40 bg-sky-500/15 px-2 py-1 font-semibold text-sky-200 hover:bg-sky-500/25 cursor-pointer"
                              >
                                <Shuffle className="h-3 w-3" /> X-Fade
                              </button>
                            )}
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => onFadeOutCue(cue)}
                              className="inline-flex items-center gap-1 rounded-lg border border-amber-500/40 bg-amber-500/20 px-2 py-1 font-semibold text-amber-200 hover:bg-amber-500/30 cursor-pointer"
                            >
                              <TrendingDown className="h-3 w-3" /> Fade
                            </button>
                            <button
                              type="button"
                              onClick={() => onStopCue(cue.id)}
                              className="inline-flex items-center gap-1 rounded-lg border border-rose-500/40 bg-rose-500/20 px-2 py-1 font-semibold text-rose-200 hover:bg-rose-500/30 cursor-pointer"
                            >
                              <Square className="h-3 w-3" /> Stop
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => onEditCue(cue)}
                          className="rounded-lg border border-slate-700 bg-slate-800 p-1.5 text-slate-300 hover:text-amber-300 cursor-pointer"
                          title="Edit cue"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteCue(cue.id)}
                          className="rounded-lg border border-slate-700 bg-slate-800 p-1.5 text-slate-400 hover:text-rose-300 cursor-pointer"
                          title="Delete cue"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}