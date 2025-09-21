import { ProjectState } from "../hooks/useProjectPersistence";

interface CustomWindow extends Window {
  showDirectoryPicker(): Promise<FileSystemDirectoryHandle>;
}

interface CustomFileSystemDirectoryHandle extends FileSystemDirectoryHandle {
  queryPermission(descriptor?: { mode: 'read' | 'readwrite' }): Promise<PermissionState>;
  requestPermission(descriptor?: { mode: 'read' | 'readwrite' }): Promise<PermissionState>;
}

const DB_NAME = 'gemini-console-db';
const HANDLE_STORE_NAME = 'file-system-handles';
const PROJECT_STORE_NAME = 'project-state';
const HANDLE_KEY = 'project-dir-handle';
const PROJECT_KEY = 'current-project';
const DB_VERSION = 2; 

let db: IDBDatabase;
let dbPromise: Promise<IDBDatabase> | null = null;


// --- Helper Functions ---
const dataURLToBlob = (dataURL: string): Blob => {
    const arr = dataURL.split(',');
    const mime = arr[0].match(/:(.*?);/)?.[1];
    const bstr = atob(arr[1]);
    let n = bstr.length;
    const u8arr = new Uint8Array(n);
    while (n--) {
        u8arr[n] = bstr.charCodeAt(n);
    }
    return new Blob([u8arr], { type: mime });
};

const blobToDataURL = (blob: Blob): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
    });
};

const sanitizeFilename = (name: string) => {
    return name.replace(/[^a-z0-9_.-]/gi, '_').substring(0, 50);
}

// --- IndexedDB ---
// FIX: The `getDb` function has been made more robust by caching the connection promise. This prevents race conditions where multiple parts of the app (especially in React StrictMode) try to open the database at the same time, which can cause the connection to hang and the app to get stuck on the loading screen.
function getDb(): Promise<IDBDatabase> {
    if (db) {
        return Promise.resolve(db);
    }
    if (dbPromise) {
        return dbPromise;
    }

    dbPromise = new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, DB_VERSION);
        
        // FIX: Add an `onblocked` handler. If another tab has the DB open, this prevents
        // the app from hanging indefinitely on the loading screen by rejecting the promise.
        request.onblocked = () => {
            dbPromise = null; // Allow retries
            reject(new Error("IndexedDB is blocked. Please close other tabs with this app open."));
        };

        request.onerror = () => {
            dbPromise = null; // Allow retries on failure
            reject(request.error);
        };

        request.onsuccess = () => {
            db = request.result;
            resolve(db);
        };

        request.onupgradeneeded = (event) => {
            const dbInstance = request.result;
            if (!dbInstance.objectStoreNames.contains(HANDLE_STORE_NAME)) {
                dbInstance.createObjectStore(HANDLE_STORE_NAME);
            }
            if (!dbInstance.objectStoreNames.contains(PROJECT_STORE_NAME)) {
                dbInstance.createObjectStore(PROJECT_STORE_NAME);
            }
        };
    });

    return dbPromise;
}

async function setHandle(handle: FileSystemDirectoryHandle) {
    const db = await getDb();
    return new Promise<void>((resolve, reject) => {
        const tx = db.transaction(HANDLE_STORE_NAME, 'readwrite');
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
        tx.objectStore(HANDLE_STORE_NAME).put(handle, HANDLE_KEY);
    });
}

async function getHandle(): Promise<FileSystemDirectoryHandle | undefined> {
    const db = await getDb();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(HANDLE_STORE_NAME, 'readonly');
        tx.onerror = () => reject(tx.error);
        const request = tx.objectStore(HANDLE_STORE_NAME).get(HANDLE_KEY);
        request.onsuccess = () => resolve(request.result);
    });
}

export async function saveProjectToIndexedDB(project: ProjectState): Promise<void> {
    const db = await getDb();
    return new Promise<void>((resolve, reject) => {
        const tx = db.transaction(PROJECT_STORE_NAME, 'readwrite');
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
        tx.objectStore(PROJECT_STORE_NAME).put(project, PROJECT_KEY);
    });
}

export async function loadProjectFromIndexedDB(): Promise<ProjectState | null> {
    const db = await getDb();
    return new Promise<ProjectState | null>((resolve, reject) => {
        const tx = db.transaction(PROJECT_STORE_NAME, 'readonly');
        tx.onerror = () => reject(tx.error);
        const request = tx.objectStore(PROJECT_STORE_NAME).get(PROJECT_KEY);
        request.onsuccess = () => resolve(request.result || null);
    });
}

// --- File System Access API ---

async function verifyPermission(dirHandle: FileSystemDirectoryHandle): Promise<boolean> {
    const options = { mode: 'readwrite' as const };
    if ((await (dirHandle as CustomFileSystemDirectoryHandle).queryPermission(options)) === 'granted') {
        return true;
    }
    if ((await (dirHandle as CustomFileSystemDirectoryHandle).requestPermission(options)) === 'granted') {
        return true;
    }
    return false;
}

export async function selectAndStoreDirectoryHandle(): Promise<FileSystemDirectoryHandle | null> {
    try {
        const handle = await (window as unknown as CustomWindow).showDirectoryPicker();
        await setHandle(handle);
        return handle;
    } catch (error) {
        console.log('Directory selection cancelled or failed:', error);
        return null;
    }
}

export async function getStoredDirectoryHandle(): Promise<FileSystemDirectoryHandle | null> {
    const handle = await getHandle();
    if (handle) {
        if (await verifyPermission(handle)) {
            return handle;
        }
    }
    return null;
}

async function writeFile(dirHandle: FileSystemDirectoryHandle, path: string, content: string | Blob) {
    const fileHandle = await dirHandle.getFileHandle(path, { create: true });
    const writable = await fileHandle.createWritable();
    await writable.write(content);
    await writable.close();
}

async function readFile(dirHandle: FileSystemDirectoryHandle, path: string): Promise<string> {
    const fileHandle = await dirHandle.getFileHandle(path);
    const file = await fileHandle.getFile();
    return file.text();
}

async function readFileAsBlob(dirHandle: FileSystemDirectoryHandle, path: string): Promise<Blob> {
    const fileHandle = await dirHandle.getFileHandle(path);
    return await fileHandle.getFile();
}

// --- Main Save/Load Logic ---

/**
 * Traverses the project state, saves data URLs as files, and replaces them with paths.
 */
async function extractAndSaveImages(project: ProjectState, imagesDirHandle: FileSystemDirectoryHandle): Promise<ProjectState> {
    const projectClone = JSON.parse(JSON.stringify(project));
    const imagePromises: Promise<void>[] = [];
    let imageCounter = 0;

    // A generic walker to find image URLs
    const walk = (obj: any, pathPrefix: string) => {
        if (!obj || typeof obj !== 'object') return;

        for (const key in obj) {
            if (Object.prototype.hasOwnProperty.call(obj, key)) {
                const value = obj[key];
                if (typeof value === 'string' && value.startsWith('data:image')) {
                    const filename = `${pathPrefix}_${sanitizeFilename(key)}_${sanitizeFilename(obj.title || obj.name || obj.id || imageCounter++)}.png`;
                    const relativePath = `images/${filename}`;
                    
                    const promise = (async () => {
                        const blob = dataURLToBlob(value);
                        await writeFile(imagesDirHandle, filename, blob);
                        obj[key] = relativePath;
                    })();
                    imagePromises.push(promise);
                } else if (key === 'content' && obj.type === 'image' && typeof value === 'string' && value.startsWith('data:image')) {
                    // Special case for studioAssets
                    const filename = `studio_asset_${sanitizeFilename(obj.id || imageCounter++)}.png`;
                    const relativePath = `images/${filename}`;

                     const promise = (async () => {
                        const blob = dataURLToBlob(value);
                        await writeFile(imagesDirHandle, filename, blob);
                        obj[key] = relativePath;
                    })();
                    imagePromises.push(promise);
                } else {
                    walk(value, `${pathPrefix}_${key}`);
                }
            }
        }
    };
    
    walk(projectClone, 'project');
    await Promise.all(imagePromises);
    return projectClone;
}

/**
 * Traverses the project state, finds relative image paths, and loads them as data URLs.
 */
async function loadAndEmbedImages(project: ProjectState, imagesDirHandle: FileSystemDirectoryHandle): Promise<ProjectState> {
    const imagePromises: Promise<void>[] = [];

    const walk = (obj: any) => {
        if (!obj || typeof obj !== 'object') return;

        for (const key in obj) {
            if (Object.prototype.hasOwnProperty.call(obj, key)) {
                const value = obj[key];
                 if (typeof value === 'string' && value.startsWith('images/')) {
                    const promise = (async () => {
                        try {
                            const filename = value.substring('images/'.length);
                            const blob = await readFileAsBlob(imagesDirHandle, filename);
                            obj[key] = await blobToDataURL(blob);
                        } catch (e) {
                            console.warn(`Could not load image at path: ${value}. It might have been deleted.`, e);
                            obj[key] = null; // Set to null if file is missing
                        }
                    })();
                    imagePromises.push(promise);
                } else {
                    walk(value);
                }
            }
        }
    };

    walk(project);
    await Promise.all(imagePromises);
    return project;
}


export async function saveProjectToDirectory(dirHandle: FileSystemDirectoryHandle, project: ProjectState): Promise<void> {
    const imagesDirHandle = await dirHandle.getDirectoryHandle('images', { create: true });
    const projectWithImagePaths = await extractAndSaveImages(project, imagesDirHandle);
    await writeFile(dirHandle, 'project.json', JSON.stringify(projectWithImagePaths, null, 2));
}

export async function loadProjectFromDirectory(dirHandle: FileSystemDirectoryHandle): Promise<ProjectState | null> {
    try {
        const projectJson = await readFile(dirHandle, 'project.json');
        let loadedProject = JSON.parse(projectJson) as ProjectState;

        if (!Array.isArray(loadedProject.tasks)) {
            loadedProject.tasks = [];
        }

        const imagesDirHandle = await dirHandle.getDirectoryHandle('images', { create: true });
        loadedProject = await loadAndEmbedImages(loadedProject, imagesDirHandle);
        
        return loadedProject;
    } catch (error) {
        console.log("Could not load project.json, starting fresh.", error);
        return null;
    }
}
