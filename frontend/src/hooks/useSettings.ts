import { useState, useCallback } from 'react';
import { Settings, PaginatedResponse } from '../types';

const API_BASE = '/api';

export function useSettings() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchSettings = useCallback(async (page = 1, pageSize = 10): Promise<PaginatedResponse | null> => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/settings?page=${page}&page_size=${pageSize}`);
      if (!res.ok) throw new Error('Failed to fetch settings');
      return await res.json();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unknown error');
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const createSettings = useCallback(async (data: unknown): Promise<Settings | null> => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/settings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data }),
      });
      if (!res.ok) throw new Error('Failed to create settings');
      return await res.json();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unknown error');
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const updateSettings = useCallback(async (uid: string, data: unknown): Promise<Settings | null> => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/settings/${uid}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data }),
      });
      if (!res.ok) throw new Error('Failed to update settings');
      return await res.json();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unknown error');
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const deleteSettings = useCallback(async (uid: string): Promise<boolean> => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/settings/${uid}`, { method: 'DELETE' });
      if (!res.ok && res.status !== 204) throw new Error('Failed to delete settings');
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unknown error');
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  return { loading, error, fetchSettings, createSettings, updateSettings, deleteSettings };
}
