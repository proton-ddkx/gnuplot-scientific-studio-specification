// ============================================================
// GNUPlot Scientific Studio - Layer Manager
// Each layer independently selects dataset + columns + plot type
// ============================================================
import React, { useState } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { useProjectStore } from '../store/projectStore';
import type { PlotLayer, PlotType, ColumnType } from '../types';

const PLOT_TYPES_2D: PlotType[] = [
  'Line', 'Scatter', 'LineScatter', 'Step', 'Spline',
  'Area', 'Bar', 'Histogram', 'ErrorBar', 'Bubble',
  'Radar', 'Polar', 'Heatmap', 'Contour', 'Box',
  'Violin', 'Vector', 'Waterfall', 'Candlestick'
];

const PLOT_TYPES_3D: PlotType[] = [
  '3DScatter', '3DSurface', '3DMesh', '3DHeatmap', '3DContour', 'ParametricSurface'
];

interface AddLayerDialogProps {
  plotId: string;
  onClose: () => void;
}

const AddLayerDialog: React.FC<AddLayerDialogProps> = ({ plotId, onClose }) => {
  const { project, addLayer, ui, getDefaultLayerStyle } = useProjectStore();
  const dark = ui.darkMode;
  const [datasetId, setDatasetId] = useState(project.datasets[0]?.id ?? '');
  const [xColId, setXColId] = useState('');
  const [yColId, setYColId] = useState('');
  const [yErrColId, setYErrColId] = useState('');
  const [zColId, setZColId] = useState('');
  const [plotType, setPlotType] = useState<PlotType>('Scatter');
  const [layerName, setLayerName] = useState('');
  const [error, setError] = useState('');

  const dataset = project.datasets.find(d => d.id === datasetId);
  const cols = dataset?.columns ?? [];

  const xCols = cols.filter(c => c.type === 'X');
  const yCols = cols.filter(c => ['Y', 'Z'].includes(c.type));
  const yErrCols = cols.filter(c => c.type === 'YError');
  const zCols = cols.filter(c => c.type === 'Z');

  React.useEffect(() => {
    if (xCols.length && !xColId) setXColId(xCols[0].id);
    if (yCols.length && !yColId) setYColId(yCols[0].id);
    if (yErrCols.length) setYErrColId(yErrCols[0].id);
    if (zCols.length) setZColId(zCols[0].id);
  }, [datasetId, cols.length]);

  const isErrorBarType = ['ErrorBar', 'Scatter'].includes(plotType);

  const handleAdd = () => {
    if (!datasetId) { setError('Select a dataset'); return; }
    if (!xColId) { setError('Select X column'); return; }
    if (!yColId) { setError('Select Y column'); return; }

    if (isErrorBarType && !yErrColId && plotType === 'ErrorBar') {
      setError('Error Bar plot requires a Y Error column. Please assign a column as YError type first.');
      return;
    }

    const activePlot = project.plots.find(p => p.id === plotId);
    const layerCount = activePlot?.layers.length ?? 0;
    const style = getDefaultLayerStyle(layerCount);
    if (layerName) style.name = layerName;
    else if (dataset) style.name = `${dataset.name} - ${cols.find(c => c.id === yColId)?.name || 'Y'}`;

    const layer: PlotLayer = {
      id: uuidv4(),
      datasetId,
      xColId,
      yColId,
      yErrColId: yErrColId || undefined,
      zColId: zColId || undefined,
      plotType,
      style,
      fitIds: [],
    };

    addLayer(plotId, layer);
    onClose();
  };

  const bg = dark ? 'bg-slate-900' : 'bg-white';
  const border = dark ? 'border-slate-600' : 'border-gray-200';
  const text = dark ? 'text-slate-200' : 'text-gray-800';
  const inputClass = `w-full px-2 py-1 rounded border text-sm ${dark ? 'bg-slate-700 border-slate-600 text-slate-200' : 'bg-white border-gray-300 text-gray-800'}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className={`${bg} border ${border} rounded-lg shadow-2xl p-6 w-96 ${text}`}>
        <h3 className="text-lg font-bold mb-4 text-blue-400">Add New Layer</h3>

        {error && <div className="mb-3 p-2 bg-red-900/50 border border-red-500 rounded text-red-300 text-xs">{error}</div>}

        <div className="space-y-3">
          <div>
            <label className="block text-xs font-medium mb-1 text-slate-400">Dataset</label>
            <select className={inputClass} value={datasetId} onChange={e => { setDatasetId(e.target.value); setXColId(''); setYColId(''); setYErrColId(''); }}>
              {project.datasets.length === 0 && <option value="">No datasets loaded</option>}
              {project.datasets.map(ds => <option key={ds.id} value={ds.id}>{ds.name}</option>)}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1 text-slate-400">Plot Type</label>
            <div className="grid grid-cols-2 gap-2">
              <select
                className={inputClass}
                value={PLOT_TYPES_2D.includes(plotType) ? '2D' : '3D'}
                onChange={() => {}}
              >
                <option value="2D">2D</option>
                <option value="3D">3D</option>
              </select>
              <select
                className={inputClass}
                value={plotType}
                onChange={e => setPlotType(e.target.value as PlotType)}
              >
                <optgroup label="2D">
                  {PLOT_TYPES_2D.map(t => <option key={t} value={t}>{t}</option>)}
                </optgroup>
                <optgroup label="3D">
                  {PLOT_TYPES_3D.map(t => <option key={t} value={t}>{t}</option>)}
                </optgroup>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-medium mb-1 text-slate-400">X Column</label>
              <select className={inputClass} value={xColId} onChange={e => setXColId(e.target.value)}>
                <option value="">-- Select --</option>
                {cols.filter(c => ['X', 'Y', 'Z'].includes(c.type)).map(c => (
                  <option key={c.id} value={c.id}>{c.name} ({c.type})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1 text-slate-400">Y Column</label>
              <select className={inputClass} value={yColId} onChange={e => setYColId(e.target.value)}>
                <option value="">-- Select --</option>
                {cols.filter(c => ['Y', 'X', 'Z'].includes(c.type)).map(c => (
                  <option key={c.id} value={c.id}>{c.name} ({c.type})</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-medium mb-1 text-slate-400">
                Y Error Column
                {isErrorBarType && plotType === 'ErrorBar' && <span className="text-red-400 ml-1">*required</span>}
              </label>
              <select className={inputClass} value={yErrColId} onChange={e => setYErrColId(e.target.value)}>
                <option value="">-- None --</option>
                {cols.filter(c => ['YError', 'Y', 'Z'].includes(c.type)).map(c => (
                  <option key={c.id} value={c.id}>{c.name} ({c.type})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1 text-slate-400">Z Column (3D)</label>
              <select className={inputClass} value={zColId} onChange={e => setZColId(e.target.value)}>
                <option value="">-- None --</option>
                {cols.map(c => (
                  <option key={c.id} value={c.id}>{c.name} ({c.type})</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1 text-slate-400">Layer Name</label>
            <input
              type="text"
              className={inputClass}
              value={layerName}
              onChange={e => setLayerName(e.target.value)}
              placeholder="Auto-generated if empty"
            />
          </div>
        </div>

        <div className="flex gap-2 mt-6">
          <button
            onClick={handleAdd}
            className="flex-1 py-2 bg-blue-600 hover:bg-blue-500 rounded text-white text-sm font-medium transition-colors"
          >
            Add Layer
          </button>
          <button
            onClick={onClose}
            className={`px-4 py-2 rounded text-sm border transition-colors ${dark ? 'border-slate-600 hover:bg-slate-700' : 'border-gray-300 hover:bg-gray-50'}`}
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};

interface LayerRowProps {
  layer: PlotLayer;
  plotId: string;
  isSelected: boolean;
  onSelect: () => void;
}

const LayerRow: React.FC<LayerRowProps> = ({ layer, plotId, isSelected, onSelect }) => {
  const { updateLayer, removeLayer, duplicateLayer, reorderLayer, ui, project } = useProjectStore();
  const dark = ui.darkMode;
  const ds = project.datasets.find(d => d.id === layer.datasetId);

  return (
    <div
      className={`flex items-center gap-2 px-2 py-1.5 rounded cursor-pointer text-xs transition-colors border ${
        isSelected
          ? dark ? 'bg-blue-900/50 border-blue-500/50' : 'bg-blue-50 border-blue-200'
          : dark ? 'border-transparent hover:bg-slate-700/50' : 'border-transparent hover:bg-gray-50'
      }`}
      onClick={onSelect}
    >
      {/* Color swatch */}
      <div
        className="w-3 h-3 rounded-sm flex-shrink-0 border border-slate-600"
        style={{ backgroundColor: layer.style.line.color }}
      />

      {/* Visibility toggle */}
      <button
        onClick={e => { e.stopPropagation(); updateLayer(plotId, layer.id, { style: { ...layer.style, visible: !layer.style.visible } }); }}
        className={`text-sm ${layer.style.visible ? 'text-blue-400' : 'text-slate-600'}`}
        title={layer.style.visible ? 'Hide' : 'Show'}
      >
        {layer.style.visible ? '◉' : '○'}
      </button>

      <div className="flex-1 min-w-0">
        <div className="font-medium truncate">{layer.style.name}</div>
        <div className={`truncate ${dark ? 'text-slate-500' : 'text-gray-400'}`}>
          {ds?.name || '—'} · {layer.plotType}
        </div>
      </div>

      <div className="flex items-center gap-1">
        <button
          onClick={e => { e.stopPropagation(); duplicateLayer(plotId, layer.id); }}
          className="hover:text-blue-400 text-slate-500 px-0.5"
          title="Duplicate"
        >⧉</button>
        <button
          onClick={e => { e.stopPropagation(); if (confirm('Remove layer?')) removeLayer(plotId, layer.id); }}
          className="hover:text-red-400 text-slate-500 px-0.5"
          title="Delete"
        >✕</button>
      </div>
    </div>
  );
};

interface Props {
  plotId: string;
}

export const LayerManager: React.FC<Props> = ({ plotId }) => {
  const { project, ui, setUI } = useProjectStore();
  const [showAddDialog, setShowAddDialog] = useState(false);
  const dark = ui.darkMode;

  const plot = project.plots.find(p => p.id === plotId);
  if (!plot) return null;

  return (
    <div className="flex flex-col h-full">
      <div className={`flex items-center justify-between px-2 py-1.5 border-b text-xs font-medium ${dark ? 'border-slate-700 text-slate-300' : 'border-gray-200 text-gray-600'}`}>
        <span>Layers ({plot.layers.length})</span>
        <button
          onClick={() => setShowAddDialog(true)}
          disabled={project.datasets.length === 0}
          className="px-2 py-0.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white rounded text-xs transition-colors"
          title={project.datasets.length === 0 ? 'Load a dataset first' : 'Add Layer'}
        >
          + Add Layer
        </button>
      </div>

      {project.datasets.length === 0 && (
        <div className={`p-3 text-xs text-center ${dark ? 'text-slate-500' : 'text-gray-400'}`}>
          Import data to add layers
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-1 space-y-0.5">
        {plot.layers.length === 0 && project.datasets.length > 0 && (
          <div className={`p-4 text-center text-xs ${dark ? 'text-slate-500' : 'text-gray-400'}`}>
            Click "+ Add Layer" to plot data
          </div>
        )}
        {plot.layers.map((layer, idx) => (
          <LayerRow
            key={layer.id}
            layer={layer}
            plotId={plotId}
            isSelected={ui.selectedLayerId === layer.id}
            onSelect={() => setUI({ selectedLayerId: layer.id })}
          />
        ))}
      </div>

      {showAddDialog && (
        <AddLayerDialog plotId={plotId} onClose={() => setShowAddDialog(false)} />
      )}
    </div>
  );
};
