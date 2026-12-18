import { get, set, del, keys } from 'idb-keyval';

const PROJECT_STORAGE_KEY = 'natyasound_project_v1';
const AUDIO_PREFIX = 'natyasound_audio_';

export function saveProjectToLocalStorage(projectData) {
  try {
    localStorage.setItem(PROJECT_STORAGE_KEY, JSON.stringify(projectData));
  } catch (err) {
    console.warn('LocalStorage save warning:', err);
  }
}

export function loadProjectFromLocalStorage() {
  try {
    const raw = localStorage.getItem(PROJECT_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch (err) {
    console.warn('LocalStorage load warning:', err);
    return null;
  }
}

export function clearProjectLocalStorage() {
  try {
    localStorage.removeItem(PROJECT_STORAGE_KEY);
  } catch {
    // ignore
  }
}

export async function saveAudioFileForCue(cueId, file) {
  const arrayBuffer = await file.arrayBuffer();
  const audioKey = `${AUDIO_PREFIX}${cueId}`;
  await set(audioKey, {
    name: file.name,
    type: file.type || 'audio/mpeg',
    size: file.size,
    buffer: arrayBuffer,
    updatedAt: Date.now(),
  });
  return {
    fileName: file.name,
    fileType: file.type || 'audio/mpeg',
    hasUploadedAudio: true,
  };
}

export async function getAudioBufferForCue(cueId) {
  const audioKey = `${AUDIO_PREFIX}${cueId}`;
  const record = await get(audioKey);
  if (!record || !record.buffer) return null;
  return record.buffer;
}

export async function deleteAudioFileForCue(cueId) {
  const audioKey = `${AUDIO_PREFIX}${cueId}`;
  await del(audioKey);
}

export async function clearAllAudioFiles() {
  const allKeys = await keys();
  const audioKeys = allKeys.filter((k) => typeof k === 'string' && k.startsWith(AUDIO_PREFIX));
  await Promise.all(audioKeys.map((k) => del(k)));
}