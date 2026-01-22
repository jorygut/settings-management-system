import { useState } from 'react';
import { JsonEditor } from './JsonEditor';

interface CreateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (data: unknown) => Promise<void>;
}

export function CreateModal({ isOpen, onClose, onCreate }: CreateModalProps) {
  const [data, setData] = useState<unknown>({});
  const [isValid, setIsValid] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [editorKey, setEditorKey] = useState(0);

  if (!isOpen) return null;

  const handleCreate = async () => {
    if (!isValid) return;
    setIsCreating(true);
    await onCreate(data);
    setIsCreating(false);
    setData({});
    setEditorKey(k => k + 1);
    onClose();
  };

  const handleClose = () => {
    setData({});
    setIsValid(true);
    setEditorKey(k => k + 1);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={handleClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg mx-4 overflow-hidden">
        <div className="px-6 py-5 border-b border-neutral-100">
          <h2 className="text-lg font-semibold text-neutral-900">Create New Settings</h2>
          <p className="text-sm text-neutral-500 mt-1">Enter valid JSON data for your settings object</p>
        </div>
        <div className="p-6">
          <JsonEditor
            key={editorKey}
            value={data}
            onChange={(val, valid) => { setData(val); setIsValid(valid); }}
            placeholder='{\n  "example": "Enter your JSON here"\n}'
          />
        </div>
        <div className="px-6 py-4 bg-neutral-50 flex justify-end gap-3">
          <button
            onClick={handleClose}
            className="px-4 py-2 text-sm text-neutral-600 hover:text-neutral-800 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleCreate}
            disabled={!isValid || isCreating}
            className="px-4 py-2 text-sm bg-neutral-900 text-white rounded-lg hover:bg-neutral-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {isCreating ? 'Creating...' : 'Create'}
          </button>
        </div>
      </div>
    </div>
  );
}