import React, { useState } from 'react';
import {
  Plus,
  Trash2,
  Edit3,
  Check,
  X,
  Printer,
  Download,
  ClipboardList,
} from 'lucide-react';

const TRIGGER_STYLES = {
  ACT: 'bg-sky-500/15 text-sky-300 border-sky-500/40',
  LX: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
  DLG: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
};

const ACTION_STYLES = {
  START: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
  CROSSFADE: 'bg-sky-500/15 text-sky-300 border-sky-500/40',
  'FADE OUT': 'bg-amber-500/15 text-amber-300 border-amber-500/40',
  STOP: 'bg-rose-500/15 text-rose-300 border-rose-500/40',
};

const EMPTY_ROW = {
  cueId: '',
  actSc: '',
  trigger: '',
  triggerType: 'DLG',
  trackName: '',
  action: 'START',
  fadeIn: '1.0s',
  fadeOut: '2.0s',
  targetLevel: '-10 dB',
  loopDuckRule: '',
  notes: '',
};

export default function MasterCueSheetView({
  showHeader,
  onUpdateShowHeader,
  masterCues,
  onAddMasterCue,
  onUpdateMasterCue,
  onDeleteMasterCue,
}) {
  const [newRow, setNewRow] = useState(EMPTY_ROW);
  const [editingId, setEditingId] = useState(null);
  const [editDraft, setEditDraft] = useState(EMPTY_ROW);

  const handleHeaderChange = (field, value) => {
    onUpdateShowHeader({ ...showHeader, [field]: value });
  };

  const handleAddSubmit = (e) => {
    e.preventDefault();
    if (!newRow.cueId.trim() && !newRow.trackName.trim() && !newRow.trigger.trim()) {
      return;
    }
    onAddMasterCue({
      ...newRow,
      id: `mcue_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      cueId: newRow.cueId.trim() || `M-${String(masterCues.length + 1).padStart(2, '0')}`,
      actSc: newRow.actSc.trim() || 'Act 1 / Sc 1',
      trigger: newRow.trigger.trim() || '—',
      trackName: newRow.trackName.trim() || 'track.wav',
    });
    setNewRow(EMPTY_ROW);
  };

  const startEdit = (row) => {
    setEditingId(row.id);
    setEditDraft({ ...row });
  };

  const saveEdit = () => {
    onUpdateMasterCue(editingId, editDraft);
    setEditingId(null);
  };

  const handleExportCsv = () => {
    const headers = [
      'Cue ID',
      'Act / Sc',
      'Trigger',
      'Trigger Type',
      'Track / File Name',
      'Action',
      'Fade In',
      'Fade Out',
      'Target Level',
      'Loop / Duck Rule',
      'Notes / Sync',
    ];
    const escapeCell = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const rows = masterCues.map((c) =>
      [
        c.cueId,
        c.actSc,
        c.trigger,
        c.triggerType,
        c.trackName,
        c.action,
        c.fadeIn,
        c.fadeOut,
        c.targetLevel,
        c.loopDuckRule,
        c.notes,
      ]
        .map(escapeCell)
        .join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(showHeader.production || 'master_cue_sheet')
      .replace(/[^a-zA-Z0-9_-]+/g, '_')}_cue_sheet.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 pb-28 space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900/90 p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400">
            <ClipboardList className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-base sm:text-lg font-bold text-slate-100">
              Master Audio Cue Sheet
            </h1>
            <p className="text-xs text-slate-400">
              Standalone tech-rehearsal sheet — add cues freshly with LX / DLG / ACT sync notes
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 no-print">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={masterCues.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-200 hover:border-sky-500/50 hover:text-sky-300 disabled:opacity-40 transition cursor-pointer"
          >
            <Download className="h-3.5 w-3.5 text-sky-400" />
            Export CSV
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-200 hover:border-amber-500/50 hover:text-amber-300 transition cursor-pointer"
          >
            <Printer className="h-3.5 w-3.5 text-amber-400" />
            Print Sheet
          </button>
        </div>
      </div>

      {/* 1. Show Header (Fill Before Tech Rehearsal) */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5 space-y-4">
        <h2 className="text-sm sm:text-base font-bold text-slate-100">
          1. Show Header (Fill Before Tech Rehearsal)
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
          <label className="space-y-1">
            <span className="font-semibold text-slate-300">Production</span>
            <input
              type="text"
              value={showHeader.production || ''}
              onChange={(e) => handleHeaderChange('production', e.target.value)}
              placeholder="e.g., Gaja Aala Re (Marathi Natak)"
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100 placeholder:text-slate-600 focus:border-amber-500 focus:outline-none"
            />
          </label>

          <label className="space-y-1">
            <span className="font-semibold text-slate-300">Script Version / Date</span>
            <input
              type="text"
              value={showHeader.scriptVersion || ''}
              onChange={(e) => handleHeaderChange('scriptVersion', e.target.value)}
              placeholder="e.g., v1.2 — 18 Dec 2026"
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100 placeholder:text-slate-600 focus:border-amber-500 focus:outline-none"
            />
          </label>

          <label className="space-y-1">
            <span className="font-semibold text-slate-300">Director / Stage Manager</span>
            <input
              type="text"
              value={showHeader.director || ''}
              onChange={(e) => handleHeaderChange('director', e.target.value)}
              placeholder="Name"
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100 placeholder:text-slate-600 focus:border-amber-500 focus:outline-none"
            />
          </label>

          <label className="space-y-1">
            <span className="font-semibold text-slate-300">Music Operator</span>
            <input
              type="text"
              value={showHeader.operator || ''}
              onChange={(e) => handleHeaderChange('operator', e.target.value)}
              placeholder="Operator name"
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100 placeholder:text-slate-600 focus:border-amber-500 focus:outline-none"
            />
          </label>

          <label className="space-y-1 sm:col-span-2">
            <span className="font-semibold text-slate-300">
              Playback Source (Primary / Backup)
            </span>
            <input
              type="text"
              value={showHeader.playbackSource || ''}
              onChange={(e) => handleHeaderChange('playbackSource', e.target.value)}
              placeholder="e.g., Laptop (USB Interface) / Tablet Backup"
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100 placeholder:text-slate-600 focus:border-amber-500 focus:outline-none"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1 text-xs text-slate-300">
          <span className="font-semibold text-slate-200">Lighting Sync Notes:</span>
          <span className="inline-flex items-center gap-1">
            <span className="rounded border border-amber-500/40 bg-amber-500/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-300">
              LX
            </span>
            = light-linked cue
          </span>
          <span className="text-slate-600">|</span>
          <span className="inline-flex items-center gap-1">
            <span className="rounded border border-emerald-500/40 bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-emerald-300">
              DLG
            </span>
            = dialogue line
          </span>
          <span className="text-slate-600">|</span>
          <span className="inline-flex items-center gap-1">
            <span className="rounded border border-sky-500/40 bg-sky-500/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-sky-300">
              ACT
            </span>
            = physical stage action
          </span>
        </div>
      </section>

      {/* 2. Master Audio Cue Sheet */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm sm:text-base font-bold text-slate-100">
            2. Master Audio Cue Sheet ({masterCues.length})
          </h2>
        </div>

        {/* Add Fresh Cue Form */}
        <form
          onSubmit={handleAddSubmit}
          className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 space-y-3 no-print"
        >
          <div className="text-xs font-semibold uppercase tracking-wider text-amber-400">
            + Add Fresh Cue Row
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2.5 text-xs">
            <input
              type="text"
              value={newRow.cueId}
              onChange={(e) => setNewRow({ ...newRow, cueId: e.target.value })}
              placeholder="Cue ID (e.g. M-01)"
              className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 font-mono text-slate-100 placeholder:text-slate-600 focus:border-amber-500 focus:outline-none"
            />
            <input
              type="text"
              value={newRow.actSc}
              onChange={(e) => setNewRow({ ...newRow, actSc: e.target.value })}
              placeholder="Act / Sc (e.g. Act 1 / Sc 1)"
              className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 text-slate-100 placeholder:text-slate-600 focus:border-amber-500 focus:outline-none"
            />
            <select
              value={newRow.triggerType}
              onChange={(e) => setNewRow({ ...newRow, triggerType: e.target.value })}
              className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 text-slate-100 focus:border-amber-500 focus:outline-none"
            >
              <option value="DLG">DLG (Dialogue)</option>
              <option value="LX">LX (Lighting)</option>
              <option value="ACT">ACT (Action)</option>
            </select>
            <select
              value={newRow.action}
              onChange={(e) => setNewRow({ ...newRow, action: e.target.value })}
              className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 text-slate-100 focus:border-amber-500 focus:outline-none"
            >
              <option value="START">START</option>
              <option value="CROSSFADE">CROSSFADE</option>
              <option value="FADE OUT">FADE OUT</option>
              <option value="STOP">STOP</option>
            </select>
            <input
              type="text"
              value={newRow.fadeIn}
              onChange={(e) => setNewRow({ ...newRow, fadeIn: e.target.value })}
              placeholder="Fade In (e.g. 1.5s)"
              className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 font-mono text-slate-100 placeholder:text-slate-600 focus:border-amber-500 focus:outline-none"
            />
            <input
              type="text"
              value={newRow.fadeOut}
              onChange={(e) => setNewRow({ ...newRow, fadeOut: e.target.value })}
              placeholder="Fade Out (e.g. 2.5s)"
              className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 font-mono text-slate-100 placeholder:text-slate-600 focus:border-amber-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 text-xs">
            <input
              type="text"
              value={newRow.trigger}
              onChange={(e) => setNewRow({ ...newRow, trigger: e.target.value })}
              placeholder="Trigger (Last 3–5 words / Action / LX)"
              className="lg:col-span-2 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 text-slate-100 placeholder:text-slate-600 focus:border-amber-500 focus:outline-none"
            />
            <input
              type="text"
              value={newRow.trackName}
              onChange={(e) => setNewRow({ ...newRow, trackName: e.target.value })}
              placeholder="Track / File Name (e.g. 01_Intro.wav)"
              className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 font-mono text-slate-100 placeholder:text-slate-600 focus:border-amber-500 focus:outline-none"
            />
            <input
              type="text"
              value={newRow.targetLevel}
              onChange={(e) => setNewRow({ ...newRow, targetLevel: e.target.value })}
              placeholder="Target Level (e.g. -14 dB)"
              className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 font-mono text-slate-100 placeholder:text-slate-600 focus:border-amber-500 focus:outline-none"
            />
            <input
              type="text"
              value={newRow.loopDuckRule}
              onChange={(e) => setNewRow({ ...newRow, loopDuckRule: e.target.value })}
              placeholder="Loop / Duck Rule"
              className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 text-slate-100 placeholder:text-slate-600 focus:border-amber-500 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <input
              type="text"
              value={newRow.notes}
              onChange={(e) => setNewRow({ ...newRow, notes: e.target.value })}
              placeholder="Notes / Sync (e.g. Hard hit on syllable / Sync with opening LX)"
              className="flex-1 min-w-[220px] rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 text-slate-100 placeholder:text-slate-600 focus:border-amber-500 focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400 transition cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Add Cue to Sheet
            </button>
          </div>
        </form>

        {/* Master Cue Table */}
        <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900/80">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/90 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                <th className="px-3 py-3 whitespace-nowrap">Cue ID</th>
                <th className="px-3 py-3 whitespace-nowrap">Act / Sc</th>
                <th className="px-3 py-3 min-w-[180px]">Trigger (Last 3–5 words / Action / LX)</th>
                <th className="px-3 py-3 whitespace-nowrap">Trigger Type</th>
                <th className="px-3 py-3 whitespace-nowrap">Track / File Name</th>
                <th className="px-3 py-3 whitespace-nowrap">Action</th>
                <th className="px-3 py-3 whitespace-nowrap">Fade In</th>
                <th className="px-3 py-3 whitespace-nowrap">Fade Out</th>
                <th className="px-3 py-3 whitespace-nowrap">Target Level</th>
                <th className="px-3 py-3 min-w-[150px]">Loop / Duck Rule</th>
                <th className="px-3 py-3 min-w-[140px]">Notes / Sync</th>
                <th className="px-3 py-3 text-right no-print">Edit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {masterCues.length === 0 ? (
                <tr>
                  <td colSpan={12} className="px-4 py-10 text-center text-slate-400">
                    No cues in this Master Cue Sheet yet. Use the{' '}
                    <strong className="text-amber-300">+ Add Fresh Cue Row</strong> form above to
                    start.
                  </td>
                </tr>
              ) : (
                masterCues.map((row) => {
                  const isEditing = editingId === row.id;
                  if (isEditing) {
                    return (
                      <tr key={row.id} className="bg-slate-800/60">
                        <td className="px-2 py-2">
                          <input
                            value={editDraft.cueId}
                            onChange={(e) => setEditDraft({ ...editDraft, cueId: e.target.value })}
                            className="w-16 rounded border border-slate-600 bg-slate-950 px-1.5 py-1 font-mono text-[11px]"
                          />
                        </td>
                        <td className="px-2 py-2">
                          <input
                            value={editDraft.actSc}
                            onChange={(e) => setEditDraft({ ...editDraft, actSc: e.target.value })}
                            className="w-24 rounded border border-slate-600 bg-slate-950 px-1.5 py-1 text-[11px]"
                          />
                        </td>
                        <td className="px-2 py-2">
                          <input
                            value={editDraft.trigger}
                            onChange={(e) => setEditDraft({ ...editDraft, trigger: e.target.value })}
                            className="w-full rounded border border-slate-600 bg-slate-950 px-1.5 py-1 text-[11px]"
                          />
                        </td>
                        <td className="px-2 py-2">
                          <select
                            value={editDraft.triggerType}
                            onChange={(e) =>
                              setEditDraft({ ...editDraft, triggerType: e.target.value })
                            }
                            className="rounded border border-slate-600 bg-slate-950 px-1 py-1 text-[11px]"
                          >
                            <option value="DLG">DLG</option>
                            <option value="LX">LX</option>
                            <option value="ACT">ACT</option>
                          </select>
                        </td>
                        <td className="px-2 py-2">
                          <input
                            value={editDraft.trackName}
                            onChange={(e) =>
                              setEditDraft({ ...editDraft, trackName: e.target.value })
                            }
                            className="w-36 rounded border border-slate-600 bg-slate-950 px-1.5 py-1 font-mono text-[11px]"
                          />
                        </td>
                        <td className="px-2 py-2">
                          <select
                            value={editDraft.action}
                            onChange={(e) => setEditDraft({ ...editDraft, action: e.target.value })}
                            className="rounded border border-slate-600 bg-slate-950 px-1 py-1 text-[11px]"
                          >
                            <option value="START">START</option>
                            <option value="CROSSFADE">CROSSFADE</option>
                            <option value="FADE OUT">FADE OUT</option>
                            <option value="STOP">STOP</option>
                          </select>
                        </td>
                        <td className="px-2 py-2">
                          <input
                            value={editDraft.fadeIn}
                            onChange={(e) => setEditDraft({ ...editDraft, fadeIn: e.target.value })}
                            className="w-14 rounded border border-slate-600 bg-slate-950 px-1.5 py-1 font-mono text-[11px]"
                          />
                        </td>
                        <td className="px-2 py-2">
                          <input
                            value={editDraft.fadeOut}
                            onChange={(e) => setEditDraft({ ...editDraft, fadeOut: e.target.value })}
                            className="w-14 rounded border border-slate-600 bg-slate-950 px-1.5 py-1 font-mono text-[11px]"
                          />
                        </td>
                        <td className="px-2 py-2">
                          <input
                            value={editDraft.targetLevel}
                            onChange={(e) =>
                              setEditDraft({ ...editDraft, targetLevel: e.target.value })
                            }
                            className="w-16 rounded border border-slate-600 bg-slate-950 px-1.5 py-1 font-mono text-[11px]"
                          />
                        </td>
                        <td className="px-2 py-2">
                          <input
                            value={editDraft.loopDuckRule}
                            onChange={(e) =>
                              setEditDraft({ ...editDraft, loopDuckRule: e.target.value })
                            }
                            className="w-full rounded border border-slate-600 bg-slate-950 px-1.5 py-1 text-[11px]"
                          />
                        </td>
                        <td className="px-2 py-2">
                          <input
                            value={editDraft.notes}
                            onChange={(e) => setEditDraft({ ...editDraft, notes: e.target.value })}
                            className="w-full rounded border border-slate-600 bg-slate-950 px-1.5 py-1 text-[11px]"
                          />
                        </td>
                        <td className="px-2 py-2 text-right whitespace-nowrap no-print">
                          <div className="inline-flex gap-1">
                            <button
                              type="button"
                              onClick={saveEdit}
                              className="rounded bg-emerald-500/20 p-1 text-emerald-300 hover:bg-emerald-500/30 cursor-pointer"
                            >
                              <Check className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className="rounded bg-slate-700 p-1 text-slate-300 hover:bg-slate-600 cursor-pointer"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  }

                  return (
                    <tr key={row.id} className="hover:bg-slate-800/40 transition">
                      <td className="px-3 py-3 font-mono font-bold text-slate-100 whitespace-nowrap">
                        {row.cueId}
                      </td>
                      <td className="px-3 py-3 text-slate-300 whitespace-nowrap">{row.actSc}</td>
                      <td className="px-3 py-3 text-slate-200">{row.trigger}</td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        <span
                          className={`rounded border px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                            TRIGGER_STYLES[row.triggerType] ||
                            'bg-slate-800 text-slate-300 border-slate-700'
                          }`}
                        >
                          {row.triggerType}
                        </span>
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        <span className="rounded bg-slate-950/90 border border-slate-800 px-2 py-0.5 font-mono text-[11px] text-slate-200">
                          {row.trackName}
                        </span>
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        <span
                          className={`rounded border px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                            ACTION_STYLES[row.action] ||
                            'bg-slate-800 text-slate-300 border-slate-700'
                          }`}
                        >
                          {row.action}
                        </span>
                      </td>
                      <td className="px-3 py-3 font-mono text-slate-200 whitespace-nowrap">
                        {row.fadeIn}
                      </td>
                      <td className="px-3 py-3 font-mono text-slate-200 whitespace-nowrap">
                        {row.fadeOut}
                      </td>
                      <td className="px-3 py-3 font-mono text-slate-200 whitespace-nowrap">
                        {row.targetLevel}
                      </td>
                      <td className="px-3 py-3 text-slate-300">{row.loopDuckRule}</td>
                      <td className="px-3 py-3 text-slate-300">{row.notes}</td>
                      <td className="px-3 py-3 text-right whitespace-nowrap no-print">
                        <div className="inline-flex gap-1">
                          <button
                            type="button"
                            onClick={() => startEdit(row)}
                            className="rounded-lg border border-slate-700 bg-slate-800 p-1.5 text-slate-300 hover:text-amber-300 cursor-pointer"
                            title="Edit row"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteMasterCue(row.id)}
                            className="rounded-lg border border-slate-700 bg-slate-800 p-1.5 text-slate-400 hover:text-rose-300 cursor-pointer"
                            title="Delete row"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}