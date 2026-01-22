import { useState } from 'react';
import { Settings } from '../types';
import { JsonEditor } from './JsonEditor';

interface SettingsCardProps {
  settings: Settings;
  onUpdate: (uid: string, data: unknown) => Promise<void>;
  onDelete: (uid: string) => Promise<void>;
}

export function SettingsCard({ settings, onUpdate, onDelete }: SettingsCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState<unknown>(settings.data);
  const [isValid, setIsValid] = useState(true);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleSave = async () => {
    if (!isValid) return;
    await onUpdate(settings.uid, editData);
    setIsEditing(false);
  };

  const handleDelete = async () => {
    setIsDeleting(true);
    await onDelete(settings.uid);
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleString();
  };

  return (
    <div className={`bg-white rounded-xl border border-neutral-200 overflow-hidden transition-all ${isDeleting ? 'opacity-50 scale-95' : ''}`}>
      <div className="px-5 py-4 border-b border-neutral-100 flex items-center justify-between">
        <div>
          <code className="text-xs text-neutral-400 font-mono">{settings.uid}</code>
          <div className="text-xs text-neutral-400 mt-1">
            Updated {formatDate(settings.updated_at)}
          </div>
        </div>
        <div className="flex gap-2">
          {isEditing ? (
            <>
              <button
                onClick={() => { setIsEditing(false); setEditData(settings.data); }}
                className="px-3 py-1.5 text-sm text-neutral-600 hover:text-neutral-800 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={!isValid}
                className="px-3 py-1.5 text-sm bg-neutral-900 text-white rounded-lg hover:bg-neutral-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Save
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => setIsEditing(true)}
                className="px-3 py-1.5 text-sm text-neutral-600 hover:text-neutral-800 hover:bg-neutral-100 rounded-lg transition-colors"
              >
                Edit
              </button>
              <button
                onClick={handleDelete}
                className="px-3 py-1.5 text-sm text-red-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors"
              >
                Delete
              </button>
            </>
          )}
        </div>
      </div>
      <div className="p-5">
        {isEditing ? (
          <JsonEditor
            value={editData}
            onChange={(val, valid) => { setEditData(val); setIsValid(valid); }}
          />
        ) : (
          <pre className="text-sm font-mono text-neutral-700 bg-neutral-50 rounded-lg p-4 overflow-x-auto">
            {JSON.stringify(settings.data, null, 2)}
          </pre>
        )}
      </div>
    </div>
  );
}
