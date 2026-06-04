// ============================================================
// GNUPlot Scientific Studio - Origin-style Workbook
// Supports: click column header, right-click menu, column type assignment
// ============================================================
import React, { useState, useRef, useCallback, useEffect } from 'react';
import { useProjectStore } from '../store/projectStore';
import type { Dataset, ColumnType, DataColumn } from '../types';

const COLUMN_TYPES: ColumnType[] = [
  'X', 'Y', 'Z', 'XError', 'YError', 'ZError',
  'Label', 'Category', 'Weight', 'ColorMap', 'SizeMap', 'ShapeMap', 'Ignore'
];

const COL_TYPE_COLORS: Record<ColumnType, string> = {
  X: 'text-blue-400',
  Y: 'text-green-400',
  Z: 'text-purple-400',
  XError: 'text-blue-300',
  YError: 'text-yellow-400',
  ZError: 'text-purple-300',
  Label: 'text-pink-400',
  Category: 'text-orange-400',
  Weight: 'text-cyan-400',
  ColorMap: 'text-red-400',
  SizeMap: 'text-teal-400',
  ShapeMap: 'text-indigo-400',
  Ignore: 'text-slate-500',
};

interface ContextMenu {
  x: number;
  y: number;
  colId: string;
}

interface Props {
  dataset: Dataset;
}

const ROW_HEIGHT = 24;
const HEADER_HEIGHT = 52;
const VISIBLE_ROWS = 30;

export const Workbook: React.FC<Props> = ({ dataset }) => {
  const { updateColumnType, updateDataCell, ui } = useProjectStore();
  const [contextMenu, setContextMenu] = useState<ContextMenu | null>(null);
  const [editCell, setEditCell] = useState<{ row: number; col: number } | null>(null);
  const [editValue, setEditValue] = useState('');
  const [scrollTop, setScrollTop] = useState(0);
  const [selectedRows, setSelectedRows] = useState<Set<number>>(new Set());
  const containerRef = useRef<HTMLDivElement>(null);
  const { setUI } = useProjectStore();

  const dark = ui.darkMode;

  const visibleStart = Math.floor(scrollTop / ROW_HEIGHT);
  const visibleEnd = Math.min(visibleStart + VISIBLE_ROWS + 2, dataset.rows.length);
  const visibleRows = dataset.rows.slice(visibleStart, visibleEnd);

  const handleColHeaderClick = (col: DataColumn, e: React.MouseEvent) => {
    e.preventDefault();
    const cycle: ColumnType[] = ['X', 'Y', 'YError', 'Z', 'Label', 'Category', 'Ignore'];
    const cur = cycle.indexOf(col.type);
    const next = cycle[(cur + 1) % cycle.length];
    updateColumnType(dataset.id, col.id, next);
  };

  const handleColHeaderRightClick = (e: React.MouseEvent, colId: string) => {
    e.preventDefault();
    setContextMenu({ x: e.clientX, y: e.clientY, colId });
  };

  const setColType = (colId: string, type: ColumnType) => {
    updateColumnType(dataset.id, colId, type);
    setContextMenu(null);
  };

  const handleCellDoubleClick = (rowIdx: number, colIdx: number) => {
    const val = dataset.rows[rowIdx]?.[colIdx];
    setEditCell({ row: rowIdx, col: colIdx });
    setEditValue(val !== null && val !== undefined ? String(val) : '');
  };

  const commitEdit = () => {
    if (!editCell) return;
    const num = parseFloat(editValue);
    updateDataCell(dataset.id, editCell.row, editCell.col, isNaN(num) ? editValue : num);
    setEditCell(null);
  };

  const handleRowClick = (rowIdx: number, e: React.MouseEvent) => {
    const absIdx = visibleStart + rowIdx;
    if (e.shiftKey) {
      const arr = Array.from(selectedRows);
      const last = arr[arr.length - 1] ?? absIdx;
      const min = Math.min(last, absIdx);
      const max = Math.max(last, absIdx);
      const newSet = new Set(selectedRows);
      for (let i = min; i <= max; i++) newSet.add(i);
      setSelectedRows(newSet);
      setUI({ fitSelectedIndices: Array.from(newSet) });
    } else if (e.ctrlKey || e.metaKey) {
      const newSet = new Set(selectedRows);
      if (newSet.has(absIdx)) newSet.delete(absIdx);
      else newSet.add(absIdx);
      setSelectedRows(newSet);
      setUI({ fitSelectedIndices: Array.from(newSet) });
    } else {
      const newSet = new Set([absIdx]);
      setSelectedRows(newSet);
      setUI({ fitSelectedIndices: [absIdx] });
    }
  };

  const selectAll = () => {
    const all = new Set(Array.from({ length: dataset.rows.length }, (_, i) => i));
    setSelectedRows(all);
    setUI({ fitSelectedIndices: Array.from(all) });
  };

  const clearSelection = () => {
    setSelectedRows(new Set());
    setUI({ fitSelectedIndices: [] });
  };

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setContextMenu(null); setEditCell(null); }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  const colWidth = Math.max(80, Math.floor(600 / Math.max(dataset.columns.length, 1)));

  return (
    <div className={`flex flex-col h-full ${dark ? 'bg-slate-900 text-slate-200' : 'bg-white text-gray-800'}`}>
      {/* Toolbar */}
      <div className={`flex items-center gap-2 px-2 py-1 border-b text-xs ${dark ? 'border-slate-700 bg-slate-800' : 'border-gray-200 bg-gray-50'}`}>
        <span className="font-semibold truncate">{dataset.name}</span>
        <span className={`${dark ? 'text-slate-500' : 'text-gray-400'}`}>
          {dataset.rows.length.toLocaleString()} rows × {dataset.columns.length} cols
        </span>
        <div className="flex-1" />
        <button onClick={selectAll} className="px-2 py-0.5 rounded bg-blue-600/20 hover:bg-blue-600/40 text-blue-400 text-xs">Select All</button>
        <button onClick={clearSelection} className="px-2 py-0.5 rounded bg-slate-700 hover:bg-slate-600 text-xs">Clear</button>
        <span className={`${dark ? 'text-slate-500' : 'text-gray-400'}`}>{selectedRows.size} selected</span>
      </div>

      {/* Table */}
      <div
        ref={containerRef}
        className="flex-1 overflow-auto"
        onScroll={e => setScrollTop((e.target as HTMLDivElement).scrollTop)}
      >
        <table className="border-collapse text-xs" style={{ tableLayout: 'fixed', width: (dataset.columns.length + 1) * colWidth }}>
          <colgroup>
            <col style={{ width: 40 }} />
            {dataset.columns.map(col => <col key={col.id} style={{ width: colWidth }} />)}
          </colgroup>
          <thead className="sticky top-0 z-10">
            {/* Type row */}
            <tr>
              <th className={`border text-center ${dark ? 'bg-slate-800 border-slate-600' : 'bg-gray-100 border-gray-300'}`} style={{ height: HEADER_HEIGHT / 2 }}>
                #
              </th>
              {dataset.columns.map((col, ci) => (
                <th
                  key={col.id}
                  className={`border text-center font-mono cursor-pointer select-none hover:bg-blue-600/20 transition-colors ${dark ? 'bg-slate-800 border-slate-600' : 'bg-gray-100 border-gray-300'}`}
                  style={{ height: HEADER_HEIGHT / 2 }}
                  onClick={e => handleColHeaderClick(col, e)}
                  onContextMenu={e => handleColHeaderRightClick(e, col.id)}
                  title="Left-click to cycle type, Right-click for menu"
                >
                  <div className="flex flex-col items-center justify-center h-full gap-0.5">
                    <span className="text-slate-400 text-[10px]">{String.fromCharCode(65 + ci)}</span>
                    <span className={`text-[10px] font-bold ${COL_TYPE_COLORS[col.type]}`}>({col.type})</span>
                  </div>
                </th>
              ))}
            </tr>
            {/* Name row */}
            <tr>
              <th className={`border ${dark ? 'bg-slate-800 border-slate-600' : 'bg-gray-100 border-gray-300'}`} style={{ height: HEADER_HEIGHT / 2 }} />
              {dataset.columns.map(col => (
                <th
                  key={col.id}
                  className={`border text-center text-[11px] font-medium truncate px-1 ${dark ? 'bg-slate-750 border-slate-600 text-slate-300' : 'bg-gray-50 border-gray-300 text-gray-700'}`}
                  style={{ height: HEADER_HEIGHT / 2 }}
                  title={col.name}
                >
                  {col.name}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {/* Spacer for virtual scroll */}
            {visibleStart > 0 && (
              <tr style={{ height: visibleStart * ROW_HEIGHT }}>
                <td colSpan={dataset.columns.length + 1} />
              </tr>
            )}

            {visibleRows.map((row, ri) => {
              const absIdx = visibleStart + ri;
              const isSelected = selectedRows.has(absIdx);
              return (
                <tr
                  key={absIdx}
                  className={`cursor-pointer transition-colors ${isSelected
                    ? dark ? 'bg-blue-900/50' : 'bg-blue-100'
                    : dark ? 'hover:bg-slate-800/50' : 'hover:bg-gray-50'
                  }`}
                  style={{ height: ROW_HEIGHT }}
                  onClick={e => handleRowClick(ri, e)}
                >
                  <td className={`border text-center text-[10px] font-mono px-1 ${dark ? 'border-slate-700 text-slate-500' : 'border-gray-200 text-gray-400'}`}>
                    {absIdx + 1}
                  </td>
                  {dataset.columns.map((col, ci) => {
                    const val = row[ci];
                    const isEdit = editCell?.row === absIdx && editCell?.col === ci;
                    return (
                      <td
                        key={col.id}
                        className={`border px-1 font-mono text-[11px] truncate ${dark ? 'border-slate-700' : 'border-gray-200'}`}
                        onDoubleClick={() => handleCellDoubleClick(absIdx, ci)}
                      >
                        {isEdit ? (
                          <input
                            autoFocus
                            value={editValue}
                            onChange={e => setEditValue(e.target.value)}
                            onBlur={commitEdit}
                            onKeyDown={e => { if (e.key === 'Enter') commitEdit(); if (e.key === 'Escape') setEditCell(null); }}
                            className={`w-full h-full outline-none text-[11px] font-mono px-0 ${dark ? 'bg-slate-700 text-white' : 'bg-blue-50'}`}
                          />
                        ) : (
                          <span className={val === null || val === undefined ? 'text-slate-500' : ''}>
                            {val === null || val === undefined ? '—' :
                              typeof val === 'number' ? val.toPrecision(6).replace(/\.?0+$/, '') : String(val)}
                          </span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              );
            })}

            {/* Bottom spacer */}
            {visibleEnd < dataset.rows.length && (
              <tr style={{ height: (dataset.rows.length - visibleEnd) * ROW_HEIGHT }}>
                <td colSpan={dataset.columns.length + 1} />
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Context Menu */}
      {contextMenu && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setContextMenu(null)} />
          <div
            className={`fixed z-50 border rounded shadow-2xl min-w-40 ${dark ? 'bg-slate-800 border-slate-600' : 'bg-white border-gray-200'}`}
            style={{ left: contextMenu.x, top: contextMenu.y }}
          >
            <div className={`px-3 py-1.5 text-xs font-semibold border-b ${dark ? 'border-slate-700 text-slate-400' : 'border-gray-100 text-gray-500'}`}>
              Set Column Type
            </div>
            <div className="py-1 max-h-64 overflow-y-auto">
              {COLUMN_TYPES.map(type => (
                <button
                  key={type}
                  className={`w-full text-left px-4 py-1 text-xs hover:bg-blue-500/20 transition-colors flex items-center gap-2 ${dark ? 'text-slate-200' : 'text-gray-700'}`}
                  onClick={() => setColType(contextMenu.colId, type)}
                >
                  <span className={`font-bold ${COL_TYPE_COLORS[type]}`}>({type})</span>
                  <span>{type}</span>
                </button>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
};
