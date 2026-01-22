import { useState } from 'react';

interface JsonEditorProps {
  value: unknown;
  onChange: (value: unknown, isValid: boolean) => void;
  placeholder?: string;
}

export function JsonEditor({ value, onChange, placeholder }: JsonEditorProps) {
  const [text, setText] = useState(() => 
    value !== undefined ? JSON.stringify(value, null, 2) : '{}'
  );
  const [isValid, setIsValid] = useState(true);

  const handleChange = (newText: string) => {
    setText(newText);
    try {
      const parsed = JSON.parse(newText);
      setIsValid(true);
      onChange(parsed, true);
    } catch {
      setIsValid(false);
      onChange(null, false);
    }
  };

  return (
    <div className="relative">
      <textarea
        value={text}
        onChange={(e) => handleChange(e.target.value)}
        placeholder={placeholder || '{\n  "key": "value"\n}'}
        className={`w-full h-48 p-4 font-mono text-sm rounded-lg border-2 transition-colors resize-none focus:outline-none ${
          isValid
            ? 'border-neutral-200 focus:border-neutral-400 bg-white'
            : 'border-red-300 focus:border-red-400 bg-red-50'
        }`}
        spellCheck={false}
      />
      {!isValid && (
        <span className="absolute bottom-3 right-3 text-xs text-red-500 font-medium">
          Invalid JSON
        </span>
      )}
    </div>
  );
}