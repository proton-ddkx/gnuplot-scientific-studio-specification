// ============================================================
// GNUPlot Scientific Studio - Top Bar
// ============================================================
import React, { useRef } from 'react';
import { useProjectStore } from '../store/projectStore';
import { importFiles, generateSampleDataset } from '../utils/dataImporter';
import { v4 as uuidv4 } from 'uuid';
import type { PlotLayer } from '../types';

interface Props {
  onExport: () => void;
  onImportGNU: () => void;
  onExportGNU: () => void;
}

export const TopBar: React.FC<Props> = ({ onExport, onImportGNU, onExportGNU }) => {
  const { ui, project, setUI, importDataset, addPlot, addLayer } = useProjectStore();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [menuOpen, setMenuOpen] = React.useState<string | null>(null);

  const toggleDark = () => setUI({ darkMode: !ui.darkMode });

  const handleFileImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;
    const datasets = await importFiles(files);
    datasets.forEach(ds => importDataset(ds));
    e.target.value = '';
  };

  const loadSample = (type: 'sine' | 'scatter' | 'errorbar' | 'multi') => {
    const ds = generateSampleDataset(type);
    importDataset(ds);
    setMenuOpen(null);

    // Auto-add a layer to the active plot
    const activePlot = project.plots.find(p => p.id === project.activePlotId) ?? project.plots[0];
    if (!activePlot) return;
    const xCol = ds.columns.find(c => c.type === 'X');
    const yCol = ds.columns.find(c => c.type === 'Y');
    const yErrCol = ds.columns.find(c => c.type === 'YError');
    if (!xCol || !yCol) return;

    const style = useProjectStore.getState().getDefaultLayerStyle(activePlot.layers.length);
    style.name = ds.name;

    const layer: PlotLayer = {
      id: uuidv4(),
      datasetId: ds.id,
      xColId: xCol.id,
      yColId: yCol.id,
      yErrColId: yErrCol?.id,
      plotType: type === 'sine' ? 'Line' : 'Scatter',
      style,
      fitIds: [],
    };
    addLayer(activePlot.id, layer);
  };

  const menuItems = [
    {
      id: 'file', label: 'File', items: [
        { label: 'Import Data...', action: () => fileInputRef.current?.click() },
        { label: 'Import GNU Script...', action: onImportGNU },
        { label: '---' },
        { label: 'Export GNU Script', action: onExportGNU },
        { label: 'Export Image...', action: onExport },
      ]
    },
    {
      id: 'data', label: 'Data', items: [
        { label: 'Load Sample: Sine Wave', action: () => loadSample('sine') },
        { label: 'Load Sample: Linear Scatter', action: () => loadSample('scatter') },
        { label: 'Load Sample: Dose-Response', action: () => loadSample('errorbar') },
        { label: 'Load Sample: Multi-Channel', action: () => loadSample('multi') },
      ]
    },
    {
      id: 'plot', label: 'Plot', items: [
        { label: 'New Plot', action: () => { addPlot(); setMenuOpen(null); } },
        { label: 'Toggle GNU Editor', action: () => { setUI({ gnuScriptEditorVisible: !ui.gnuScriptEditorVisible }); setMenuOpen(null); } },
      ]
    },
    {
      id: 'view', label: 'View', items: [
        { label: `${ui.leftPanelVisible ? 'Hide' : 'Show'} Left Panel`, action: () => { setUI({ leftPanelVisible: !ui.leftPanelVisible }); setMenuOpen(null); } },
        { label: `${ui.rightPanelVisible ? 'Hide' : 'Show'} Right Panel`, action: () => { setUI({ rightPanelVisible: !ui.rightPanelVisible }); setMenuOpen(null); } },
        { label: `${ui.darkMode ? 'Light' : 'Dark'} Mode`, action: toggleDark },
      ]
    },
  ];

  return (
    <div className={`flex items-center h-10 border-b select-none shrink-0 ${ui.darkMode ? 'bg-slate-900 border-slate-700 text-slate-200' : 'bg-gray-100 border-gray-300 text-gray-800'}`}>
      {/* Logo */}
      <div className="flex items-center gap-2 px-3 border-r border-slate-700 h-full">
        <span className="text-blue-400 font-bold text-sm tracking-widest font-mono">GNU</span>
        <span className={`text-xs font-semibold ${ui.darkMode ? 'text-slate-300' : 'text-gray-600'}`}>Scientific Studio</span>
      </div>

      {/* Menu */}
      <div className="flex items-center h-full relative">
        {menuItems.map(menu => (
          <div key={menu.id} className="relative h-full">
            <button
              className={`px-3 h-full text-sm font-medium hover:bg-blue-600/20 transition-colors ${menuOpen === menu.id ? 'bg-blue-600/30' : ''}`}
              onClick={() => setMenuOpen(menuOpen === menu.id ? null : menu.id)}
            >
              {menu.label}
            </button>
            {menuOpen === menu.id && (
              <div className={`absolute top-full left-0 min-w-48 z-50 border rounded shadow-xl ${ui.darkMode ? 'bg-slate-800 border-slate-600' : 'bg-white border-gray-200'}`}>
                {menu.items.map((item, i) =>
                  item.label === '---' ? (
                    <div key={i} className="border-t border-slate-600 my-1" />
                  ) : (
                    <button
                      key={i}
                      className={`w-full text-left px-4 py-1.5 text-sm hover:bg-blue-500/20 transition-colors ${ui.darkMode ? 'text-slate-200' : 'text-gray-700'}`}
                      onClick={() => { item.action?.(); setMenuOpen(null); }}
                    >
                      {item.label}
                    </button>
                  )
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Spacer */}
      <div className="flex-1" />

      {/* Right controls */}
      <div className="flex items-center gap-2 px-3">
        <button
          onClick={() => setUI({ leftPanelVisible: !ui.leftPanelVisible })}
          title="Toggle Left Panel"
          className={`px-2 py-1 rounded text-xs font-mono border transition-colors ${ui.darkMode ? 'border-slate-600 hover:bg-slate-700 text-slate-400' : 'border-gray-300 hover:bg-gray-200'}`}
        >
          {ui.leftPanelVisible ? '◀ Data' : '▶ Data'}
        </button>
        <button
          onClick={() => setUI({ gnuScriptEditorVisible: !ui.gnuScriptEditorVisible })}
          title="GNU Script Editor"
          className={`px-2 py-1 rounded text-xs font-mono border transition-colors ${ui.gnuScriptEditorVisible ? 'bg-blue-600 text-white border-blue-500' : ui.darkMode ? 'border-slate-600 hover:bg-slate-700 text-slate-400' : 'border-gray-300 hover:bg-gray-200'}`}
        >
          .gnu
        </button>
        <button
          onClick={toggleDark}
          title="Toggle Theme"
          className={`px-2 py-1 rounded text-xs border transition-colors ${ui.darkMode ? 'border-slate-600 hover:bg-slate-700 text-slate-400' : 'border-gray-300 hover:bg-gray-200'}`}
        >
          {ui.darkMode ? '☀' : '🌙'}
        </button>
        <button
          onClick={() => setUI({ rightPanelVisible: !ui.rightPanelVisible })}
          title="Toggle Right Panel"
          className={`px-2 py-1 rounded text-xs font-mono border transition-colors ${ui.darkMode ? 'border-slate-600 hover:bg-slate-700 text-slate-400' : 'border-gray-300 hover:bg-gray-200'}`}
        >
          {ui.rightPanelVisible ? 'Params ▶' : 'Params ◀'}
        </button>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept=".csv,.txt,.dat,.tsv,.xls,.xlsx,.ods,.json,.xml,.yaml,.yml"
        className="hidden"
        onChange={handleFileImport}
      />

      {/* Click-outside handler */}
      {menuOpen && (
        <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(null)} />
      )}
    </div>
  );
};
