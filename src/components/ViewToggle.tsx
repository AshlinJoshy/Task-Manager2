import type { ViewMode } from '../types';

interface ViewToggleProps {
  view: ViewMode;
  onChange: (v: ViewMode) => void;
}

export default function ViewToggle({ view, onChange }: ViewToggleProps) {
  return (
    <div className="inline-flex bg-gray-100 rounded-lg p-0.5">
      <button
        onClick={() => onChange('week')}
        className={`flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-md transition ${
          view === 'week'
            ? 'bg-white text-gray-800 shadow-sm'
            : 'text-gray-500 hover:text-gray-700'
        }`}
      >
        <span>📅</span> Week
      </button>
      <button
        onClick={() => onChange('list')}
        className={`flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-md transition ${
          view === 'list'
            ? 'bg-white text-gray-800 shadow-sm'
            : 'text-gray-500 hover:text-gray-700'
        }`}
      >
        <span>☰</span> List
      </button>
    </div>
  );
}
