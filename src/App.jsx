import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import MasterCueSheetView from './components/MasterCueSheetView';
import {
  Plus,
  FileText,
  FileUp,
  X,
  Sparkles,
  AlertCircle,
  Play,
  SkipForward,
  TrendingDown,
} from 'lucide-react';
import HeaderBar from './components/HeaderBar';
import ScriptSidebar from './components/ScriptSidebar';
import ScriptLineItem from './components/ScriptLineItem';
import CueCard from './components/CueCard';
import CueModal from './components/CueModal';
import SoundBoothView from './components/SoundBoothView';
import { audioEngine } from './audio/WebAudioEngine';
import { parseScriptPdf, parseRawScriptText } from './utils/pdfParser';
import {
  saveProjectToLocalStorage,
  loadProjectFromLocalStorage,
  clearProjectLocalStorage,
  saveAudioFileForCue,
  getAudioBufferForCue,
  deleteAudioFileForCue,
  clearAllAudioFiles,
} from './utils/storage';

export default function App() {
  const savedProject = loadProjectFromLocalStorage();
  const emptyPdfInputRef = useRef(null);

  const [projectTitle, setProjectTitle] = useState(
    savedProject?.projectTitle || 'Untitled Drama Script'
  );
  const [scriptLines, setScriptLines] = useState(
    Array.isArray(savedProject?.scriptLines) ? savedProject.scriptLines : []
  );
  const [cues, setCues] = useState(
    Array.isArray(savedProject?.cues) ? savedProject.cues : []
  );
  const [showHeader, setShowHeader] = useState(
  savedProject?.showHeader || {
    production: savedProject?.projectTitle || '',
    scriptVersion: '',
    director: '',
    operator: '',
    playbackSource: '',
  }
);
const [masterCues, setMasterCues] = useState(
  Array.isArray(savedProject?.masterCues) ? savedProject.masterCues : []
);
  const [masterVolume, setMasterVolume] = useState(
    typeof savedProject?.masterVolume === 'number' ? savedProject.masterVolume : 0.85
  );

  const [activeView, setActiveView] = useState('script');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCharacter, setSelectedCharacter] = useState('');

  const [activePlayingIds, setActivePlayingIds] = useState([]);
  const [nextCueIndex, setNextCueIndex] = useState(0);
  const [meterLevel, setMeterLevel] = useState(0);
  const [isAuditioningModal, setIsAuditioningModal] = useState(false);

  const [isParsingPdf, setIsParsingPdf] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const [cueModalOpen, setCueModalOpen] = useState(false);
  const [editingCue, setEditingCue] = useState(null);
  const [targetAfterLineIndex, setTargetAfterLineIndex] = useState(0);

  const [pasteModalOpen, setPasteModalOpen] = useState(false);
  const [rawScriptInput, setRawScriptInput] = useState('');

  const [newLineText, setNewLineText] = useState('');
  const [newLineCharacter, setNewLineCharacter] = useState('');
  const [newLineType, setNewLineType] = useState('dialogue');

  const orderedCues = useMemo(
    () => [...cues].sort((a, b) => a.afterLineIndex - b.afterLineIndex),
    [cues]
  );

  const safeNextCueIndex =
    orderedCues.length > 0 ? nextCueIndex % orderedCues.length : 0;
  const nextCue = orderedCues[safeNextCueIndex] || null;

  useEffect(() => {
    const unsubscribe = audioEngine.subscribe((playingIds) => {
      setActivePlayingIds(playingIds);
    });
    audioEngine.setMasterVolume(masterVolume);

    let rafId = 0;
    const tickMeter = () => {
      setMeterLevel(audioEngine.getMasterLevel());
      rafId = requestAnimationFrame(tickMeter);
    };
    rafId = requestAnimationFrame(tickMeter);

    return () => {
      cancelAnimationFrame(rafId);
      unsubscribe();
      audioEngine.stopAll();
    };
  }, []);

  useEffect(() => {
  saveProjectToLocalStorage({
    projectTitle,
    scriptLines,
    cues,
    masterVolume,
    showHeader,
    masterCues,
  });
}, [projectTitle, scriptLines, cues, masterVolume, showHeader, masterCues]);

const handleAddMasterCue = (row) => setMasterCues((prev) => [...prev, row]);
const handleUpdateMasterCue = (id, updated) =>
  setMasterCues((prev) => prev.map((r) => (r.id === id ? { ...r, ...updated } : r)));
const handleDeleteMasterCue = (id) =>
  setMasterCues((prev) => prev.filter((r) => r.id !== id));
  const showBanner = (msg, isError = false) => {
    if (isError) {
      setErrorMessage(msg);
      setStatusMessage('');
    } else {
      setStatusMessage(msg);
      setErrorMessage('');
    }
    setTimeout(() => {
      setStatusMessage('');
      setErrorMessage('');
    }, 4500);
  };

  const handleMasterVolumeChange = (val) => {
    setMasterVolume(val);
    audioEngine.setMasterVolume(val);
  };

  const handleUploadPdf = async (file) => {
    setIsParsingPdf(true);
    setErrorMessage('');
    try {
      const parsed = await parseScriptPdf(file);
      if (!parsed.length) {
        showBanner(
          'No selectable text found in this PDF. Try "Paste Text" or add lines manually.',
          true
        );
        return;
      }
      audioEngine.stopAll();
      setScriptLines(parsed);
      setCues([]);
      setNextCueIndex(0);
      setProjectTitle(file.name.replace(/\.pdf$/i, ''));
      showBanner(`Loaded ${parsed.length} script lines from "${file.name}".`);
    } catch (err) {
      console.error(err);
      showBanner('Could not parse PDF file. Ensure it is a valid text-based PDF.', true);
    } finally {
      setIsParsingPdf(false);
    }
  };

  const handleApplyPastedScript = (e) => {
    e.preventDefault();
    const parsed = parseRawScriptText(rawScriptInput);
    if (!parsed.length) {
      showBanner('Please paste at least one line of script text.', true);
      return;
    }
    audioEngine.stopAll();
    setScriptLines(parsed);
    setCues([]);
    setNextCueIndex(0);
    setRawScriptInput('');
    setPasteModalOpen(false);
    showBanner(`Imported ${parsed.length} lines into the script editor.`);
  };

  const handleUpdateLine = (lineId, updatedFields) => {
    setScriptLines((prev) =>
      prev.map((ln) => (ln.id === lineId ? { ...ln, ...updatedFields } : ln))
    );
  };

  const handleDeleteLine = (lineId) => {
    const idxToRemove = scriptLines.findIndex((ln) => ln.id === lineId);
    if (idxToRemove === -1) return;

    setScriptLines((prev) => prev.filter((ln) => ln.id !== lineId));

    setCues((prev) =>
      prev.map((c) => {
        if (c.afterLineIndex > idxToRemove) {
          return { ...c, afterLineIndex: Math.max(0, c.afterLineIndex - 1) };
        }
        if (c.afterLineIndex === idxToRemove) {
          return { ...c, afterLineIndex: Math.max(0, idxToRemove - 1) };
        }
        return c;
      })
    );
  };

  const handleAddNewLine = (e) => {
    e.preventDefault();
    const trimmed = newLineText.trim();
    if (!trimmed) return;

    const lineObj = {
      id: `line_custom_${Date.now()}`,
      page: 1,
      type: newLineType,
      character: newLineType === 'dialogue' ? newLineCharacter.trim() : '',
      text: trimmed,
    };

    setScriptLines((prev) => [...prev, lineObj]);
    setNewLineText('');
    setNewLineCharacter('');
  };

  const openNewCueModal = (afterIdx) => {
    setEditingCue(null);
    setTargetAfterLineIndex(afterIdx);
    setIsAuditioningModal(false);
    setCueModalOpen(true);
  };

  const openEditCueModal = (cue) => {
    setEditingCue(cue);
    setTargetAfterLineIndex(cue.afterLineIndex);
    setIsAuditioningModal(false);
    setCueModalOpen(true);
  };

  const handleSaveCue = async (cueData, pendingAudioFile) => {
    let finalCue = { ...cueData };

    if (pendingAudioFile) {
      try {
        const meta = await saveAudioFileForCue(cueData.id, pendingAudioFile);
        finalCue = {
          ...finalCue,
          sound: { ...finalCue.sound, ...meta },
        };
      } catch (err) {
        console.error('Audio storage error:', err);
        showBanner('Cue saved, but audio file could not be stored in browser.', true);
      }
    }

    setCues((prev) => {
      const exists = prev.some((c) => c.id === finalCue.id);
      if (exists) {
        return prev.map((c) => (c.id === finalCue.id ? finalCue : c));
      }
      return [...prev, finalCue];
    });

    if (audioEngine.isPlaying(finalCue.id)) {
      audioEngine.updateLiveParams(finalCue.id, finalCue.sound);
    }

    showBanner(`Saved cue "${finalCue.title}" after Line #${finalCue.afterLineIndex + 1}.`);
  };

  const handleDuplicateCue = (cue) => {
    const clone = {
      ...cue,
      id: `cue_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      title: `${cue.title} (Copy)`,
      sound: {
        ...cue.sound,
        hasUploadedAudio: false,
        fileName: '',
      },
      updatedAt: Date.now(),
    };
    setCues((prev) => [...prev, clone]);
    showBanner(`Duplicated "${cue.title}".`);
  };

  const handleDeleteCue = async (cueId) => {
    audioEngine.stopCue(cueId, 0.05);
    await deleteAudioFileForCue(cueId);
    setCues((prev) => prev.filter((c) => c.id !== cueId));
  };

  const syncNextCuePointer = useCallback(
    (cueId) => {
      const idx = orderedCues.findIndex((c) => c.id === cueId);
      if (idx !== -1 && orderedCues.length > 0) {
        setNextCueIndex((idx + 1) % orderedCues.length);
      }
    },
    [orderedCues]
  );

  const handlePlayCue = useCallback(
    async (cue) => {
      try {
        let audioData = null;
        if (cue.sound?.hasUploadedAudio) {
          audioData = await getAudioBufferForCue(cue.id);
        }
        syncNextCuePointer(cue.id);
        await audioEngine.playCue(cue, audioData);
      } catch (err) {
        console.error('Playback error:', err);
        showBanner(`Unable to play "${cue.title}".`, true);
      }
    },
    [syncNextCuePointer]
  );

  const handleCrossfadeCue = useCallback(
    async (cue) => {
      try {
        let audioData = null;
        if (cue.sound?.hasUploadedAudio) {
          audioData = await getAudioBufferForCue(cue.id);
        }
        syncNextCuePointer(cue.id);
        await audioEngine.crossfadeToCue(cue, audioData, 1.4);
      } catch (err) {
        console.error('Crossfade error:', err);
        showBanner(`Unable to crossfade to "${cue.title}".`, true);
      }
    },
    [syncNextCuePointer]
  );

  const handleStopCue = useCallback((cueId) => {
    audioEngine.stopCue(cueId, 0.05);
  }, []);

  const handleFadeOutCue = useCallback((cue) => {
    audioEngine.fadeOutCue(cue.id, Number(cue.sound?.fadeOut ?? 1.5));
  }, []);

  const handleToggleDuck = useCallback((cueId, ducked) => {
    audioEngine.setDuck(cueId, ducked);
  }, []);

  const handleAuditionInModal = async (draftCue, pendingAudioFile) => {
    try {
      let audioData = null;
      if (pendingAudioFile) {
        audioData = await pendingAudioFile.arrayBuffer();
      } else if (draftCue.sound?.hasUploadedAudio) {
        audioData = await getAudioBufferForCue(draftCue.id);
      }
      setIsAuditioningModal(true);
      await audioEngine.playCue(draftCue, audioData, { skipPreDelay: true });
    } catch (err) {
      console.error(err);
      setIsAuditioningModal(false);
    }
  };

  const handleStopModalAudition = () => {
    if (editingCue?.id) {
      audioEngine.stopCue(editingCue.id, 0.05);
    }
    audioEngine.stopCue('draft_preview', 0.05);
    setIsAuditioningModal(false);
  };

  const handleJumpToLine = (lineIndex) => {
    setActiveView('script');
    setTimeout(() => {
      const el = document.getElementById(`script-line-${lineIndex}`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 60);
  };

  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = e.target?.tagName?.toLowerCase();
      if (
        tag === 'input' ||
        tag === 'textarea' ||
        tag === 'select' ||
        cueModalOpen ||
        pasteModalOpen
      ) {
        return;
      }
      if (e.code === 'Escape') {
        audioEngine.fadeOutAll(1.2);
      } else if (e.code === 'KeyN' && orderedCues.length > 0) {
        e.preventDefault();
        setNextCueIndex((prev) => (prev + 1) % orderedCues.length);
      } else if (e.code === 'Space' && nextCue) {
        e.preventDefault();
        handlePlayCue(nextCue);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [cueModalOpen, pasteModalOpen, orderedCues.length, nextCue, handlePlayCue]);

  const handleExportJson = () => {
    const payload = {
      projectTitle,
      exportedAt: new Date().toISOString(),
      scriptLines,
      cues,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${projectTitle.replace(/[^a-zA-Z0-9_-]+/g, '_') || 'natyasound'}_cues.json`;
    a.click();
    URL.revokeObjectURL(url);
    showBanner('Exported script and sound cue sheet as JSON.');
  };

  const handleImportJson = async (file) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!Array.isArray(parsed.scriptLines)) {
        showBanner('Invalid project JSON format.', true);
        return;
      }
      audioEngine.stopAll();
      setProjectTitle(parsed.projectTitle || 'Untitled Drama Script');
      setScriptLines(parsed.scriptLines);
      setCues(Array.isArray(parsed.cues) ? parsed.cues : []);
      setNextCueIndex(0);
      showBanner(`Imported "${parsed.projectTitle || file.name}".`);
    } catch (err) {
      console.error(err);
      showBanner('Failed to read JSON project file.', true);
    }
  };

  const handleClearProject = async () => {
    audioEngine.stopAll();
    clearProjectLocalStorage();
    await clearAllAudioFiles();
    setProjectTitle('Untitled Drama Script');
    setScriptLines([]);
    setCues([]);
    setNextCueIndex(0);
    setSearchQuery('');
    setSelectedCharacter('');
    showBanner('Cleared project. Ready for a fresh script.');
  };

  const cuesByLineIndex = useMemo(() => {
    return cues.reduce((acc, cue) => {
      const idx = Number(cue.afterLineIndex) || 0;
      if (!acc[idx]) acc[idx] = [];
      acc[idx].push(cue);
      return acc;
    }, {});
  }, [cues]);

  const visibleLineIndices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return scriptLines
      .map((line, index) => ({ line, index }))
      .filter(({ line, index }) => {
        const matchesChar =
          !selectedCharacter ||
          line.type === 'scene' ||
          line.character?.trim() === selectedCharacter;
        if (!matchesChar) return false;
        if (!q) return true;
        const lineMatch =
          line.text.toLowerCase().includes(q) ||
          (line.character || '').toLowerCase().includes(q);
        const cueMatch = (cuesByLineIndex[index] || []).some(
          (c) =>
            c.title.toLowerCase().includes(q) ||
            c.category.toLowerCase().includes(q) ||
            (c.notes || '').toLowerCase().includes(q)
        );
        return lineMatch || cueMatch;
      })
      .map(({ index }) => index);
  }, [scriptLines, searchQuery, selectedCharacter, cuesByLineIndex]);

  return (
    <div className="min-h-screen bg-[#07090f] text-slate-100 pb-24">
      <HeaderBar
        projectTitle={projectTitle}
        onChangeTitle={setProjectTitle}
        onUploadPdf={handleUploadPdf}
        isParsingPdf={isParsingPdf}
        activeView={activeView}
        onChangeView={setActiveView}
        masterVolume={masterVolume}
        onMasterVolumeChange={handleMasterVolumeChange}
        onFadeOutAll={() => audioEngine.fadeOutAll(1.5)}
        onExportJson={handleExportJson}
        onImportJson={handleImportJson}
        onResetSample={handleClearProject}
        onOpenPasteModal={() => setPasteModalOpen(true)}
        onToggleSidebar={() => setIsSidebarOpen((v) => !v)}
        isSidebarOpen={isSidebarOpen}
        activePlayingCount={activePlayingIds.length}
        cueCount={cues.length}
      />

      {(statusMessage || errorMessage) && (
        <div className="mx-auto max-w-7xl px-4 pt-3 no-print">
          {errorMessage ? (
            <div className="flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-950/40 px-4 py-2.5 text-xs text-rose-200">
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
              <span>{errorMessage}</span>
            </div>
          ) : (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-950/35 px-4 py-2.5 text-xs text-emerald-200">
              <Sparkles className="h-4 w-4 shrink-0 text-emerald-400" />
              <span>{statusMessage}</span>
            </div>
          )}
        </div>
      )}
      
      {activeView === 'master' ? (
  <MasterCueSheetView
    showHeader={showHeader}
    onUpdateShowHeader={setShowHeader}
    masterCues={masterCues}
    onAddMasterCue={handleAddMasterCue}
    onUpdateMasterCue={handleUpdateMasterCue}
    onDeleteMasterCue={handleDeleteMasterCue}
  />
) : activeView === 'booth' ? (
        <SoundBoothView
          projectTitle={projectTitle}
          scriptLines={scriptLines}
          cues={cues}
          activePlayingIds={activePlayingIds}
          nextCueId={nextCue?.id}
          onPlayCue={handlePlayCue}
          onCrossfadeCue={handleCrossfadeCue}
          onStopCue={handleStopCue}
          onFadeOutCue={handleFadeOutCue}
          onEditCue={openEditCueModal}
          onDeleteCue={handleDeleteCue}
        />
      ) : (
        <div
          className={`mx-auto max-w-7xl px-4 py-6 grid gap-6 ${
            isSidebarOpen ? 'lg:grid-cols-[270px_minmax(0,1fr)]' : 'grid-cols-1'
          }`}
        >
          {isSidebarOpen && (
            <ScriptSidebar
              scriptLines={scriptLines}
              cues={cues}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              selectedCharacter={selectedCharacter}
              onSelectCharacter={setSelectedCharacter}
              onJumpToLine={handleJumpToLine}
              onPlayCue={handlePlayCue}
              activePlayingIds={activePlayingIds}
              nextCueId={nextCue?.id}
            />
          )}

          <main className="space-y-3 min-w-0">
            {scriptLines.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-700 bg-slate-900/50 p-10 text-center space-y-4">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-400">
                  <FileUp className="h-6 w-6" />
                </div>
                <div className="space-y-1">
                  <h2 className="text-base font-bold text-slate-100">
                    Start a Fresh Drama Script
                  </h2>
                  <p className="text-xs text-slate-400 max-w-md mx-auto">
                    Upload a PDF script (Marathi / Devanagari or English), paste raw text, or add
                    your first line below to begin placing music and ambience cues.
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  <input
                    ref={emptyPdfInputRef}
                    type="file"
                    accept="application/pdf,.pdf"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) {
                        handleUploadPdf(f);
                        e.target.value = '';
                      }
                    }}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => emptyPdfInputRef.current?.click()}
                    disabled={isParsingPdf}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400 cursor-pointer"
                  >
                    <FileUp className="h-4 w-4" />
                    {isParsingPdf ? 'Reading PDF...' : 'Upload Script PDF'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPasteModalOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-xs font-semibold text-slate-200 hover:border-slate-500 cursor-pointer"
                  >
                    <FileText className="h-4 w-4 text-amber-400" />
                    Paste Script Text
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-800/90 bg-slate-900/60 px-4 py-3 text-xs text-slate-400 no-print">
                  <span>
                    Edit any line inline or click{' '}
                    <strong className="text-amber-300">+ Add Music / Ambience Cue</strong> between
                    lines.
                  </span>
                  <span className="font-mono text-[11px] text-slate-500">
                    {visibleLineIndices.length}/{scriptLines.length} lines • {cues.length} cues
                  </span>
                </div>

                <div className="space-y-1">
                  {visibleLineIndices.map((index) => {
                    const line = scriptLines[index];
                    const lineCues = cuesByLineIndex[index] || [];
                    return (
                      <div key={line.id} id={`script-line-${index}`} className="scroll-mt-24">
                        <ScriptLineItem
                          line={line}
                          lineIndex={index}
                          onUpdateLine={handleUpdateLine}
                          onDeleteLine={handleDeleteLine}
                          onAddCueAfterLine={openNewCueModal}
                        />

                        {lineCues.map((cue) => (
                          <div key={cue.id} className="pl-2 sm:pl-6">
                            <CueCard
                              cue={cue}
                              isPlaying={activePlayingIds.includes(cue.id)}
                              isNextCue={cue.id === nextCue?.id}
                              hasOtherPlaying={activePlayingIds.length > 0}
                              onPlayCue={handlePlayCue}
                              onCrossfadeCue={handleCrossfadeCue}
                              onStopCue={handleStopCue}
                              onFadeOutCue={handleFadeOutCue}
                              onToggleDuck={handleToggleDuck}
                              onDuplicateCue={handleDuplicateCue}
                              onEditCue={openEditCueModal}
                              onDeleteCue={handleDeleteCue}
                            />
                          </div>
                        ))}
                      </div>
                    );
                  })}
                </div>
              </>
            )}

            <form
              onSubmit={handleAddNewLine}
              className="mt-6 rounded-2xl border border-slate-800 bg-slate-900/70 p-4 space-y-3 no-print"
            >
              <div className="text-xs font-semibold uppercase tracking-wider text-amber-400">
                Add New Script Line at End
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                <select
                  value={newLineType}
                  onChange={(e) => setNewLineType(e.target.value)}
                  className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-200 focus:border-amber-500 focus:outline-none"
                >
                  <option value="dialogue">Dialogue / संवाद</option>
                  <option value="direction">Stage Direction</option>
                  <option value="scene">Scene / दृश्य</option>
                </select>

                {newLineType === 'dialogue' && (
                  <input
                    type="text"
                    value={newLineCharacter}
                    onChange={(e) => setNewLineCharacter(e.target.value)}
                    placeholder="Character name (optional)"
                    className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-amber-200 placeholder:text-slate-600 focus:border-amber-500 focus:outline-none"
                  />
                )}

                <input
                  type="text"
                  value={newLineText}
                  onChange={(e) => setNewLineText(e.target.value)}
                  placeholder="Type dialogue or stage direction..."
                  className={`${
                    newLineType === 'dialogue' ? 'sm:col-span-2' : 'sm:col-span-3'
                  } rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs sm:text-sm text-slate-100 placeholder:text-slate-600 focus:border-amber-500 focus:outline-none`}
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 border border-slate-700 px-3.5 py-1.5 text-xs font-semibold text-amber-300 hover:border-amber-500/60 hover:bg-slate-700 transition cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Line
                </button>
              </div>
            </form>
          </main>
        </div>
      )}

      {/* Floating Active Booth Dock */}
      <div className="fixed bottom-0 inset-x-0 z-30 border-t border-slate-800/90 bg-[#07090f]/95 backdrop-blur-md no-print">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2.5">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-24 sm:w-32 h-2 rounded-full bg-slate-800 overflow-hidden shrink-0">
              <div
                className="h-full bg-gradient-to-r from-emerald-400 via-amber-400 to-rose-400 transition-all duration-75"
                style={{ width: `${Math.round(meterLevel * 100)}%` }}
              />
            </div>
            <div className="min-w-0 text-xs">
              <span className="text-slate-400 mr-1.5">Next Cue:</span>
              {nextCue ? (
                <button
                  type="button"
                  onClick={() => handleJumpToLine(nextCue.afterLineIndex)}
                  className="font-semibold text-amber-300 hover:underline truncate cursor-pointer"
                >
                  Q-{String(safeNextCueIndex + 1).padStart(2, '0')} {nextCue.title}
                </button>
              ) : (
                <span className="text-slate-500">None</span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {nextCue && (
              <button
                type="button"
                onClick={() => handlePlayCue(nextCue)}
                className="inline-flex items-center gap-1 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-emerald-400 cursor-pointer"
              >
                <Play className="h-3.5 w-3.5" /> Go Next
              </button>
            )}
            {orderedCues.length > 1 && (
              <button
                type="button"
                onClick={() => setNextCueIndex((prev) => (prev + 1) % orderedCues.length)}
                className="rounded-lg border border-slate-700 bg-slate-900 p-1.5 text-slate-300 hover:text-amber-300 cursor-pointer"
                title="Advance Next Cue pointer (N)"
              >
                <SkipForward className="h-3.5 w-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={() => audioEngine.fadeOutAll(1.5)}
              disabled={activePlayingIds.length === 0}
              className="inline-flex items-center gap-1 rounded-lg border border-rose-500/40 bg-rose-500/10 px-2.5 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/20 disabled:opacity-40 cursor-pointer"
              title="Fade out all active cues (Esc)"
            >
              <TrendingDown className="h-3.5 w-3.5" /> Fade All
            </button>
          </div>
        </div>
      </div>

      {cueModalOpen && (
        <CueModal
          isOpen={cueModalOpen}
          onClose={() => setCueModalOpen(false)}
          initialCue={editingCue}
          afterLineIndex={targetAfterLineIndex}
          scriptLines={scriptLines}
          onSaveCue={handleSaveCue}
          onAuditionCue={handleAuditionInModal}
          onStopAudition={handleStopModalAudition}
          isAuditioning={isAuditioningModal}
        />
      )}

      {pasteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-xl rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-800 bg-slate-950 px-5 py-3.5">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-amber-400" />
                <h2 className="text-sm font-bold text-slate-100">
                  Paste Drama Script Text (Marathi / English)
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setPasteModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleApplyPastedScript} className="p-5 space-y-4">
              <p className="text-xs text-slate-400">
                Paste script lines below. Lines formatted like{' '}
                <code className="text-amber-300">Character: dialogue</code> or{' '}
                <code className="text-amber-300">पात्र : संवाद</code> are detected automatically.
              </p>
              <textarea
                rows={10}
                value={rawScriptInput}
                onChange={(e) => setRawScriptInput(e.target.value)}
                placeholder={'SCENE 1\nACTOR A: Line one...\n[Stage direction]'}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-sm text-slate-100 placeholder:text-slate-600 focus:border-amber-500 focus:outline-none"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPasteModalOpen(false)}
                  className="rounded-lg border border-slate-700 px-4 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400 cursor-pointer"
                >
                  Load Into Script
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}