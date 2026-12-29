export interface StorageAdapter {
  get<T>(key: string, fallback: T): T;
  set<T>(key: string, value: T): void;
  remove(key: string): void;
  getRemote<T>(key: string): Promise<T | null>;
  setRemote<T>(key: string, value: T): Promise<boolean>;
  patchRemote(payload: Record<string, unknown>): Promise<boolean>;
}

const LOCAL_ONLY_KEYS = new Set(['session']);

class HybridStorageAdapter implements StorageAdapter {
  private prefix = 'champa_infantiles_v1_';

  get<T>(key: string, fallback: T): T {
    try {
      const raw = window.localStorage.getItem(this.prefix + key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw) as T;
      if (Array.isArray(fallback) && !Array.isArray(parsed)) {
        return fallback;
      }
      return parsed;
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

    if (!LOCAL_ONLY_KEYS.has(key)) {
      this.setRemote(key, value);
    }
  }

  remove(key: string): void {
    try {
      window.localStorage.removeItem(this.prefix + key);
    } catch (err) {
      console.error('Storage remove error:', err);
    }
  }

  async getRemote<T>(key: string): Promise<T | null> {
    try {
      const res = await fetch(`/api/store?key=${encodeURIComponent(key)}`, {
        cache: 'no-store',
      });
      if (!res.ok) return null;
      const data = (await res.json()) as { value: T | null };
      if (data.value !== null && data.value !== undefined) {
        window.localStorage.setItem(this.prefix + key, JSON.stringify(data.value));
        return data.value;
      }
      return null;
    } catch {
      return null;
    }
  }

  async setRemote<T>(key: string, value: T): Promise<boolean> {
    try {
      const res = await fetch('/api/store', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ key, value }),
      });
      return res.ok;
    } catch (err) {
      console.error('Remote sync write error:', err);
      return false;
    }
  }

  async patchRemote(payload: Record<string, unknown>): Promise<boolean> {
    try {
      const res = await fetch('/api/store', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payload),
      });
      return res.ok;
    } catch (err) {
      console.error('Remote patch error:', err);
      return false;
    }
  }
}

export const storageAdapter: StorageAdapter = new HybridStorageAdapter();
