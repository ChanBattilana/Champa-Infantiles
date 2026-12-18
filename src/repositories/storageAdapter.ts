export interface StorageAdapter {
  get<T>(key: string, fallback: T): T;
  set<T>(key: string, value: T): void;
  remove(key: string): void;
}

class LocalStorageAdapter implements StorageAdapter {
  private prefix = 'champa_infantiles_v1_';

  get<T>(key: string, fallback: T): T {
    try {
      const raw = window.localStorage.getItem(this.prefix + key);
      if (!raw) return fallback;
      return JSON.parse(raw) as T;
    } catch {
      return fallback;
    }
  }

  set<T>(key: string, value: T): void {
    try {
      window.localStorage.setItem(this.prefix + key, JSON.stringify(value));
    } catch (err) {
      console.error('Storage write error:', err);
    }
  }

  remove(key: string): void {
    try {
      window.localStorage.removeItem(this.prefix + key);
    } catch (err) {
      console.error('Storage remove error:', err);
    }
  }
}

export const storageAdapter: StorageAdapter = new LocalStorageAdapter();
