import { initializeApp } from 'firebase/app';
import { getFirestore, doc, setDoc, onSnapshot } from 'firebase/firestore';
import { DEFAULT_CHAT_THREADS } from '../data';

// Firebase Config from firebase-applet-config.json
const firebaseConfig = {
  projectId: "eminent-contact-spsvl",
  appId: "1:261558303770:web:d6d5fcde5e17664edce5a3",
  apiKey: "AIzaSyBWiUUxEkdjZQDc9YQMONOSnaAfRxbFJHs",
  authDomain: "eminent-contact-spsvl.firebaseapp.com",
  storageBucket: "eminent-contact-spsvl.firebasestorage.app",
  messagingSenderId: "261558303770"
};

const app = initializeApp(firebaseConfig);

// Use custom firestore database id specified in the config
export const db = getFirestore(app, "ai-studio-uisnap-3e033307-5b60-452c-8f51-accdb822b430");

// Helper to check if two values are equal by comparing their JSON strings
const isJsonEqual = (a: any, b: any) => {
  try {
    return JSON.stringify(a) === JSON.stringify(b);
  } catch {
    return false;
  }
};

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: null,
      email: null,
      emailVerified: null,
      isAnonymous: null,
      tenantId: null,
      providerInfo: []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Generic Real-time synchronizer for a specific document and localStorage key
export function setupDocumentSync<T>(
  docName: string,
  storageKey: string,
  defaultValue: T,
  extractData: (docData: any) => T,
  wrapData: (value: T) => any
) {
  const docRef = doc(db, 'family_hub', docName);
  const fullPath = `family_hub/${docName}`;
  let lastRemoteValue: T | null = null;
  let hasReceivedSnapshot = false;
  let unsubscribeFn: (() => void) | null = null;

  // 1. Subscribe to Firestore updates
  const subscribe = () => {
    if (unsubscribeFn) {
      return unsubscribeFn;
    }

    unsubscribeFn = onSnapshot(docRef, (snapshot) => {
      hasReceivedSnapshot = true;
      if (snapshot.exists()) {
        const remoteValue = extractData(snapshot.data());
        lastRemoteValue = remoteValue;
        const localRaw = localStorage.getItem(storageKey);
        let localValue: T | null = null;

        if (localRaw) {
          try {
            localValue = JSON.parse(localRaw);
          } catch {
            // ignore
          }
        }

        if (!isJsonEqual(remoteValue, localValue)) {
          localStorage.setItem(storageKey, JSON.stringify(remoteValue));
          // Dispatch custom event to notify React components to reload state
          window.dispatchEvent(new Event('family_db_sync'));
          window.dispatchEvent(new Event('storage'));
          if (storageKey === 'family_members_list') {
            window.dispatchEvent(new Event('family_members_updated'));
          }
        }
      } else {
        // Document does not exist in Firestore yet (e.g. first run).
        // Let's seed it with our local value or default value.
        const localRaw = localStorage.getItem(storageKey);
        let localValue = defaultValue;
        if (localRaw) {
          try {
            localValue = JSON.parse(localRaw);
          } catch {
            // ignore
          }
        }
        lastRemoteValue = localValue;
        setDoc(docRef, wrapData(localValue)).catch((err) => {
          handleFirestoreError(err, OperationType.WRITE, fullPath);
        });
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, fullPath);
    });

    return unsubscribeFn;
  };

  const unsubscribe = () => {
    if (unsubscribeFn) {
      unsubscribeFn();
      unsubscribeFn = null;
    }
  };

  // Start the initial subscription
  subscribe();

  // 2. Function to write local updates to Firestore
  const updateRemote = async (newValue: T) => {
    if (!hasReceivedSnapshot) {
      // Skip updates if the initial database state has not been loaded yet.
      // This prevents on-mount useEffect hooks from overwriting newer remote data with stale local state.
      return;
    }
    if (lastRemoteValue !== null && isJsonEqual(newValue, lastRemoteValue)) {
      // Skip redundant remote updates if the data matches the last received database state
      return;
    }
    try {
      lastRemoteValue = newValue;
      await setDoc(docRef, wrapData(newValue));
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, fullPath);
    }
  };

  return { subscribe, unsubscribe, updateRemote };
}

// Instantiate synchronizers for each shared slice of state
export const membersSync = setupDocumentSync<any[]>(
  'members',
  'family_members_list',
  [],
  (data) => data.list || [],
  (list) => ({ list })
);

export const ancestorsSync = setupDocumentSync<any[]>(
  'ancestors',
  'family_ancestors_list',
  [],
  (data) => data.list || [],
  (list) => ({ list })
);

export const gallerySync = setupDocumentSync<any[]>(
  'gallery',
  'family_gallery',
  [],
  (data) => data.list || [],
  (list) => ({ list })
);

export const messagesSync = setupDocumentSync<Record<string, any[]>>(
  'messages',
  'family_chat_threads',
  DEFAULT_CHAT_THREADS,
  (data) => data.threads || {},
  (threads) => ({ threads })
);

export const eventsSync = setupDocumentSync<any[]>(
  'events',
  'family_events',
  [],
  (data) => data.list || [],
  (list) => ({ list })
);

export const feedSync = setupDocumentSync<any[]>(
  'feed',
  'family_feed',
  [],
  (data) => data.list || [],
  (list) => ({ list })
);

export const settingsNameSync = setupDocumentSync<string>(
  'settings_name',
  'family_settings_name',
  'Nimmagadda',
  (data) => data.familyName || 'Nimmagadda',
  (familyName) => ({ familyName })
);

// Unified initializer that starts all Firestore real-time listeners
export function initFirebaseSync() {
  console.log('Initializing Real-time Firestore Synchronization...');
  
  // Re-subscribe all if they were unsubscribed
  membersSync.subscribe();
  ancestorsSync.subscribe();
  gallerySync.subscribe();
  messagesSync.subscribe();
  eventsSync.subscribe();
  feedSync.subscribe();
  settingsNameSync.subscribe();

  return () => {
    membersSync.unsubscribe();
    ancestorsSync.unsubscribe();
    gallerySync.unsubscribe();
    messagesSync.unsubscribe();
    eventsSync.unsubscribe();
    feedSync.unsubscribe();
    settingsNameSync.unsubscribe();
  };
}

// Trigger snapshot refresh for Firestore rules deployment

