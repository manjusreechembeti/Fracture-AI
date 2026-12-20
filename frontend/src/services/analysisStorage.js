/**
 * FractureAI - IndexedDB Analysis Persistence & Safe Migration Layer
 *
 * Stores full completed X-ray analysis records (including preview data URLs
 * and Grad-CAM PNG heatmaps/overlays) in IndexedDB (`fracture_ai_db`).
 * Keeps localStorage limited to small metadata summaries only (no large base64).
 */

export const DB_NAME = "fracture_ai_db";
export const DB_VERSION = 1;
export const STORE_NAME = "analyses";
export const LEGACY_STORAGE_KEY = "fracture_ai_analyses";
export const META_STORAGE_KEY = "fracture_ai_analyses_meta";
export const CLEARED_FLAG_KEY = "fracture_ai_cleared";
const MAX_META_RECORDS = 50;

let _memoryAnalyses = null;
let _initPromise = null;
let _lastStorageError = null;

function getIndexedDbApi() {
  if (typeof globalThis !== "undefined" && globalThis.indexedDB) {
    return globalThis.indexedDB;
  }
  return null;
}

function getLocalStorageApi() {
  try {
    if (typeof globalThis !== "undefined" && globalThis.localStorage) {
      return globalThis.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

export function isDataUrl(value) {
  return typeof value === "string" && value.startsWith("data:");
}

export function stripHeavyMediaForMeta(record) {
  if (!record || typeof record !== "object") return record;
  const { _persistenceError, ...rest } = record;
  const rawGradcam = rest.gradcam || {};

  return {
    ...rest,
    imageUrl: isDataUrl(rest.imageUrl) ? null : rest.imageUrl || null,
    hasStoredImage: Boolean(rest.imageUrl),
    gradcam: {
      available: Boolean(rawGradcam.available),
      method: rawGradcam.method || "Grad-CAM",
      targetLayer: rawGradcam.targetLayer || "features.norm5",
      targetClass: rawGradcam.targetClass || null,
      heatmapDataUrl: isDataUrl(rawGradcam.heatmapDataUrl)
        ? null
        : rawGradcam.heatmapDataUrl || null,
      overlayDataUrl: isDataUrl(rawGradcam.overlayDataUrl)
        ? null
        : rawGradcam.overlayDataUrl || null,
      hasStoredGradcam: Boolean(rawGradcam.heatmapDataUrl || rawGradcam.overlayDataUrl),
      explanation: rawGradcam.explanation || null,
      error: rawGradcam.error || null,
    },
  };
}

function sortRecordsNewestFirst(records) {
  return [...records].sort((a, b) => {
    const ta = Date.parse(a?.date || 0) || 0;
    const tb = Date.parse(b?.date || 0) || 0;
    return tb - ta;
  });
}

function mergeIntoMemory(record) {
  const clean = { ...record };
  const current = Array.isArray(_memoryAnalyses) ? _memoryAnalyses : [];
  const idx = current.findIndex((item) => item.id === clean.id);
  _memoryAnalyses =
    idx >= 0
      ? current.map((item, i) => (i === idx ? { ...item, ...clean } : item))
      : [clean, ...current];
  return clean;
}

function readJsonFromLocalStorage(key) {
  const ls = getLocalStorageApi();
  if (!ls) return null;
  try {
    const raw = ls.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function writeMetadataCache(records) {
  const ls = getLocalStorageApi();
  if (!ls) return;
  try {
    const compact = (records || []).slice(0, MAX_META_RECORDS).map(stripHeavyMediaForMeta);
    ls.setItem(META_STORAGE_KEY, JSON.stringify(compact));
  } catch (err) {
    console.warn("Could not update lightweight metadata cache:", err);
  }
}

function openDatabase() {
  return new Promise((resolve, reject) => {
    const idb = getIndexedDbApi();
    if (!idb) {
      reject(new Error("IndexedDB is not supported in this browser environment."));
      return;
    }

    let req;
    try {
      req = idb.open(DB_NAME, DB_VERSION);
    } catch (err) {
      reject(err);
      return;
    }

    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: "id" });
        store.createIndex("by_date", "date", { unique: false });
      }
    };

    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error("Failed to open IndexedDB database."));
    req.onblocked = () =>
      reject(new Error("IndexedDB open was blocked by another open browser tab."));
  });
}

function idbGetAll(db) {
  return new Promise((resolve, reject) => {
    try {
      const tx = db.transaction(STORE_NAME, "readonly");
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
      req.onerror = () => reject(req.error || new Error("Failed to read analyses from IndexedDB."));
    } catch (err) {
      reject(err);
    }
  });
}

function idbGetById(db, id) {
  return new Promise((resolve, reject) => {
    try {
      const tx = db.transaction(STORE_NAME, "readonly");
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(id);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error || new Error("Failed to fetch analysis from IndexedDB."));
    } catch (err) {
      reject(err);
    }
  });
}

function idbPutBatch(db, records) {
  return new Promise((resolve, reject) => {
    if (!records || records.length === 0) {
      resolve();
      return;
    }
    try {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      for (const rec of records) {
        const { _persistenceError, ...storable } = rec;
        store.put(storable);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error("IndexedDB write transaction failed."));
      tx.onabort = () => reject(tx.error || new Error("IndexedDB write transaction aborted."));
    } catch (err) {
      reject(err);
    }
  });
}

function idbDelete(db, id) {
  return new Promise((resolve, reject) => {
    try {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error("IndexedDB delete transaction failed."));
      tx.onabort = () => reject(tx.error || new Error("IndexedDB delete transaction aborted."));
    } catch (err) {
      reject(err);
    }
  });
}

function idbClear(db) {
  return new Promise((resolve, reject) => {
    try {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error("IndexedDB clear transaction failed."));
      tx.onabort = () => reject(tx.error || new Error("IndexedDB clear transaction aborted."));
    } catch (err) {
      reject(err);
    }
  });
}

function closeDbQuietly(db) {
  try {
    if (db && typeof db.close === "function") db.close();
  } catch {
    // Ignore close errors
  }
}

export async function initAnalysisStorage(seedRecords = []) {
  if (_initPromise) return _initPromise;

  _initPromise = (async () => {
    const ls = getLocalStorageApi();
    const legacyRecords = readJsonFromLocalStorage(LEGACY_STORAGE_KEY);
    const metaRecords = readJsonFromLocalStorage(META_STORAGE_KEY);
    const isCleared = ls ? ls.getItem(CLEARED_FLAG_KEY) === "true" : false;

    let db = null;
    try {
      db = await openDatabase();
      let idbRecords = await idbGetAll(db);
      const idbIds = new Set(idbRecords.map((r) => r.id));

      const toMigrate = [];
      if (Array.isArray(legacyRecords) && legacyRecords.length > 0) {
        for (const rec of legacyRecords) {
          if (rec && rec.id && !idbIds.has(rec.id)) {
            toMigrate.push(rec);
            idbIds.add(rec.id);
          }
        }
      }

      if (idbRecords.length === 0 && toMigrate.length === 0 && !isCleared && seedRecords.length > 0) {
        for (const seed of seedRecords) {
          if (seed && seed.id && !idbIds.has(seed.id)) {
            toMigrate.push(seed);
            idbIds.add(seed.id);
          }
        }
      }

      if (toMigrate.length > 0) {
        await idbPutBatch(db, toMigrate);
        const verified = await idbGetAll(db);
        const verifiedIds = new Set(verified.map((r) => r.id));
        const allMigrated = toMigrate.every((r) => verifiedIds.has(r.id));
        if (!allMigrated) {
          throw new Error("IndexedDB migration verification failed.");
        }
        idbRecords = verified;
      }

      const sorted = sortRecordsNewestFirst(idbRecords);
      _memoryAnalyses = sorted;
      _lastStorageError = null;

      // Only remove legacy localStorage records after IndexedDB migration is verified
      if (ls && legacyRecords) {
        writeMetadataCache(sorted);
        ls.removeItem(LEGACY_STORAGE_KEY);
      } else if (ls && sorted.length > 0 && !metaRecords) {
        writeMetadataCache(sorted);
      }

      return sorted;
    } catch (err) {
      _lastStorageError = err?.message || "IndexedDB unavailable.";
      console.warn("IndexedDB initialization warning:", err);
      const fallbackList = sortRecordsNewestFirst(
        legacyRecords || metaRecords || (isCleared ? [] : seedRecords)
      );
      _memoryAnalyses = fallbackList;
      return fallbackList;
    } finally {
      closeDbQuietly(db);
    }
  })();

  return _initPromise;
}

export async function getAllAnalysesAsync(seedRecords = []) {
  const initialized = await initAnalysisStorage(seedRecords);
  let db = null;
  try {
    db = await openDatabase();
    const idbRecords = await idbGetAll(db);
    const idbMap = new Map(idbRecords.map((r) => [r.id, r]));

    // Preserve any in-memory unsaved session records (if IndexedDB save previously failed)
    const combined = [...idbRecords];
    for (const mem of _memoryAnalyses || []) {
      if (mem && mem.id && !idbMap.has(mem.id)) {
        combined.push(mem);
      }
    }
    const sorted = sortRecordsNewestFirst(combined);
    _memoryAnalyses = sorted;
    return sorted;
  } catch {
    return Array.isArray(_memoryAnalyses) ? _memoryAnalyses : initialized;
  } finally {
    closeDbQuietly(db);
  }
}

export async function getAnalysisByIdAsync(id, seedRecords = []) {
  if (!id) return null;
  await initAnalysisStorage(seedRecords);

  // Check in-memory first if a session-only fallback record has _persistenceError or newest state
  const memMatch = (_memoryAnalyses || []).find((r) => r.id === id);

  let db = null;
  try {
    db = await openDatabase();
    const idbMatch = await idbGetById(db, id);
    if (idbMatch) {
      mergeIntoMemory(idbMatch);
      return idbMatch;
    }
  } catch {
    // Fallback to in-memory or localStorage below
  } finally {
    closeDbQuietly(db);
  }

  return memMatch || null;
}

export async function saveAnalysisAsync(record, seedRecords = []) {
  if (!record || !record.id) {
    throw new Error("Cannot persist analysis without a valid study ID.");
  }

  await initAnalysisStorage(seedRecords);

  const ls = getLocalStorageApi();
  if (ls) {
    try {
      ls.removeItem(CLEARED_FLAG_KEY);
    } catch {
      // Ignore flag clear error
    }
  }

  // Always retain the full result in memory so it is never discarded on storage failure
  const cleanRecord = mergeIntoMemory(record);
  const { _persistenceError, ...storableRecord } = cleanRecord;

  let db = null;
  try {
    db = await openDatabase();
    await idbPutBatch(db, [storableRecord]);
    _lastStorageError = null;
    writeMetadataCache(_memoryAnalyses);
    return cleanRecord;
  } catch (err) {
    const reason = err?.message || "Browser storage quota exceeded or IndexedDB unavailable.";
    _lastStorageError = reason;
    writeMetadataCache(_memoryAnalyses);
    const wrapped = new Error(
      `Failed to save analysis to browser IndexedDB storage (${reason}). The result remains open in this session—download the PDF report before refreshing.`
    );
    wrapped.cause = err;
    throw wrapped;
  } finally {
    closeDbQuietly(db);
  }
}

export async function deleteAnalysisAsync(id, seedRecords = []) {
  if (!id) return;
  await initAnalysisStorage(seedRecords);
  _memoryAnalyses = (_memoryAnalyses || []).filter((r) => r.id !== id);

  let db = null;
  try {
    db = await openDatabase();
    await idbDelete(db, id);
    writeMetadataCache(_memoryAnalyses);
  } catch (err) {
    throw new Error(`Failed to delete study ${id} from IndexedDB: ${err?.message || err}`);
  } finally {
    closeDbQuietly(db);
  }
}

export async function resetAnalysesStorageAsync(seedRecords = []) {
  const ls = getLocalStorageApi();
  let db = null;
  try {
    db = await openDatabase();
    await idbClear(db);
    await idbPutBatch(db, seedRecords);
    const sorted = sortRecordsNewestFirst(seedRecords);
    _memoryAnalyses = sorted;
    _lastStorageError = null;
    _initPromise = Promise.resolve(sorted);

    if (ls) {
      ls.removeItem(CLEARED_FLAG_KEY);
      ls.removeItem(LEGACY_STORAGE_KEY);
      writeMetadataCache(sorted);
    }
    return sorted;
  } catch (err) {
    throw new Error(`Failed to restore sample studies in IndexedDB: ${err?.message || err}`);
  } finally {
    closeDbQuietly(db);
  }
}

export async function clearAnalysesStorageAsync() {
  const ls = getLocalStorageApi();
  let db = null;
  try {
    db = await openDatabase();
    await idbClear(db);
    _memoryAnalyses = [];
    _lastStorageError = null;
    _initPromise = Promise.resolve([]);

    if (ls) {
      ls.setItem(CLEARED_FLAG_KEY, "true");
      ls.removeItem(LEGACY_STORAGE_KEY);
      ls.removeItem(META_STORAGE_KEY);
    }
    return [];
  } catch (err) {
    throw new Error(`Failed to clear IndexedDB study storage: ${err?.message || err}`);
  } finally {
    closeDbQuietly(db);
  }
}

export function getStoredAnalysesSync(seedRecords = []) {
  if (Array.isArray(_memoryAnalyses)) {
    return _memoryAnalyses;
  }
  const ls = getLocalStorageApi();
  if (ls && ls.getItem(CLEARED_FLAG_KEY) === "true") {
    return [];
  }
  const legacy = readJsonFromLocalStorage(LEGACY_STORAGE_KEY);
  if (legacy) return sortRecordsNewestFirst(legacy);
  const meta = readJsonFromLocalStorage(META_STORAGE_KEY);
  if (meta) return sortRecordsNewestFirst(meta);
  return seedRecords;
}

export function getAnalysisByIdSync(id, seedRecords = []) {
  if (!id) return null;
  const all = getStoredAnalysesSync(seedRecords);
  return all.find((a) => a.id === id) || null;
}

export function getLastStorageError() {
  return _lastStorageError;
}

export function resetStorageRuntimeForTesting() {
  _memoryAnalyses = null;
  _initPromise = null;
  _lastStorageError = null;
}
