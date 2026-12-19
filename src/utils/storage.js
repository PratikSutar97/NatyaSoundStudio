import { get, set, del, keys } from 'idb-keyval';

const LEGACY_PROJECT_KEY = 'natyasound_project_v1';
const INDEX_KEY = 'natyasound_projects_index_v1';
const PROJECT_PREFIX = 'natyasound_project_';
const ACTIVE_ID_KEY = 'natyasound_active_project_id_v1';
const AUDIO_PREFIX = 'natyasound_audio_';

export function saveProjectToLocalStorage(payload) {
  try {
    localStorage.setItem(LEGACY_PROJECT_KEY, JSON.stringify(payload));
  } catch (err) {
    console.warn('Failed to save legacy project state:', err);
  }
}

export function loadProjectFromLocalStorage() {
  try {
    const raw = localStorage.getItem(LEGACY_PROJECT_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearProjectLocalStorage() {
  try {
    localStorage.removeItem(LEGACY_PROJECT_KEY);
  } catch {
    // ignore
  }
}

export function makeProjectId() {
  return `proj_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

export function listSavedProjects() {
  try {
    const raw = localStorage.getItem(INDEX_KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list)
      ? list.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))
      : [];
  } catch {
    return [];
  }
}

export function getActiveProjectId() {
  try {
    return localStorage.getItem(ACTIVE_ID_KEY) || '';
  } catch {
    return '';
  }
}

export function setActiveProjectId(projectId) {
  try {
    if (projectId) {
      localStorage.setItem(ACTIVE_ID_KEY, projectId);
    } else {
      localStorage.removeItem(ACTIVE_ID_KEY);
    }
  } catch {
    // ignore
  }
}

export function saveProjectToLibrary(projectId, payload) {
  const id = projectId || makeProjectId();
  const updatedAt = Date.now();
  const record = {
    id,
    projectTitle: payload.projectTitle || 'Untitled Drama Script',
    scriptLines: payload.scriptLines || [],
    cues: payload.cues || [],
    masterVolume: payload.masterVolume ?? 0.85,
    showHeader: payload.showHeader || {},
    masterCues: payload.masterCues || [],
    updatedAt,
  };

  try {
    localStorage.setItem(`${PROJECT_PREFIX}${id}`, JSON.stringify(record));
    const index = listSavedProjects().filter((item) => item.id !== id);
    index.unshift({
      id,
      title: record.projectTitle,
      lineCount: record.scriptLines.length,
      cueCount: record.cues.length,
      updatedAt,
    });
    localStorage.setItem(INDEX_KEY, JSON.stringify(index.slice(0, 50)));
    setActiveProjectId(id);
  } catch (err) {
    console.warn('Failed to save project to library:', err);
  }

  return record;
}

export function loadProjectFromLibrary(projectId) {
  if (!projectId) return null;
  try {
    const raw = localStorage.getItem(`${PROJECT_PREFIX}${projectId}`);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function deleteProjectFromLibrary(projectId) {
  if (!projectId) return;
  try {
    localStorage.removeItem(`${PROJECT_PREFIX}${projectId}`);
    const nextIndex = listSavedProjects().filter((item) => item.id !== projectId);
    localStorage.setItem(INDEX_KEY, JSON.stringify(nextIndex));
    if (getActiveProjectId() === projectId) {
      setActiveProjectId('');
    }
  } catch (err) {
    console.warn('Failed to delete project:', err);
  }
}

export async function saveAudioFileForCue(cueId, file) {
  const arrayBuffer = await file.arrayBuffer();
  await set(`${AUDIO_PREFIX}${cueId}`, {
    name: file.name,
    type: file.type,
    size: file.size,
    data: arrayBuffer,
  });
  return {
    hasUploadedAudio: true,
    fileName: file.name,
    fileSize: file.size,
  };
}

export async function getAudioBufferForCue(cueId) {
  const record = await get(`${AUDIO_PREFIX}${cueId}`);
  if (!record?.data) return null;
  return record.data.slice(0);
}

export async function deleteAudioFileForCue(cueId) {
  await del(`${AUDIO_PREFIX}${cueId}`);
}

export async function clearAllAudioFiles() {
  const allKeys = await keys();
  const audioKeys = allKeys.filter((k) => String(k).startsWith(AUDIO_PREFIX));
  await Promise.all(audioKeys.map((k) => del(k)));
}