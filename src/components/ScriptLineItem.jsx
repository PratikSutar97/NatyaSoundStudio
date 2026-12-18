import React, { useState } from 'react';
import {
  Plus,
  Edit3,
  Check,
  X,
  Trash2,
  Film,
  Compass,
  MessageSquare,
} from 'lucide-react';

export default function ScriptLineItem({
  line,
  lineIndex,
  onUpdateLine,
  onDeleteLine,
  onAddCueAfterLine,
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [draftCharacter, setDraftCharacter] = useState(line.character || '');
  const [draftType, setDraftType] = useState(line.type || 'dialogue');
  const [draftText, setDraftText] = useState(line.text || '');

  const startEdit = () => {
    setDraftCharacter(line.character || '');
    setDraftType(line.type || 'dialogue');
    setDraftText(line.text || '');
    setIsEditing(true);
  };

  const saveEdit = () => {
    const cleaned = draftText.trim();
    if (!cleaned) return;
    onUpdateLine(line.id, {
      character: draftType === 'dialogue' ? draftCharacter.trim() : '',
      type: draftType,
      text: cleaned,
    });
    setIsEditing(false);
  };

  const cancelEdit = () => {
    setIsEditing(false);
  };

  const renderLineBody = () => {
    if (isEditing) {
      return (
        <div className="space-y-2.5 rounded-xl border border-amber-500/40 bg-slate-900 p-3">
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={draftType}
              onChange={(e) => setDraftType(e.target.value)}
              className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 text-xs text-slate-200 focus:border-amber-500 focus:outline-none"
            >
              <option value="scene">Scene Header</option>
              <option value="dialogue">Dialogue</option>
              <option value="direction">Stage Direction</option>
            </select>

            {draftType === 'dialogue' && (
              <input
                type="text"
                value={draftCharacter}
                onChange={(e) => setDraftCharacter(e.target.value)}
                placeholder="Character / पात्र name"
                className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 text-xs font-semibold text-amber-300 placeholder:text-slate-600 focus:border-amber-500 focus:outline-none"
              />
            )}
          </div>

          <textarea
            rows={2}
            value={draftText}
            onChange={(e) => setDraftText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                saveEdit();
              }
            }}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:border-amber-500 focus:outline-none"
          />

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={cancelEdit}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-2.5 py-1 text-xs text-slate-300 hover:bg-slate-800 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" /> Cancel
            </button>
            <button
              type="button"
              onClick={saveEdit}
              className="inline-flex items-center gap-1 rounded-lg bg-amber-500 px-3 py-1 text-xs font-semibold text-slate-950 hover:bg-amber-400 cursor-pointer"
            >
              <Check className="h-3.5 w-3.5" /> Save Line
            </button>
          </div>
        </div>
      );
    }

    if (line.type === 'scene') {
      return (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-400 mb-0.5">
            <Film className="h-3.5 w-3.5" />
            Scene / दृश्य • Line #{lineIndex + 1}
          </div>
          <p className="text-sm sm:text-base font-bold text-amber-100">{line.text}</p>
        </div>
      );
    }

    if (line.type === 'direction') {
      return (
        <div className="rounded-xl border border-slate-800/90 bg-slate-900/50 px-4 py-2">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-sky-400/90 mb-0.5">
            <Compass className="h-3 w-3" />
            Stage Direction • Line #{lineIndex + 1}
          </div>
          <p className="text-sm italic text-slate-300">{line.text}</p>
        </div>
      );
    }

    return (
      <div className="rounded-xl border border-slate-800/80 bg-slate-900/75 px-4 py-2.5 hover:border-slate-700 transition">
        <div className="flex items-center gap-2 text-[11px] text-slate-400 mb-1">
          <MessageSquare className="h-3 w-3 text-slate-500" />
          <span className="font-mono text-slate-500">#{lineIndex + 1}</span>
          {line.character && (
            <span className="rounded bg-amber-500/15 px-2 py-0.5 text-xs font-bold text-amber-300">
              {line.character}
            </span>
          )}
        </div>
        <p className="text-sm sm:text-[15px] leading-relaxed text-slate-100">{line.text}</p>
      </div>
    );
  };

  return (
    <div className="group relative">
      {/* Script Line Row + Edit/Delete Controls */}
      <div className="relative">
        {renderLineBody()}

        {!isEditing && (
          <div className="absolute right-2 top-2 flex items-center gap-1 opacity-80 sm:opacity-0 sm:group-hover:opacity-100 transition no-print">
            <button
              type="button"
              onClick={startEdit}
              className="rounded-lg border border-slate-700 bg-slate-950/90 p-1.5 text-slate-300 hover:border-amber-500/50 hover:text-amber-300 cursor-pointer"
              title="Edit script line"
            >
              <Edit3 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onDeleteLine(line.id)}
              className="rounded-lg border border-slate-700 bg-slate-950/90 p-1.5 text-slate-400 hover:border-rose-500/50 hover:text-rose-300 cursor-pointer"
              title="Delete script line"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Between-Line "+ Add Music / Ambience Cue" Bar */}
      <div className="my-1.5 flex items-center gap-2 no-print">
        <div className="h-px flex-1 bg-slate-800/80 group-hover:bg-slate-700/80 transition" />
        <button
          type="button"
          onClick={() => onAddCueAfterLine(lineIndex)}
          className="inline-flex items-center gap-1 rounded-full border border-dashed border-slate-700 bg-slate-900/70 px-3 py-1 text-[11px] font-medium text-slate-400 hover:border-amber-500/60 hover:bg-amber-500/10 hover:text-amber-300 transition cursor-pointer"
        >
          <Plus className="h-3 w-3 text-amber-400" />
          Add Music / Ambience Cue after Line #{lineIndex + 1}
        </button>
        <div className="h-px flex-1 bg-slate-800/80 group-hover:bg-slate-700/80 transition" />
      </div>
    </div>
  );
}