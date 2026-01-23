import { useState, useEffect, useCallback } from 'react';
import { useSettings } from './hooks/useSettings';
import { PaginatedResponse } from './types';
import { SettingsCard } from './components/SettingsCard';
import { CreateModal } from './components/CreateModal';
import { Pagination } from './components/Pagination';

export default function App() {
  const [data, setData] = useState<PaginatedResponse | null>(null);
  const [page, setPage] = useState(1);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const { loading, error, fetchSettings, createSettings, updateSettings, deleteSettings } = useSettings();

  const loadSettings = useCallback(async () => {
    const result = await fetchSettings(page, 10);
    setData(result);
  }, [fetchSettings, page]);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const handleCreate = async (settingsData: unknown) => {
    await createSettings(settingsData);
    await loadSettings();
  };

  const handleUpdate = async (uid: string, settingsData: unknown) => {
    await updateSettings(uid, settingsData);
    await loadSettings();
  };

  const handleDelete = async (uid: string) => {
    await deleteSettings(uid);
    const result = await fetchSettings(page, 10);
    if (result && result.items.length === 0 && page > 1) {
      setPage(page - 1);
    } else {
      setData(result);
    }
  };

  return (
    <div className="min-h-screen bg-neutral-50">
      <header className="bg-white border-b border-neutral-200">
        <div className="max-w-4xl mx-auto px-6 py-6 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold text-neutral-900 tracking-tight">Settings Manager</h1>
            <p className="text-sm text-neutral-500 mt-0.5">Manage your JSON configuration objects</p>
          </div>
          <button
            onClick={() => setIsCreateOpen(true)}
            className="px-4 py-2 bg-neutral-900 text-white text-sm font-medium rounded-lg hover:bg-neutral-800 transition-colors"
          >
            New Settings
          </button>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-8">
        {error && (
          <div className="mb-6 px-4 py-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
            {error}
          </div>
        )}

        {loading && !data && (
          <div className="flex items-center justify-center py-20">
            <div className="w-6 h-6 border-2 border-neutral-300 border-t-neutral-600 rounded-full animate-spin" />
          </div>
        )}

        {data && data.items.length === 0 && (
          <div className="text-center py-20">
            <div className="text-neutral-400 mb-4">
              <svg className="w-16 h-16 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
              </svg>
            </div>
            <h3 className="text-lg font-medium text-neutral-700">No settings yet</h3>
            <p className="text-sm text-neutral-500 mt-1">Create your first settings object to get started</p>
            <button
              onClick={() => setIsCreateOpen(true)}
              className="mt-4 px-4 py-2 bg-neutral-900 text-white text-sm font-medium rounded-lg hover:bg-neutral-800 transition-colors"
            >
              Create Settings
            </button>
          </div>
        )}

        {data && data.items.length > 0 && (
          <>
            <div className="flex items-center justify-between mb-6">
              <span className="text-sm text-neutral-500">
                {data.total} {data.total === 1 ? 'object' : 'objects'}
              </span>
            </div>
            <div className="space-y-4">
              {data.items.map((settings) => (
                <SettingsCard
                  key={settings.uid}
                  settings={settings}
                  onUpdate={handleUpdate}
                  onDelete={handleDelete}
                />
              ))}
            </div>
            <Pagination
              page={data.page}
              totalPages={data.total_pages}
              onPageChange={setPage}
            />
          </>
        )}
      </main>

      <CreateModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onCreate={handleCreate}
      />
    </div>
  );
}