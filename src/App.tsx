// ============================================================
// GNUPlot Scientific Studio
// Main Application Entry Point
// ============================================================
import React, { useState, useEffect, useRef } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { useProjectStore } from './store/projectStore';
import { importFiles, generateSampleDataset } from './utils/dataImporter';
import { TopBar } from './components/TopBar';
import { Workbook } from './components/Workbook';
import { PlotCanvas } from './components/PlotCanvas';
import { ParameterPanel } from './components/ParameterPanel';
import { LayerManager } from './components/LayerManager';
import { FitPanel } from './components/FitPanel';
import { GNUScriptEditor } from './components/GNUScriptEditor';
import type { PlotLayer } from './types';

const DataPanel: React.FC = () => {
  const { project, ui, setUI } = useProjectStore();
  const dark = ui.darkMode;
  const activeDS = project.datasets.find(d => d.id === ui.selectedDatasetId) ?? project.datasets[0];

  const tabs = [
    { id: 'workbook', label: 'Workbook' },
    { id: 'layers', label: 'Layers' },
    { id: 'fits', label: 'Fitting' },
  ];

  return (
    <div className={`flex flex-col h-full ${dark ? 'bg-slate-900' : 'bg-gray-50'}`}>
      {/* Dataset tabs */}
      {project.datasets.length > 0 && (
        <div className={`flex border-b overflow-x-auto flex-shrink-0 ${dark ? 'border-slate-700' : 'border-gray-200'}`}>
          {project.datasets.map(ds => (
            <button
              key={ds.id}
              onClick={() => setUI({ selectedDatasetId: ds.id })}
              className={`px-3 py-1.5 text-xs whitespace-nowrap border-b-2 transition-colors flex items-center gap-1 ${
                ui.selectedDatasetId === ds.id || (!ui.selectedDatasetId && ds === project.datasets[0])
                  ? 'border-blue-500 text-blue-400'
                  : dark ? 'border-transparent text-slate-400 hover:text-slate-200' : 'border-transparent text-gray-500'
              }`}
            >
              📊 {ds.name}
            </button>
          ))}
        </div>
      )}

      {/* Panel tabs */}
      <div className={`flex border-b flex-shrink-0 ${dark ? 'border-slate-700' : 'border-gray-200'}`}>
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setUI({ activeTab: tab.id as any })}
            className={`px-3 py-1 text-xs font-medium border-b-2 transition-colors ${
              ui.activeTab === tab.id
                ? 'border-blue-500 text-blue-400'
                : dark ? 'border-transparent text-slate-400 hover:text-slate-200' : 'border-transparent text-gray-500'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Panel Content */}
      <div className="flex-1 overflow-hidden">
        {ui.activeTab === 'workbook' && (
          activeDS
            ? <Workbook dataset={activeDS} />
            : <EmptyDataState />
        )}
        {ui.activeTab === 'layers' && (
          <LayerManager plotId={(project.plots.find(p => p.id === project.activePlotId) ?? project.plots[0])?.id ?? ''} />
        )}
        {ui.activeTab === 'fits' && <FitPanel />}
      </div>
    </div>
  );
};

const EmptyDataState: React.FC = () => {
  const { ui, importDataset } = useProjectStore();
  const dark = ui.darkMode;
  const [dragging, setDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const files = Array.from(e.dataTransfer.files);
    if (!files.length) return;
    const datasets = await importFiles(files);
    datasets.forEach(ds => importDataset(ds));
  };

  return (
    <div
      className={`flex flex-col items-center justify-center h-full p-8 text-center border-2 border-dashed m-4 rounded-xl transition-colors ${
        dragging
          ? 'border-blue-400 bg-blue-500/10'
          : dark ? 'border-slate-700 text-slate-500' : 'border-gray-300 text-gray-400'
      }`}
      onDragOver={e => { e.preventDefault(); setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
    >
      <div className="text-4xl mb-4">📂</div>
      <div className="text-sm font-medium mb-2">Drop files here</div>
      <div className="text-xs mb-4">CSV, TSV, TXT, DAT, XLS, XLSX, JSON, XML, YAML</div>
      <button
        onClick={() => fileInputRef.current?.click()}
        className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded text-sm transition-colors"
      >
        Browse Files
      </button>
      <input
        ref={fileInputRef}
        type="file"
        multiple
        className="hidden"
        accept=".csv,.txt,.dat,.tsv,.xls,.xlsx,.json,.xml,.yaml,.yml,.ods"
        onChange={async e => {
          const files = Array.from(e.target.files ?? []);
          const datasets = await importFiles(files);
          datasets.forEach(ds => importDataset(ds));
        }}
      />
    </div>
  );
};

const ExportModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { project, ui } = useProjectStore();
  const dark = ui.darkMode;
  const [format, setFormat] = useState('PNG');
  const [dpi, setDpi] = useState(300);
  const [width, setWidth] = useState(1200);
  const [height, setHeight] = useState(900);
  const [transparent, setTransparent] = useState(false);
  const [quality, setQuality] = useState(95);
  const [exporting, setExporting] = useState(false);

  const handleExport = async () => {
    setExporting(true);
    try {
      // Find the plot canvas div
      const plotDiv = document.querySelector('.plotly-graph-div') as any;
      if (!plotDiv) throw new Error('No plot found');

      const Plotly = (await import('plotly.js-dist-min')).default;
      const imgData = await Plotly.toImage(plotDiv, {
        format: format.toLowerCase() as any,
        width,
        height,
      });

      const a = document.createElement('a');
      a.href = imgData;
      a.download = `${project.metadata.name || 'plot'}.${format.toLowerCase()}`;
      a.click();
    } catch (e: any) {
      alert('Export error: ' + e.message);
    } finally {
      setExporting(false);
    }
  };

  const inputClass = `w-full px-2 py-1 rounded border text-sm ${dark ? 'bg-slate-700 border-slate-600 text-slate-200' : 'bg-white border-gray-300 text-gray-800'}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
      <div className={`${dark ? 'bg-slate-800 border-slate-700 text-slate-200' : 'bg-white border-gray-200 text-gray-800'} border rounded-xl shadow-2xl p-6 w-80`}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-bold">Export Image</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-red-400">✕</button>
        </div>

        <div className="space-y-3">
          <div>
            <label className="block text-xs mb-1 text-slate-400">Format</label>
            <select className={inputClass} value={format} onChange={e => setFormat(e.target.value)}>
              {['PNG', 'JPG', 'JPEG', 'SVG', 'PDF', 'WEBP'].map(f => <option key={f} value={f}>{f}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs mb-1 text-slate-400">DPI</label>
            <select className={inputClass} value={dpi} onChange={e => setDpi(parseInt(e.target.value))}>
              {[72, 150, 300, 600, 1200, 2400].map(d => <option key={d} value={d}>{d}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs mb-1 text-slate-400">Width</label>
              <input type="number" className={inputClass} value={width} onChange={e => setWidth(parseInt(e.target.value))} min={100} max={10000} />
            </div>
            <div>
              <label className="block text-xs mb-1 text-slate-400">Height</label>
              <input type="number" className={inputClass} value={height} onChange={e => setHeight(parseInt(e.target.value))} min={100} max={10000} />
            </div>
          </div>
          {format !== 'SVG' && (
            <div>
              <label className="block text-xs mb-1 text-slate-400">Quality</label>
              <input type="range" min={10} max={100} value={quality} onChange={e => setQuality(parseInt(e.target.value))} className="w-full" />
              <span className="text-xs text-slate-500">{quality}%</span>
            </div>
          )}
          <div className="flex items-center gap-2">
            <input type="checkbox" checked={transparent} onChange={e => setTransparent(e.target.checked)} className="accent-blue-500" />
            <label className="text-xs text-slate-400">Transparent background</label>
          </div>
        </div>

        <div className="flex gap-2 mt-5">
          <button
            onClick={handleExport}
            disabled={exporting}
            className={`flex-1 py-2 rounded font-medium text-sm transition-colors ${exporting ? 'bg-slate-700 text-slate-400' : 'bg-blue-600 hover:bg-blue-500 text-white'}`}
          >
            {exporting ? 'Exporting...' : 'Export'}
          </button>
          <button onClick={onClose} className={`px-4 py-2 rounded border text-sm ${dark ? 'border-slate-600 hover:bg-slate-700' : 'border-gray-300 hover:bg-gray-50'}`}>
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};

const App: React.FC = () => {
  const { project, ui, setUI, importDataset } = useProjectStore();
  const dark = ui.darkMode;
  const [showExport, setShowExport] = useState(false);
  const mainRef = useRef<HTMLDivElement>(null);

  // Set initial active plot and auto-load sample data
  useEffect(() => {
    // Set active plot if not set
    if (!project.activePlotId && project.plots.length > 0) {
      useProjectStore.getState().setActivePlot(project.plots[0].id);
    }
    // Auto-load sine wave sample on first run
    if (project.datasets.length === 0) {
      const ds = generateSampleDataset('sine');
      importDataset(ds);
      // Auto-add layers
      setTimeout(() => {
        const state = useProjectStore.getState();
        const activePlot2 = state.project.plots[0];
        if (!activePlot2) return;
        const xCol = ds.columns.find(c => c.type === 'X');
        const yCol = ds.columns.find(c => c.type === 'Y');
        if (!xCol || !yCol) return;

        const style = state.getDefaultLayerStyle(0);
        style.name = 'Sin(X)';
        const layer1: PlotLayer = {
          id: uuidv4(),
          datasetId: ds.id,
          xColId: xCol.id,
          yColId: yCol.id,
          plotType: 'Line',
          style,
          fitIds: [],
        };
        state.addLayer(activePlot2.id, layer1);

        // 2nd layer - cosine (scatter)
        const yCol2 = ds.columns.filter(c => c.type === 'Y')[1];
        if (yCol2) {
          const style2 = state.getDefaultLayerStyle(1);
          style2.name = 'Cos(X)';
          const layer2: PlotLayer = {
            id: uuidv4(),
            datasetId: ds.id,
            xColId: xCol.id,
            yColId: yCol2.id,
            plotType: 'Scatter',
            style: style2,
            fitIds: [],
          };
          state.addLayer(activePlot2.id, layer2);
        }
      }, 50);
    }
  }, []);

  // Global drag-and-drop
  useEffect(() => {
    const handleDragOver = (e: DragEvent) => e.preventDefault();
    const handleDrop = async (e: DragEvent) => {
      e.preventDefault();
      const files = Array.from(e.dataTransfer?.files ?? []);
      if (!files.length) return;
      const { importFiles: imp } = await import('./utils/dataImporter');
      const datasets = await imp(files);
      datasets.forEach(ds => importDataset(ds));
    };
    window.addEventListener('dragover', handleDragOver);
    window.addEventListener('drop', handleDrop);
    return () => {
      window.removeEventListener('dragover', handleDragOver);
      window.removeEventListener('drop', handleDrop);
    };
  }, []);

  const handleExportGNU = () => {
    const blob = new Blob([project.gnuScript], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${project.metadata.name || 'plot'}.gnu`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportGNU = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.gnu,.plt,.gp,.gnuplot,.txt';
    input.onchange = async (e: any) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const text = await file.text();
      useProjectStore.getState().setGNUScript(text);
      setUI({ gnuScriptEditorVisible: true });
    };
    input.click();
  };

  const activePlot = project.plots.find(p => p.id === project.activePlotId) ?? project.plots[0];

  // Calculate panel widths
  const leftW = ui.leftPanelVisible ? 300 : 0;
  const rightW = ui.rightPanelVisible ? 280 : 0;
  const gnuH = ui.gnuScriptEditorVisible ? 200 : 0;

  return (
    <div
      ref={mainRef}
      className={`h-screen flex flex-col overflow-hidden ${dark ? 'bg-slate-950 text-slate-200' : 'bg-gray-100 text-gray-800'}`}
      style={{ fontFamily: 'Inter, system-ui, Arial, sans-serif' }}
    >
      {/* Top Bar */}
      <TopBar
        onExport={() => setShowExport(true)}
        onImportGNU={handleImportGNU}
        onExportGNU={handleExportGNU}
      />

      {/* Main Content */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left Panel */}
        {ui.leftPanelVisible && (
          <div
            className={`flex-shrink-0 border-r flex flex-col overflow-hidden transition-all duration-200 ${dark ? 'border-slate-700 bg-slate-900' : 'border-gray-200 bg-white'}`}
            style={{ width: leftW }}
          >
            <DataPanel />
          </div>
        )}

        {/* Center Canvas + GNU Editor */}
        <div className="flex-1 flex flex-col overflow-hidden min-w-0">
          {/* Plot Canvas */}
          <div
            className={`flex-1 flex flex-col overflow-hidden ${dark ? 'bg-slate-950' : 'bg-gray-100'}`}
            style={{ minHeight: 0 }}
          >
            {/* Plot tabs */}
            <div className={`flex items-center border-b px-2 gap-1 flex-shrink-0 h-8 ${dark ? 'border-slate-700 bg-slate-900' : 'border-gray-200 bg-white'}`}>
              {project.plots.map((plot, i) => (
                <button
                  key={plot.id}
                  onClick={() => {
                    useProjectStore.getState().setActivePlot(plot.id);
                  }}
                  className={`px-3 py-0.5 rounded text-xs transition-colors ${
                    (project.activePlotId === plot.id || (!project.activePlotId && i === 0))
                      ? 'bg-blue-600 text-white'
                      : dark ? 'text-slate-400 hover:bg-slate-700' : 'text-gray-500 hover:bg-gray-100'
                  }`}
                >
                  {plot.title || `Plot ${i + 1}`}
                </button>
              ))}
              <button
                onClick={() => useProjectStore.getState().addPlot()}
                className={`px-2 py-0.5 rounded text-xs transition-colors ${dark ? 'text-slate-500 hover:bg-slate-700 hover:text-slate-300' : 'text-gray-400 hover:bg-gray-100'}`}
                title="New Plot"
              >
                +
              </button>
            </div>

            {/* The actual plot */}
            <div className="w-full" style={{ height: 'calc(100% - 32px)' }}>
              {activePlot ? (
                <PlotCanvas plot={activePlot} key={activePlot.id} />
              ) : (
                <div className="flex items-center justify-center h-full text-slate-500 text-sm">
                  Add a plot to get started
                </div>
              )}
            </div>
          </div>

          {/* GNU Script Editor (bottom) */}
          {ui.gnuScriptEditorVisible && (
            <div
              className={`flex-shrink-0 border-t ${dark ? 'border-slate-700' : 'border-gray-200'}`}
              style={{ height: gnuH }}
            >
              <GNUScriptEditor />
            </div>
          )}
        </div>

        {/* Right Panel */}
        {ui.rightPanelVisible && (
          <div
            className={`flex-shrink-0 border-l flex flex-col overflow-hidden transition-all duration-200 ${dark ? 'border-slate-700 bg-slate-900' : 'border-gray-200 bg-white'}`}
            style={{ width: rightW }}
          >
            <ParameterPanel />
          </div>
        )}
      </div>

      {/* Status Bar */}
      <div className={`flex items-center gap-4 px-4 h-5 text-[10px] flex-shrink-0 border-t ${dark ? 'bg-slate-900 border-slate-700 text-slate-600' : 'bg-gray-50 border-gray-200 text-gray-400'}`}>
        <span>GNUPlot Scientific Studio v1.0</span>
        <span>|</span>
        <span>{project.datasets.length} dataset{project.datasets.length !== 1 ? 's' : ''}</span>
        <span>|</span>
        <span>{activePlot?.layers.length ?? 0} layer{(activePlot?.layers.length ?? 0) !== 1 ? 's' : ''}</span>
        <span>|</span>
        <span>{project.fits.length} fit{project.fits.length !== 1 ? 's' : ''}</span>
        <span className="flex-1" />
        {project.datasets.length > 0 && (
          <span>
            {project.datasets.reduce((s, d) => s + d.rows.length, 0).toLocaleString()} total rows
          </span>
        )}
        <span>|</span>
        <span className={dark ? 'text-blue-400' : 'text-blue-500'}>
          {dark ? '🌙 Dark' : '☀ Light'}
        </span>
      </div>

      {/* Modals */}
      {showExport && <ExportModal onClose={() => setShowExport(false)} />}
    </div>
  );
};

export default App;
