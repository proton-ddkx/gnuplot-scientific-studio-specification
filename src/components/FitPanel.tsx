// ============================================================
// GNUPlot Scientific Studio - Fit Panel
// Multi-mode point selection + curve fitting
// ============================================================
import React, { useState, useCallback, useRef } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { useProjectStore } from '../store/projectStore';
import { runFit, getFitParamNames } from '../utils/fitEngine';
import type { FitType, FitSelection, FitParam } from '../types';

const FIT_TYPES: { value: FitType; label: string }[] = [
  { value: 'Linear', label: 'Linear (y=ax+b)' },
  { value: 'Polynomial', label: 'Polynomial' },
  { value: 'Exponential', label: 'Exponential (y=Ae^Bx)' },
  { value: 'Power', label: 'Power (y=Ax^B)' },
  { value: 'Logarithm', label: 'Logarithm (y=a·ln(x)+b)' },
  { value: 'Gaussian', label: 'Gaussian' },
  { value: 'MultiGaussian', label: 'Multi-Gaussian' },
  { value: 'Lorentz', label: 'Lorentzian' },
  { value: 'Logistic', label: 'Logistic (Sigmoidal)' },
  { value: 'Boltzmann', label: 'Boltzmann' },
  { value: 'Hill', label: 'Hill Equation' },
  { value: 'Langmuir', label: 'Langmuir Isotherm' },
  { value: 'MichaelisMenten', label: 'Michaelis-Menten' },
  { value: 'UserDefined', label: 'User Defined' },
];

export const FitPanel: React.FC = () => {
  const { project, ui, setUI, addFit, updateFit, removeFit, setFitSelectedIndices, toggleFitIndex, regenerateGNU } = useProjectStore();
  const dark = ui.darkMode;
  const [fitType, setFitType] = useState<FitType>('Linear');
  const [degree, setDegree] = useState(2);
  const [userFormula, setUserFormula] = useState('a*x + b');
  const [userParamStr, setUserParamStr] = useState('a,b');
  const [isRunning, setIsRunning] = useState(false);
  const [error, setError] = useState('');
  const [selectionMode, setSelectionMode] = useState<'none' | 'point' | 'box' | 'lasso' | 'all'>('none');
  const [fitColor, setFitColor] = useState('#fbbf24');
  const [fitLabel, setFitLabel] = useState('');
  const [fitWidth, setFitWidth] = useState(2);
  const [fitDash, setFitDash] = useState('dash');

  const activePlot = project.plots.find(p => p.id === project.activePlotId) ?? project.plots[0];
  const selectedLayer = activePlot?.layers.find(l => l.id === ui.selectedLayerId);
  const dataset = selectedLayer ? project.datasets.find(d => d.id === selectedLayer.datasetId) : null;

  const getXY = () => {
    if (!dataset || !selectedLayer) return { xs: [], ys: [] };
    const xIdx = dataset.columns.findIndex(c => c.id === selectedLayer.xColId);
    const yIdx = dataset.columns.findIndex(c => c.id === selectedLayer.yColId);
    const xs = dataset.rows.map(r => typeof r[xIdx] === 'number' ? r[xIdx] as number : parseFloat(String(r[xIdx] ?? 'NaN'))).filter(v => !isNaN(v));
    const ys = dataset.rows.map(r => typeof r[yIdx] === 'number' ? r[yIdx] as number : parseFloat(String(r[yIdx] ?? 'NaN'))).filter(v => !isNaN(v));
    return { xs, ys };
  };

  const getSelectedXY = () => {
    if (!dataset || !selectedLayer) return { xs: [], ys: [] };
    const xIdx = dataset.columns.findIndex(c => c.id === selectedLayer.xColId);
    const yIdx = dataset.columns.findIndex(c => c.id === selectedLayer.yColId);
    const indices = ui.fitSelectedIndices.length > 0 ? ui.fitSelectedIndices : Array.from({ length: dataset.rows.length }, (_, i) => i);
    const xs: number[] = [];
    const ys: number[] = [];
    indices.forEach(i => {
      const row = dataset.rows[i];
      if (!row) return;
      const x = typeof row[xIdx] === 'number' ? row[xIdx] as number : parseFloat(String(row[xIdx] ?? 'NaN'));
      const y = typeof row[yIdx] === 'number' ? row[yIdx] as number : parseFloat(String(row[yIdx] ?? 'NaN'));
      if (!isNaN(x) && !isNaN(y)) { xs.push(x); ys.push(y); }
    });
    return { xs, ys };
  };

  const handleSelectAll = () => {
    if (!dataset) return;
    setFitSelectedIndices(Array.from({ length: dataset.rows.length }, (_, i) => i));
    setSelectionMode('all');
  };

  const handleClearSelection = () => {
    setFitSelectedIndices([]);
    setSelectionMode('none');
  };

  const handleRunFit = async () => {
    if (!selectedLayer || !dataset) {
      setError('Select a layer first (from the layer panel)');
      return;
    }
    setIsRunning(true);
    setError('');

    try {
      const { xs, ys } = getSelectedXY();
      if (xs.length < 2) {
        setError('Need at least 2 data points. Select points first or use "Select All".');
        return;
      }

      const userParams = fitType === 'UserDefined' ? userParamStr.split(',').map(s => s.trim()).filter(Boolean) : undefined;

      const result = await new Promise<ReturnType<typeof runFit>>((resolve, reject) => {
        setTimeout(() => {
          try {
            resolve(runFit(xs, ys, fitType, degree, userFormula, userParams));
          } catch (e) {
            reject(e);
          }
        }, 0);
      });

      const paramNames = fitType === 'UserDefined' && userParams ? userParams : getFitParamNames(fitType, degree);
      const fitParams: FitParam[] = paramNames.map((name, i) => ({
        name,
        value: result.params[i]?.value ?? 0,
        error: result.params[i]?.error,
        fixed: false,
      }));

      const newFit: FitSelection = {
        id: uuidv4(),
        datasetId: selectedLayer.datasetId,
        layerId: selectedLayer.id,
        selectedIndices: [...ui.fitSelectedIndices],
        fitType,
        polynomialDegree: degree,
        params: fitParams,
        result,
        userFormula: fitType === 'UserDefined' ? userFormula : undefined,
        style: { color: fitColor, width: fitWidth, dash: fitDash, opacity: 1 },
        label: fitLabel || `${fitType} Fit`,
        visible: true,
      };

      addFit(newFit);
    } catch (e: any) {
      setError(e?.message || 'Fit failed');
    } finally {
      setIsRunning(false);
    }
  };

  const bg = dark ? 'bg-slate-900' : 'bg-white';
  const text = dark ? 'text-slate-200' : 'text-gray-800';
  const inputClass = `w-full px-2 py-1 rounded border text-xs ${dark ? 'bg-slate-700 border-slate-600 text-slate-200' : 'bg-white border-gray-300 text-gray-800'}`;
  const sectionHeader = `text-[10px] font-bold uppercase tracking-wider mb-1 mt-3 ${dark ? 'text-slate-500' : 'text-gray-400'}`;

  return (
    <div className={`flex flex-col h-full ${bg} ${text}`}>
      {/* Header */}
      <div className={`px-3 py-2 border-b text-xs font-semibold flex items-center justify-between ${dark ? 'border-slate-700 text-slate-300' : 'border-gray-200 text-gray-700'}`}>
        <span>Curve Fitting</span>
        <span className={`text-[10px] ${dark ? 'text-slate-500' : 'text-gray-400'}`}>
          {ui.fitSelectedIndices.length} pts selected
        </span>
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-2">
        {/* Layer selection hint */}
        {!selectedLayer && (
          <div className={`p-2 rounded border text-xs ${dark ? 'border-yellow-700/50 bg-yellow-900/20 text-yellow-400' : 'border-yellow-200 bg-yellow-50 text-yellow-700'}`}>
            ⚠ Select a layer from the Layer Manager (left panel) first
          </div>
        )}

        {selectedLayer && (
          <div className={`p-2 rounded text-[10px] ${dark ? 'bg-slate-700/30 text-slate-400' : 'bg-gray-50 text-gray-500'}`}>
            Layer: <b className="text-blue-400">{selectedLayer.style.name}</b> · {dataset?.name}
          </div>
        )}

        {/* Point Selection */}
        <div>
          <div className={sectionHeader}>Point Selection</div>
          <div className="grid grid-cols-2 gap-1">
            <button
              onClick={handleSelectAll}
              className={`py-1 rounded text-xs border transition-colors ${selectionMode === 'all' ? 'bg-blue-600 text-white border-blue-500' : dark ? 'border-slate-600 hover:bg-slate-700' : 'border-gray-300 hover:bg-gray-50'}`}
            >
              Select All
            </button>
            <button
              onClick={handleClearSelection}
              className={`py-1 rounded text-xs border transition-colors ${dark ? 'border-slate-600 hover:bg-slate-700' : 'border-gray-300 hover:bg-gray-50'}`}
            >
              Clear
            </button>
            <button
              onClick={() => setSelectionMode(s => s === 'point' ? 'none' : 'point')}
              className={`py-1 rounded text-xs border transition-colors ${selectionMode === 'point' ? 'bg-green-700 text-white border-green-600' : dark ? 'border-slate-600 hover:bg-slate-700' : 'border-gray-300 hover:bg-gray-50'}`}
              title="Click points on the plot to select/deselect"
            >
              ● Click-Select
            </button>
            <button
              onClick={() => setSelectionMode(s => s === 'box' ? 'none' : 'box')}
              className={`py-1 rounded text-xs border transition-colors ${selectionMode === 'box' ? 'bg-green-700 text-white border-green-600' : dark ? 'border-slate-600 hover:bg-slate-700' : 'border-gray-300 hover:bg-gray-50'}`}
              title="Use Plotly's box select on the plot"
            >
              ⬜ Box-Select
            </button>
            <button
              onClick={() => setSelectionMode(s => s === 'lasso' ? 'none' : 'lasso')}
              className={`py-1 rounded text-xs border transition-colors col-span-2 ${selectionMode === 'lasso' ? 'bg-purple-700 text-white border-purple-600' : dark ? 'border-slate-600 hover:bg-slate-700' : 'border-gray-300 hover:bg-gray-50'}`}
              title="Use Plotly's lasso select on the plot"
            >
              ◌ Lasso-Select
            </button>
          </div>

          {/* Table row selection */}
          {dataset && (
            <div className="mt-2">
              <div className={`text-[10px] mb-1 ${dark ? 'text-slate-500' : 'text-gray-400'}`}>
                Click rows below (Ctrl+click multi, Shift+click range):
              </div>
              <div className={`max-h-32 overflow-y-auto rounded border text-[10px] font-mono ${dark ? 'border-slate-700' : 'border-gray-200'}`}>
                {dataset.rows.slice(0, 200).map((row, idx) => {
                   const xIdx2 = dataset.columns.findIndex(c => c.id === (selectedLayer?.xColId ?? ''));
                   const yIdx2 = dataset.columns.findIndex(c => c.id === (selectedLayer?.yColId ?? ''));
                  const isSelected = ui.fitSelectedIndices.includes(idx);
                  return (
                    <div
                      key={idx}
                      className={`flex gap-2 px-2 py-0.5 cursor-pointer select-none transition-colors ${
                        isSelected
                          ? dark ? 'bg-blue-900/60 text-blue-300' : 'bg-blue-50 text-blue-700'
                          : dark ? 'hover:bg-slate-700/50' : 'hover:bg-gray-50'
                      }`}
                      onClick={() => toggleFitIndex(idx)}
                    >
                      <span className={dark ? 'text-slate-600' : 'text-gray-400'}>{idx + 1}</span>
                      <span>{typeof row[xIdx2] === 'number' ? (row[xIdx2] as number).toPrecision(5) : row[xIdx2]}</span>
                      <span className={dark ? 'text-yellow-400' : 'text-yellow-700'}>{typeof row[yIdx2] === 'number' ? (row[yIdx2] as number).toPrecision(5) : row[yIdx2]}</span>
                      {isSelected && <span className="ml-auto text-blue-400">✓</span>}
                    </div>
                  );
                })}
                {dataset.rows.length > 200 && (
                  <div className={`px-2 py-1 text-center ${dark ? 'text-slate-600' : 'text-gray-400'}`}>
                    … showing first 200 rows
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Fit Type */}
        <div>
          <div className={sectionHeader}>Fit Type</div>
          <select
            className={inputClass}
            value={fitType}
            onChange={e => setFitType(e.target.value as FitType)}
          >
            {FIT_TYPES.map(ft => <option key={ft.value} value={ft.value}>{ft.label}</option>)}
          </select>

          {fitType === 'Polynomial' && (
            <div className="flex items-center gap-2 mt-1">
              <label className={`text-xs ${dark ? 'text-slate-400' : 'text-gray-500'}`}>Degree:</label>
              <input
                type="number"
                className={`w-16 ${inputClass}`}
                value={degree}
                min={1}
                max={20}
                onChange={e => setDegree(parseInt(e.target.value) || 2)}
              />
            </div>
          )}

          {fitType === 'UserDefined' && (
            <div className="mt-2 space-y-1">
              <label className={`text-xs block ${dark ? 'text-slate-400' : 'text-gray-500'}`}>Formula (use x for variable):</label>
              <input
                type="text"
                className={inputClass}
                value={userFormula}
                onChange={e => setUserFormula(e.target.value)}
                placeholder="e.g. a*exp(-b*x)+c"
              />
              <label className={`text-xs block ${dark ? 'text-slate-400' : 'text-gray-500'}`}>Parameters (comma-separated):</label>
              <input
                type="text"
                className={inputClass}
                value={userParamStr}
                onChange={e => setUserParamStr(e.target.value)}
                placeholder="a,b,c"
              />
            </div>
          )}
        </div>

        {/* Fit Style */}
        <div>
          <div className={sectionHeader}>Fit Curve Style</div>
          <div className="space-y-1">
            <div className="grid grid-cols-2 gap-1 items-center">
              <label className={`text-[11px] ${dark ? 'text-slate-400' : 'text-gray-500'}`}>Label</label>
              <input type="text" className={inputClass} value={fitLabel} onChange={e => setFitLabel(e.target.value)} placeholder="Auto" />
            </div>
            <div className="grid grid-cols-2 gap-1 items-center">
              <label className={`text-[11px] ${dark ? 'text-slate-400' : 'text-gray-500'}`}>Color</label>
              <input type="color" value={fitColor} onChange={e => setFitColor(e.target.value)} className="w-full h-6" />
            </div>
            <div className="grid grid-cols-2 gap-1 items-center">
              <label className={`text-[11px] ${dark ? 'text-slate-400' : 'text-gray-500'}`}>Width</label>
              <input type="number" className={inputClass} value={fitWidth} min={0.5} max={10} step={0.5} onChange={e => setFitWidth(parseFloat(e.target.value))} />
            </div>
            <div className="grid grid-cols-2 gap-1 items-center">
              <label className={`text-[11px] ${dark ? 'text-slate-400' : 'text-gray-500'}`}>Style</label>
              <select className={inputClass} value={fitDash} onChange={e => setFitDash(e.target.value)}>
                <option value="solid">Solid</option>
                <option value="dash">Dashed</option>
                <option value="dot">Dotted</option>
                <option value="dashdot">Dash-Dot</option>
              </select>
            </div>
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className={`p-2 rounded border text-xs ${dark ? 'border-red-700/50 bg-red-900/20 text-red-400' : 'border-red-200 bg-red-50 text-red-700'}`}>
            ✕ {error}
          </div>
        )}

        {/* Run Button */}
        <button
          onClick={handleRunFit}
          disabled={isRunning || !selectedLayer}
          className={`w-full py-2 rounded font-medium text-sm transition-colors ${
            isRunning ? 'bg-slate-700 text-slate-400 cursor-not-allowed' :
            !selectedLayer ? 'bg-slate-700 text-slate-500 cursor-not-allowed' :
            'bg-blue-600 hover:bg-blue-500 text-white'
          }`}
        >
          {isRunning ? '⟳ Running Fit...' : '▶ Run Fit'}
        </button>

        {/* Fit Results */}
        {project.fits.length > 0 && (
          <div>
            <div className={sectionHeader}>Fit Results ({project.fits.length})</div>
            <div className="space-y-2">
              {project.fits.map((fit, i) => (
                <FitResultCard key={fit.id} fit={fit} index={i} isDark={dark} />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const FitResultCard: React.FC<{ fit: FitSelection; index: number; isDark: boolean }> = ({ fit, index, isDark }) => {
  const { removeFit, updateFit } = useProjectStore();
  const [open, setOpen] = useState(true);

  return (
    <div className={`rounded border ${isDark ? 'border-slate-700 bg-slate-800/50' : 'border-gray-200 bg-gray-50'}`}>
      <div
        className={`flex items-center gap-2 px-2 py-1.5 cursor-pointer ${isDark ? 'hover:bg-slate-700/50' : 'hover:bg-gray-100'}`}
        onClick={() => setOpen(o => !o)}
      >
        <div className="w-3 h-0.5 flex-shrink-0" style={{ backgroundColor: fit.style.color }} />
        <span className={`text-xs font-medium flex-1 truncate ${isDark ? 'text-slate-300' : 'text-gray-700'}`}>
          {fit.label || `Fit ${index + 1}`}
        </span>
        {fit.result && (
          <span className="text-[10px] text-green-400">R²={fit.result.rSquared.toFixed(4)}</span>
        )}
        <button
          onClick={e => { e.stopPropagation(); updateFit(fit.id, { visible: !fit.visible }); }}
          className={`text-xs ${fit.visible ? 'text-blue-400' : 'text-slate-600'}`}
        >
          {fit.visible ? '◉' : '○'}
        </button>
        <button
          onClick={e => { e.stopPropagation(); removeFit(fit.id); }}
          className="text-xs text-slate-500 hover:text-red-400"
        >✕</button>
        <span className="text-[10px]">{open ? '▼' : '▶'}</span>
      </div>

      {open && fit.result && (
        <div className={`px-3 pb-2 text-[10px] font-mono ${isDark ? 'text-slate-400' : 'text-gray-600'}`}>
          <div className={`mb-1 text-xs italic ${isDark ? 'text-slate-300' : 'text-gray-700'}`}>{fit.result.equation}</div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-0.5">
            <span>R²:</span><span className="text-green-400">{fit.result.rSquared.toFixed(6)}</span>
            <span>RMSE:</span><span>{fit.result.rmse.toFixed(4)}</span>
            <span>SSE:</span><span>{fit.result.sse.toExponential(3)}</span>
            <span>Converged:</span><span className={fit.result.converged ? 'text-green-400' : 'text-red-400'}>{fit.result.converged ? 'Yes' : 'No'}</span>
            <span>Iterations:</span><span>{fit.result.iterations}</span>
          </div>
          <div className={`mt-1 pt-1 border-t ${isDark ? 'border-slate-700' : 'border-gray-200'}`}>
            {fit.result.params.map(p => (
              <div key={p.name} className="flex gap-2">
                <span className="text-blue-400 w-12 truncate">{p.name}:</span>
                <span>{p.value.toPrecision(6)}</span>
                {p.error !== undefined && <span className="text-slate-500">± {p.error.toPrecision(3)}</span>}
              </div>
            ))}
          </div>
          {fit.selectedIndices.length > 0 && (
            <div className={`mt-1 text-[9px] ${isDark ? 'text-slate-600' : 'text-gray-400'}`}>
              Using {fit.selectedIndices.length} selected points
            </div>
          )}
        </div>
      )}
    </div>
  );
};
