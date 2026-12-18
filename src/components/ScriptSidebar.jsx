import React, { useMemo } from 'react';
import { Search, Film, Music, Users, RotateCcw } from 'lucide-react';

export default function ScriptSidebar({
  scriptLines,
  cues,
  searchQuery,
  onSearchChange,
  selectedCharacter,
  onSelectCharacter,
  onJumpToLine,
  onPlayCue,
  activePlayingIds,
  nextCueId,
}) {
  const scenes = useMemo(() => {
    return scriptLines
      .map((line, index) => ({ ...line, index }))
      .filter((line) => line.type === 'scene');
  }, [scriptLines]);

  const characters = useMemo(() => {
    const set = new Set();
    scriptLines.forEach((line) => {
      if (line.type === 'dialogue' && line.character?.trim()) {
        set.add(line.character.trim());
      }
    });
    return Array.from(set);
  }, [scriptLines]);

  const orderedCues = useMemo(() => {
    return [...cues].sort((a, b) => a.afterLineIndex - b.afterLineIndex);
  }, [cues]);

  return (
    <aside className="space-y-4 no-print lg:sticky lg:top-20 lg:self-start">
      <div className="rounded-2xl border border-slate-800/90 bg-slate-900/75 p-3.5 space-y-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search lines, पात्र, cues..."
            className="w-full rounded-xl border border-slate-800 bg-slate-950/90 py-2 pl-8 pr-3 text-xs text-slate-100 placeholder:text-slate-500 focus:border-amber-500/70 focus:outline-none"
          />
        </div>

        {characters.length > 0 && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              <span className="inline-flex items-center gap-1">
                <Users className="h-3 w-3 text-amber-400" /> Characters
              </span>
              {selectedCharacter && (
                <button
                  type="button"
                  onClick={() => onSelectCharacter('')}
                  className="inline-flex items-center gap-0.5 text-[10px] text-amber-300 hover:underline cursor-pointer"
                >
                  <RotateCcw className="h-2.5 w-2.5" /> Reset
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {characters.map((charName) => {
                const active = selectedCharacter === charName;
                return (
                  <button
                    key={charName}
                    type="button"
                    onClick={() => onSelectCharacter(active ? '' : charName)}
                    className={`rounded-lg border px-2 py-1 text-[11px] font-medium transition cursor-pointer ${
                      active
                        ? 'border-amber-400/70 bg-amber-500/20 text-amber-200'
                        : 'border-slate-800 bg-slate-950/70 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    {charName}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-slate-800/90 bg-slate-900/75 p-3.5 space-y-2">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          <Film className="h-3.5 w-3.5 text-amber-400" />
          Scenes ({scenes.length})
        </div>
        {scenes.length === 0 ? (
          <p className="text-xs text-slate-500">No scene headers detected yet.</p>
        ) : (
          <div className="max-h-44 overflow-y-auto space-y-1 pr-1">
            {scenes.map((sc, i) => (
              <button
                key={sc.id}
                type="button"
                onClick={() => onJumpToLine(sc.index)}
                className="w-full text-left rounded-lg border border-transparent px-2.5 py-1.5 text-xs text-slate-300 hover:border-slate-700 hover:bg-slate-800/70 transition cursor-pointer"
              >
                <span className="font-mono text-[10px] text-amber-400 mr-1.5">
                  S{i + 1} • L{sc.index + 1}
                </span>
                <span className="line-clamp-1">{sc.text}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-slate-800/90 bg-slate-900/75 p-3.5 space-y-2">
        <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <Music className="h-3.5 w-3.5 text-sky-400" /> Cue Stack ({orderedCues.length})
          </span>
        </div>
        {orderedCues.length === 0 ? (
          <p className="text-xs text-slate-500">Insert cues between lines to build your stack.</p>
        ) : (
          <div className="max-h-64 overflow-y-auto space-y-1.5 pr-1">
            {orderedCues.map((cue, idx) => {
              const isPlaying = activePlayingIds.includes(cue.id);
              const isNext = cue.id === nextCueId;
              return (
                <div
                  key={cue.id}
                  className={`flex items-center justify-between gap-2 rounded-xl border px-2.5 py-2 text-xs transition ${
                    isPlaying
                      ? 'border-emerald-500/50 bg-emerald-950/30'
                      : isNext
                      ? 'border-amber-400/50 bg-amber-500/10'
                      : 'border-slate-800/90 bg-slate-950/70 hover:border-slate-700'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onJumpToLine(cue.afterLineIndex)}
                    className="min-w-0 flex-1 text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-[10px] font-bold text-amber-400">
                        Q{String(idx + 1).padStart(2, '0')}
                      </span>
                      <span className="truncate font-medium text-slate-100">{cue.title}</span>
                    </div>
                    <div className="text-[10px] text-slate-400">
                      {cue.category} • after L{cue.afterLineIndex + 1}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onPlayCue(cue)}
                    className="shrink-0 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-2 py-1 text-[10px] font-semibold text-emerald-300 hover:bg-emerald-500/25 cursor-pointer"
                  >
                    {isPlaying ? 'Live' : 'Go'}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </aside>
  );
}