import { useState, useRef, useEffect } from 'react';
import { useWorkOrders, type WoListItem } from '../../hooks/useWorkOrders.js';

interface Props {
  value: string;
  onChange: (id: string, wo: WoListItem | null) => void;
  placeholder?: string;
  statusFilter?: string;
  initialLabel?: string;
}

/**
 * Searchable WO picker — shows debounced dropdown of matching work orders.
 * Use `value` for the current WO UUID and `onChange` to receive updates.
 */
export function WoSearchBox({
  value,
  onChange,
  placeholder = 'ค้นหา WO, ทะเบียน, ลูกค้า...',
  statusFilter,
  initialLabel = '',
}: Props) {
  const [query,         setQuery]         = useState('');
  const [open,          setOpen]          = useState(false);
  const [selectedLabel, setSelectedLabel] = useState(initialLabel);
  const [debounced,     setDebounced]     = useState('');
  const ref = useRef<HTMLDivElement>(null);

  // Reset label when value cleared externally
  useEffect(() => { if (!value) setSelectedLabel(''); }, [value]);

  // Debounce 300 ms
  useEffect(() => {
    const t = setTimeout(() => setDebounced(query), 300);
    return () => clearTimeout(t);
  }, [query]);

  const { data, isFetching } = useWorkOrders({
    search: debounced || undefined,
    status: statusFilter,
    limit: 12,
  });
  const results = data?.items ?? [];

  // Close on outside click
  useEffect(() => {
    function onDown(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);

  const handleSelect = (wo: WoListItem) => {
    const label = `${wo.wo_number} · ${wo.plate} · ${wo.vehicle_brand} ${wo.vehicle_model}`;
    setSelectedLabel(label);
    setQuery('');
    setOpen(false);
    onChange(wo.id, wo);
  };

  const handleClear = () => {
    setSelectedLabel('');
    setQuery('');
    setOpen(true);
    onChange('', null);
  };

  return (
    <div ref={ref} className="relative">
      {selectedLabel && !open ? (
        /* Selected state */
        <div className="flex items-center gap-2 border border-smat-green bg-smat-green-lt rounded-[8px] px-3 py-2 min-h-[38px]">
          <span className="text-[12px] font-semibold text-smat-green flex-1 truncate">{selectedLabel}</span>
          <button type="button" onClick={handleClear}
            className="flex-shrink-0 text-smat-text3 hover:text-smat-red text-[14px] leading-none">✕</button>
        </div>
      ) : (
        /* Search input */
        <div className="relative">
          <input
            value={query}
            onChange={e => { setQuery(e.target.value); setOpen(true); }}
            onFocus={() => setOpen(true)}
            placeholder={placeholder}
            className="w-full border border-smat-border2 rounded-[8px] pl-8 pr-3 py-2 text-[12px] outline-none focus:border-smat-green"
          />
          <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-smat-text3 text-[13px] pointer-events-none">🔍</span>
          {isFetching && (
            <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-smat-text3 text-[10px]">...</span>
          )}
        </div>
      )}

      {/* Dropdown */}
      {open && !selectedLabel && (
        <div className="absolute z-30 left-0 right-0 top-full mt-1 bg-white border border-smat-border2 rounded-[8px] shadow-smat-md max-h-56 overflow-y-auto">
          {results.length === 0 ? (
            <div className="px-3 py-4 text-[12px] text-smat-text3 text-center">
              {isFetching ? 'กำลังค้นหา...' : 'ไม่พบ Work Order'}
            </div>
          ) : results.map(wo => (
            <button key={wo.id} type="button" onClick={() => handleSelect(wo)}
              className="w-full text-left px-3 py-2.5 hover:bg-smat-bg border-b border-smat-border last:border-0 transition-colors">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[12px] font-bold text-smat-blue">{wo.wo_number}</span>
                <span className="text-[10px] text-smat-text3 shrink-0">{wo.status}</span>
              </div>
              <div className="text-[11px] text-smat-text font-semibold mt-0.5">{wo.plate} · {wo.vehicle_brand} {wo.vehicle_model}</div>
              {wo.customer_name && (
                <div className="text-[10px] text-smat-text3">{wo.customer_name}</div>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
