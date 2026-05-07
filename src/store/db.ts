import { openDB, type DBSchema, type IDBPDatabase } from 'idb';

export type DocType = 'ml' | 'cs' | 'math' | 'lecture';

export interface DocRecord {
  id: string;
  title: string;
  content: string;
  type: DocType;
  typeLocked: boolean;
  createdAt: number;
  updatedAt: number;
  lastOpenedAt: number;
}

interface StudyPDFDB extends DBSchema {
  docs: {
    key: string;
    value: DocRecord;
    indexes: {
      byUpdatedAt: number;
      byLastOpenedAt: number;
    };
  };
}

const DB_NAME = 'studypdf';
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase<StudyPDFDB>> | null = null;

export function getDB(): Promise<IDBPDatabase<StudyPDFDB>> {
  if (!dbPromise) {
    dbPromise = openDB<StudyPDFDB>(DB_NAME, DB_VERSION, {
      upgrade(db, oldVersion) {
        // v0 → v1: create docs store with two indexes.
        if (oldVersion < 1) {
          const store = db.createObjectStore('docs', { keyPath: 'id' });
          store.createIndex('byUpdatedAt', 'updatedAt');
          store.createIndex('byLastOpenedAt', 'lastOpenedAt');
        }
        // Future migrations: add more `if (oldVersion < N)` blocks here.
      },
      blocked() {
        console.warn('IndexedDB upgrade blocked by another open connection.');
      },
      blocking() {
        console.warn('Another tab is upgrading IndexedDB; closing this connection.');
      },
    });
  }
  return dbPromise;
}
