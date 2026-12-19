import React, { useRef } from 'react';
import {
  FileUp,
  Volume2,
  Waves,
  BookOpen,
  Sliders,
  Download,
  Upload,
  RotateCcw,
  FileText,
  PanelLeft,
  ClipboardList,
  Headphones,
  Speaker,
  RefreshCw,
  FolderOpen,
  Trash2,
} from 'lucide-react';

export default function HeaderBar({
  projectTitle,
  onChangeTitle,
  onUploadPdf,
  isParsingPdf,
  activeView,
  onChangeView,
  masterVolume,
  onMasterVolumeChange,
  onFadeOutAll,
  onExportJson,
  onImportJson,
  onResetSample,
  onOpenPasteModal,
  onToggleSidebar,
  isSidebarOpen,
  activePlayingCount,
  cueCount,
  outputDevices = [],
  mainDeviceId = 'default',
  pflDeviceId = '',
  onMainDeviceChange,
  onPflDeviceChange,
  onRefreshDevices,
  savedProjects = [],
  activeProjectId = '',
  onSelectProject,
  onDeleteProject,
}) {
  const pdfInputRef = useRef(null);
  const jsonInputRef = useRef(null);

  const handlePdfChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      onUploadPdf(file);
      e.target.value = '';
    }
  };

  const handleJsonChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      onImportJson(file);
      e.target.value = '';
    }
  };

  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/90 bg-[#07090f]/95 backdrop-blur-md no-print">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div className="flex items-center gap-2.5 min-w-0">
          {activeView === 'script' && (
            <button
              type="button"
              onClick={onToggleSidebar}
              className={`rounded-xl border p-2 transition cursor-pointer ${
                isSidebarOpen
                  ? 'border-amber-500/40 bg-amber-500/10 text-amber-300'
                  : 'border-slate-800 bg-slate-900 text-slate-400 hover:text-slate-200'
              }`}
              title="Toggle Scene & Cue Sidebar"
            >
              <PanelLeft className="h-4 w-4" />
            </button>
          )}

          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-400">
            <Waves className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-400">
                NatyaSound Studio
              </span>
              <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-mono font-medium text-slate-300">
                {cueCount} {cueCount === 1 ? 'Cue' : 'Cues'}
              </span>
            </div>
            <input
              type="text"
              value={projectTitle}
              onChange={(e) => onChangeTitle(e.target.value)}
              aria-label="Drama script title"
              className="w-44 sm:w-64 bg-transparent text-sm sm:text-base font-bold text-slate-100 focus:border-b focus:border-amber-400 focus:outline-none truncate"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5">
            <label className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-slate-300">
              <FolderOpen className="h-3.5 w-3.5 text-amber-400 shrink-0" />
              <select
                value={activeProjectId}
                onChange={(e) => onSelectProject?.(e.target.value)}
                aria-label="Saved scripts library"
                className="bg-transparent text-slate-100 focus:outline-none max-w-[190px] truncate cursor-pointer"
                title="Switch between saved scripts & cues"
              >
                {savedProjects.length === 0 ? (
                  <option value="" className="bg-slate-900">
                    No saved scripts yet
                  </option>
                ) : (
                  savedProjects.map((proj) => (
                    <option key={proj.id} value={proj.id} className="bg-slate-900">
                      {proj.title} ({proj.cueCount} cues)
                    </option>
                  ))
                )}
              </select>
            </label>

            {activeProjectId && savedProjects.length > 0 && (
              <button
                type="button"
                onClick={() => onDeleteProject?.(activeProjectId)}
                className="rounded-lg border border-slate-800 bg-slate-900 p-1.5 text-slate-400 hover:border-rose-500/40 hover:text-rose-300 transition cursor-pointer"
                title="Delete selected saved script"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <input
            ref={pdfInputRef}
            type="file"
            accept="application/pdf,.pdf"
            onChange={handlePdfChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => pdfInputRef.current?.click()}
            disabled={isParsingPdf}
            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-400 disabled:opacity-50 transition cursor-pointer"
          >
            <FileUp className="h-3.5 w-3.5" />
            {isParsingPdf ? 'Reading PDF...' : 'Upload Script PDF'}
          </button>

          <button
            type="button"
            onClick={onOpenPasteModal}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:border-slate-500 hover:bg-slate-800 transition cursor-pointer"
          >
            <FileText className="h-3.5 w-3.5 text-amber-400" />
            Paste Text
          </button>

          <div className="inline-flex rounded-lg border border-slate-800 bg-slate-900 p-0.5">
            <button
              type="button"
              onClick={() => onChangeView('script')}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition cursor-pointer ${
                activeView === 'script'
                  ? 'bg-slate-800 text-amber-400 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              Script
            </button>
            <button
              type="button"
              onClick={() => onChangeView('booth')}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition cursor-pointer ${
                activeView === 'booth'
                  ? 'bg-slate-800 text-amber-400 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Sliders className="h-3.5 w-3.5" />
              Sound Booth
            </button>
            <button
              type="button"
              onClick={() => onChangeView('master')}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition cursor-pointer ${
                activeView === 'master'
                  ? 'bg-slate-800 text-amber-400 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <ClipboardList className="h-3.5 w-3.5" />
              Master Cue Sheet
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5">
            <Volume2 className="h-3.5 w-3.5 text-amber-400" />
            <span className="text-[11px] text-slate-400">Master</span>
            <input
              type="range"
              min="0"
              max="1"
              step="0.02"
              value={masterVolume}
              onChange={(e) => onMasterVolumeChange(parseFloat(e.target.value))}
              className="w-16 sm:w-20"
              aria-label="Master volume"
            />
            <span className="w-8 text-right text-[11px] font-mono text-slate-200">
              {Math.round(masterVolume * 100)}%
            </span>
          </div>

          <button
            type="button"
            onClick={onFadeOutAll}
            disabled={activePlayingCount === 0}
            className="inline-flex items-center gap-1 rounded-lg border border-rose-500/40 bg-rose-500/10 px-2.5 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/20 disabled:opacity-40 transition cursor-pointer"
            title="Smoothly fade out all playing audio cues (Esc)"
          >
            Fade All ({activePlayingCount})
          </button>

          <button
            type="button"
            onClick={onExportJson}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-900 p-1.5 text-slate-300 hover:border-slate-600 hover:text-white transition cursor-pointer"
            title="Export cue sheet & script JSON"
          >
            <Download className="h-3.5 w-3.5" />
          </button>

          <input
            ref={jsonInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleJsonChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => jsonInputRef.current?.click()}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-900 p-1.5 text-slate-300 hover:border-slate-600 hover:text-white transition cursor-pointer"
            title="Import saved JSON project"
          >
            <Upload className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={onResetSample}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-900 p-1.5 text-slate-400 hover:border-rose-500/40 hover:text-rose-300 transition cursor-pointer"
            title="Start a blank script (keeps saved library)"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="flex w-full flex-wrap items-center gap-2 border-t border-slate-800/70 pt-2 text-[11px]">
          <span className="text-slate-500 uppercase tracking-wider font-semibold mr-1">
            Audio Routing:
          </span>

          <label className="flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-2 py-1 text-slate-300">
            <Speaker className="h-3.5 w-3.5 text-amber-400 shrink-0" />
            <span className="text-slate-400">Main PA</span>
            <select
              value={mainDeviceId}
              onChange={(e) => onMainDeviceChange?.(e.target.value)}
              className="bg-transparent text-slate-200 focus:outline-none max-w-[180px] truncate cursor-pointer"
              title="Theater Speakers / Mixer Output"
            >
              <option value="default" className="bg-slate-900">
                System Default Speaker
              </option>
              {outputDevices.map((d) => (
                <option key={d.deviceId} value={d.deviceId} className="bg-slate-900">
                  {d.label || `Speaker (${d.deviceId.slice(0, 6)})`}
                </option>
              ))}
            </select>
          </label>

          <label className="flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-2 py-1 text-slate-300">
            <Headphones className="h-3.5 w-3.5 text-cyan-400 shrink-0" />
            <span className="text-slate-400">Headphones (PFL)</span>
            <select
              value={pflDeviceId}
              onChange={(e) => onPflDeviceChange?.(e.target.value)}
              className="bg-transparent text-cyan-200 focus:outline-none max-w-[180px] truncate cursor-pointer"
              title="Wired or Bluetooth Headphones for cue preview"
            >
              <option value="" className="bg-slate-900">
                Select Headphones...
              </option>
              {outputDevices.map((d) => (
                <option key={d.deviceId} value={d.deviceId} className="bg-slate-900">
                  {d.label || `Headphones (${d.deviceId.slice(0, 6)})`}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            onClick={onRefreshDevices}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-900 px-2 py-1 text-slate-400 hover:border-slate-600 hover:text-slate-200 transition cursor-pointer"
            title="Refresh connected speakers & Bluetooth headphones"
          >
            <RefreshCw className="h-3 w-3" />
            Refresh
          </button>
        </div>
      </div>
    </header>
  );
}