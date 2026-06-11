import type { Filters, FilterPriority, FilterCategory, FilterStatus } from '../types';

interface FilterBarProps {
  filters: Filters;
  onFiltersChange: (f: Filters) => void;
  totalCount: number;
  filteredCount: number;
}

type Chip<T extends string> = { label: string; value: T };

const PRIORITY_CHIPS: Chip<FilterPriority>[] = [
  { label: 'All', value: 'all' },
  { label: '🔴 High', value: 'high' },
  { label: '🟡 Medium', value: 'medium' },
  { label: '🟢 Low', value: 'low' },
];

const CATEGORY_CHIPS: Chip<FilterCategory>[] = [
  { label: 'All', value: 'all' },
  { label: 'Short', value: 'short' },
  { label: 'Long', value: 'long' },
];

const STATUS_CHIPS: Chip<FilterStatus>[] = [
  { label: 'Active', value: 'active' },
  { label: 'Completed', value: 'completed' },
  { label: 'All', value: 'all' },
];

function ChipGroup<T extends string>({
  chips,
  value,
  onChange,
}: {
  chips: Chip<T>[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex gap-1">
      {chips.map(c => (
        <button
          key={c.value}
          onClick={() => onChange(c.value)}
          className={`px-2.5 py-1 rounded-full text-xs font-medium transition whitespace-nowrap ${
            value === c.value
              ? 'bg-blue-500 text-white'
              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
          }`}
        >
          {c.label}
        </button>
      ))}
    </div>
  );
}

export default function FilterBar({ filters, onFiltersChange, totalCount, filteredCount }: FilterBarProps) {
  const hasActiveFilters =
    filters.priority !== 'all' ||
    filters.category !== 'all' ||
    filters.status !== 'active';

  return (
    <div className="flex flex-wrap items-center gap-3 px-6 py-3 bg-white border-b border-gray-100">
      <div className="flex items-center gap-1.5 text-sm text-gray-500">
        <span className="font-medium text-gray-700">{filteredCount}</span>
        {filteredCount !== totalCount && <span className="text-gray-300">/ {totalCount}</span>}
        <span>task{filteredCount !== 1 ? 's' : ''}</span>
      </div>

      <div className="w-px h-4 bg-gray-200" />

      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-gray-400 font-medium">Status:</span>
        <ChipGroup
          chips={STATUS_CHIPS}
          value={filters.status}
          onChange={v => onFiltersChange({ ...filters, status: v })}
        />
      </div>

      <div className="w-px h-4 bg-gray-200" />

      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-gray-400 font-medium">Priority:</span>
        <ChipGroup
          chips={PRIORITY_CHIPS}
          value={filters.priority}
          onChange={v => onFiltersChange({ ...filters, priority: v })}
        />
      </div>

      <div className="w-px h-4 bg-gray-200" />

      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-gray-400 font-medium">Type:</span>
        <ChipGroup
          chips={CATEGORY_CHIPS}
          value={filters.category}
          onChange={v => onFiltersChange({ ...filters, category: v })}
        />
      </div>

      {hasActiveFilters && (
        <button
          onClick={() => onFiltersChange({ ...filters, priority: 'all', category: 'all', status: 'active' })}
          className="ml-auto text-xs text-gray-400 hover:text-gray-600 underline"
        >Clear filters</button>
      )}
    </div>
  );
}
