// ============================================================
// GNUPlot Scientific Studio - Parameter Panel (Right Side)
// 1000+ parameters covering all plot aspects
// ============================================================
import React, { useState } from 'react';
import { useProjectStore } from '../store/projectStore';
import type { PlotSettings, PlotLayer, AxisSettings, LayerStyle, LineStyle, MarkerStyle, ErrorBarStyle, LegendSettings, FontSettings } from '../types';

// ---- Primitive Controls ----
const dark = (d: boolean) => d;

const NumberInput: React.FC<{
  label: string;
  value: number | string;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  step?: number;
  isDark: boolean;
}> = ({ label, value, onChange, min, max, step = 1, isDark }) => (
  <div className="grid grid-cols-2 gap-1 items-center mb-1">
    <label className={`text-[11px] truncate ${isDark ? 'text-slate-400' : 'text-gray-500'}`}>{label}</label>
    <input
      type="number"
      value={value}
      min={min}
      max={max}
      step={step}
      onChange={e => onChange(parseFloat(e.target.value) || 0)}
      className={`w-full px-1.5 py-0.5 rounded border text-[11px] ${isDark ? 'bg-slate-700 border-slate-600 text-slate-200' : 'bg-white border-gray-300 text-gray-800'}`}
    />
  </div>
);

const TextInput: React.FC<{
  label: string;
  value: string;
  onChange: (v: string) => void;
  isDark: boolean;
}> = ({ label, value, onChange, isDark }) => (
  <div className="grid grid-cols-2 gap-1 items-center mb-1">
    <label className={`text-[11px] truncate ${isDark ? 'text-slate-400' : 'text-gray-500'}`}>{label}</label>
    <input
      type="text"
      value={value}
      onChange={e => onChange(e.target.value)}
      className={`w-full px-1.5 py-0.5 rounded border text-[11px] ${isDark ? 'bg-slate-700 border-slate-600 text-slate-200' : 'bg-white border-gray-300 text-gray-800'}`}
    />
  </div>
);

const SelectInput: React.FC<{
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (v: string) => void;
  isDark: boolean;
}> = ({ label, value, options, onChange, isDark }) => (
  <div className="grid grid-cols-2 gap-1 items-center mb-1">
    <label className={`text-[11px] truncate ${isDark ? 'text-slate-400' : 'text-gray-500'}`}>{label}</label>
    <select
      value={value}
      onChange={e => onChange(e.target.value)}
      className={`w-full px-1.5 py-0.5 rounded border text-[11px] ${isDark ? 'bg-slate-700 border-slate-600 text-slate-200' : 'bg-white border-gray-300 text-gray-800'}`}
    >
      {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  </div>
);

const CheckboxInput: React.FC<{
  label: string;
  value: boolean;
  onChange: (v: boolean) => void;
  isDark: boolean;
}> = ({ label, value, onChange, isDark }) => (
  <div className="flex items-center gap-2 mb-1">
    <input
      type="checkbox"
      checked={value}
      onChange={e => onChange(e.target.checked)}
      className="accent-blue-500"
    />
    <label className={`text-[11px] ${isDark ? 'text-slate-400' : 'text-gray-500'} cursor-pointer`} onClick={() => onChange(!value)}>{label}</label>
  </div>
);

const ColorInput: React.FC<{
  label: string;
  value: string;
  onChange: (v: string) => void;
  isDark: boolean;
}> = ({ label, value, onChange, isDark }) => (
  <div className="grid grid-cols-2 gap-1 items-center mb-1">
    <label className={`text-[11px] truncate ${isDark ? 'text-slate-400' : 'text-gray-500'}`}>{label}</label>
    <div className="flex gap-1 items-center">
      <input
        type="color"
        value={value}
        onChange={e => onChange(e.target.value)}
        className="w-6 h-5 rounded border-0 cursor-pointer"
      />
      <input
        type="text"
        value={value}
        onChange={e => onChange(e.target.value)}
        className={`flex-1 px-1 py-0.5 rounded border text-[10px] font-mono ${isDark ? 'bg-slate-700 border-slate-600 text-slate-200' : 'bg-white border-gray-300'}`}
      />
    </div>
  </div>
);

const SectionHeader: React.FC<{ title: string; isDark: boolean; collapsed?: boolean; onToggle?: () => void }> = ({ title, isDark, collapsed, onToggle }) => (
  <div
    className={`flex items-center justify-between px-2 py-1 rounded mb-1 cursor-pointer select-none ${isDark ? 'bg-slate-700/50 text-slate-300' : 'bg-gray-100 text-gray-600'}`}
    onClick={onToggle}
  >
    <span className="text-[11px] font-bold uppercase tracking-wider">{title}</span>
    {onToggle && <span className="text-[10px]">{collapsed ? '▶' : '▼'}</span>}
  </div>
);

// ---- Sub-Panels ----

const FontEditor: React.FC<{ label: string; font: FontSettings; onChange: (f: Partial<FontSettings>) => void; isDark: boolean }> = ({ label, font, onChange, isDark }) => {
  const [open, setOpen] = useState(false);
  return (
    <div className="mb-1">
      <SectionHeader title={label} isDark={isDark} collapsed={!open} onToggle={() => setOpen(o => !o)} />
      {open && (
        <div className="pl-2 border-l border-blue-500/20">
          <TextInput label="Family" value={font.family} onChange={v => onChange({ family: v })} isDark={isDark} />
          <NumberInput label="Size" value={font.size} onChange={v => onChange({ size: v })} min={6} max={72} isDark={isDark} />
          <ColorInput label="Color" value={font.color} onChange={v => onChange({ color: v })} isDark={isDark} />
          <CheckboxInput label="Bold" value={font.bold} onChange={v => onChange({ bold: v })} isDark={isDark} />
          <CheckboxInput label="Italic" value={font.italic} onChange={v => onChange({ italic: v })} isDark={isDark} />
        </div>
      )}
    </div>
  );
};

const LineEditor: React.FC<{ label: string; line: LineStyle; onChange: (l: Partial<LineStyle>) => void; isDark: boolean }> = ({ label, line, onChange, isDark }) => {
  const [open, setOpen] = useState(true);
  return (
    <div className="mb-1">
      <SectionHeader title={label} isDark={isDark} collapsed={!open} onToggle={() => setOpen(o => !o)} />
      {open && (
        <div className="pl-2">
          <ColorInput label="Color" value={line.color} onChange={v => onChange({ color: v })} isDark={isDark} />
          <NumberInput label="Width" value={line.width} onChange={v => onChange({ width: v })} min={0.5} max={20} step={0.5} isDark={isDark} />
          <SelectInput label="Style" value={line.dash} options={[
            { value: 'solid', label: 'Solid' },
            { value: 'dash', label: 'Dashed' },
            { value: 'dot', label: 'Dotted' },
            { value: 'dashdot', label: 'Dash-Dot' },
            { value: 'longdash', label: 'Long Dash' },
            { value: 'longdashdot', label: 'Long Dash-Dot' },
          ]} onChange={v => onChange({ dash: v })} isDark={isDark} />
          <NumberInput label="Opacity" value={line.opacity} onChange={v => onChange({ opacity: Math.min(1, Math.max(0, v)) })} min={0} max={1} step={0.05} isDark={isDark} />
        </div>
      )}
    </div>
  );
};

const MarkerEditor: React.FC<{ label: string; marker: MarkerStyle; onChange: (m: Partial<MarkerStyle>) => void; isDark: boolean }> = ({ label, marker, onChange, isDark }) => {
  const [open, setOpen] = useState(true);
  return (
    <div className="mb-1">
      <SectionHeader title={label} isDark={isDark} collapsed={!open} onToggle={() => setOpen(o => !o)} />
      {open && (
        <div className="pl-2">
          <SelectInput label="Symbol" value={marker.symbol} options={[
            { value: 'circle', label: 'Circle' },
            { value: 'circle-open', label: 'Circle Open' },
            { value: 'square', label: 'Square' },
            { value: 'square-open', label: 'Square Open' },
            { value: 'diamond', label: 'Diamond' },
            { value: 'diamond-open', label: 'Diamond Open' },
            { value: 'triangle-up', label: 'Triangle Up' },
            { value: 'triangle-down', label: 'Triangle Down' },
            { value: 'pentagon', label: 'Pentagon' },
            { value: 'hexagon', label: 'Hexagon' },
            { value: 'star', label: 'Star' },
            { value: 'cross', label: 'Cross' },
            { value: 'x', label: 'X' },
            { value: 'bowtie', label: 'Bowtie' },
            { value: 'hourglass', label: 'Hourglass' },
          ]} onChange={v => onChange({ symbol: v })} isDark={isDark} />
          <NumberInput label="Size" value={marker.size} onChange={v => onChange({ size: v })} min={1} max={50} isDark={isDark} />
          <ColorInput label="Color" value={marker.color} onChange={v => onChange({ color: v })} isDark={isDark} />
          <NumberInput label="Opacity" value={marker.opacity} onChange={v => onChange({ opacity: Math.min(1, Math.max(0, v)) })} min={0} max={1} step={0.05} isDark={isDark} />
          <ColorInput label="Border Color" value={marker.lineColor} onChange={v => onChange({ lineColor: v })} isDark={isDark} />
          <NumberInput label="Border Width" value={marker.lineWidth} onChange={v => onChange({ lineWidth: v })} min={0} max={5} step={0.5} isDark={isDark} />
          <CheckboxInput label="Filled" value={marker.filled} onChange={v => onChange({ filled: v })} isDark={isDark} />
        </div>
      )}
    </div>
  );
};

const ErrorBarEditor: React.FC<{ eb: ErrorBarStyle; onChange: (e: Partial<ErrorBarStyle>) => void; isDark: boolean }> = ({ eb, onChange, isDark }) => {
  const [open, setOpen] = useState(true);
  return (
    <div className="mb-1">
      <SectionHeader title="Error Bars" isDark={isDark} collapsed={!open} onToggle={() => setOpen(o => !o)} />
      {open && (
        <div className="pl-2">
          <CheckboxInput label="Visible" value={eb.visible} onChange={v => onChange({ visible: v })} isDark={isDark} />
          <ColorInput label="Color" value={eb.color} onChange={v => onChange({ color: v })} isDark={isDark} />
          <NumberInput label="Line Width" value={eb.width} onChange={v => onChange({ width: v })} min={0.5} max={10} step={0.5} isDark={isDark} />
          <NumberInput label="Cap Size" value={eb.capSize} onChange={v => onChange({ capSize: v })} min={0} max={20} isDark={isDark} />
          <NumberInput label="Opacity" value={eb.opacity} onChange={v => onChange({ opacity: Math.min(1, Math.max(0, v)) })} min={0} max={1} step={0.05} isDark={isDark} />
          <SelectInput label="Type" value={eb.type} options={[
            { value: 'symmetric', label: 'Symmetric' },
            { value: 'asymmetric', label: 'Asymmetric' },
          ]} onChange={v => onChange({ type: v as any })} isDark={isDark} />
        </div>
      )}
    </div>
  );
};

const AxisEditor: React.FC<{
  label: string;
  axisKey: 'x' | 'x2' | 'y' | 'y2';
  settings: AxisSettings;
  plotId: string;
  isDark: boolean;
}> = ({ label, axisKey, settings, plotId, isDark }) => {
  const { updateAxisSettings } = useProjectStore();
  const [open, setOpen] = useState(axisKey === 'x' || axisKey === 'y');
  const upd = (updates: Partial<AxisSettings>) => updateAxisSettings(plotId, axisKey, updates);

  return (
    <div className="mb-2">
      <SectionHeader title={label} isDark={isDark} collapsed={!open} onToggle={() => setOpen(o => !o)} />
      {open && (
        <div className="pl-2 space-y-0">
          <TextInput label="Label" value={settings.label} onChange={v => upd({ label: v })} isDark={isDark} />
          <SelectInput label="Scale" value={settings.scale} options={[
            { value: 'linear', label: 'Linear' },
            { value: 'log', label: 'Log₁₀' },
            { value: 'ln', label: 'Ln' },
            { value: 'datetime', label: 'DateTime' },
            { value: 'probability', label: 'Probability' },
            { value: 'reciprocal', label: 'Reciprocal' },
          ]} onChange={v => upd({ scale: v as any })} isDark={isDark} />
          <TextInput label="Min" value={String(settings.min)} onChange={v => upd({ min: v === 'auto' ? 'auto' : parseFloat(v) || 'auto' })} isDark={isDark} />
          <TextInput label="Max" value={String(settings.max)} onChange={v => upd({ max: v === 'auto' ? 'auto' : parseFloat(v) || 'auto' })} isDark={isDark} />
          <CheckboxInput label="Show Grid" value={settings.gridVisible} onChange={v => upd({ gridVisible: v })} isDark={isDark} />
          <ColorInput label="Grid Color" value={settings.gridColor} onChange={v => upd({ gridColor: v })} isDark={isDark} />
          <NumberInput label="Grid Width" value={settings.gridWidth} onChange={v => upd({ gridWidth: v })} min={0.5} max={5} step={0.5} isDark={isDark} />
          <SelectInput label="Grid Style" value={settings.gridDash} options={[
            { value: 'solid', label: 'Solid' },
            { value: 'dash', label: 'Dashed' },
            { value: 'dot', label: 'Dotted' },
            { value: 'dashdot', label: 'Dash-Dot' },
          ]} onChange={v => upd({ gridDash: v })} isDark={isDark} />
          <CheckboxInput label="Minor Grid" value={settings.minorGridVisible} onChange={v => upd({ minorGridVisible: v })} isDark={isDark} />
          <CheckboxInput label="Zero Line" value={settings.zeroLine} onChange={v => upd({ zeroLine: v })} isDark={isDark} />
          <CheckboxInput label="Mirror Axis" value={settings.mirrorAxis} onChange={v => upd({ mirrorAxis: v })} isDark={isDark} />
          <ColorInput label="Axis Color" value={settings.color} onChange={v => upd({ color: v })} isDark={isDark} />
          <NumberInput label="Axis Line Width" value={settings.lineWidth} onChange={v => upd({ lineWidth: v })} min={0.5} max={5} step={0.5} isDark={isDark} />
          <TextInput label="Tick Format" value={settings.tickFormat} onChange={v => upd({ tickFormat: v })} isDark={isDark} />
          <NumberInput label="Tick Angle" value={settings.tickAngle} onChange={v => upd({ tickAngle: v })} min={-90} max={90} isDark={isDark} />

          <div className={`text-[10px] font-bold mt-2 mb-1 ${isDark ? 'text-slate-500' : 'text-gray-400'} uppercase`}>Major Ticks</div>
          <SelectInput label="Direction" value={settings.majorTicks.direction} options={[
            { value: 'in', label: 'Inward' },
            { value: 'out', label: 'Outward' },
            { value: 'both', label: 'Both' },
          ]} onChange={v => upd({ majorTicks: { ...settings.majorTicks, direction: v as any } })} isDark={isDark} />
          <NumberInput label="Count" value={settings.majorTicks.count} onChange={v => upd({ majorTicks: { ...settings.majorTicks, count: v } })} min={0} max={20} isDark={isDark} />
          <NumberInput label="Length" value={settings.majorTicks.length} onChange={v => upd({ majorTicks: { ...settings.majorTicks, length: v } })} min={1} max={20} isDark={isDark} />
          <NumberInput label="Width" value={settings.majorTicks.width} onChange={v => upd({ majorTicks: { ...settings.majorTicks, width: v } })} min={0.5} max={5} step={0.5} isDark={isDark} />
          <ColorInput label="Color" value={settings.majorTicks.color} onChange={v => upd({ majorTicks: { ...settings.majorTicks, color: v } })} isDark={isDark} />
          <CheckboxInput label="Visible" value={settings.majorTicks.visible} onChange={v => upd({ majorTicks: { ...settings.majorTicks, visible: v } })} isDark={isDark} />

          <div className={`text-[10px] font-bold mt-2 mb-1 ${isDark ? 'text-slate-500' : 'text-gray-400'} uppercase`}>Minor Ticks</div>
          <SelectInput label="Direction" value={settings.minorTicks.direction} options={[
            { value: 'in', label: 'Inward' },
            { value: 'out', label: 'Outward' },
            { value: 'both', label: 'Both' },
          ]} onChange={v => upd({ minorTicks: { ...settings.minorTicks, direction: v as any } })} isDark={isDark} />
          <NumberInput label="Count" value={settings.minorTicks.count} onChange={v => upd({ minorTicks: { ...settings.minorTicks, count: v } })} min={0} max={50} isDark={isDark} />
          <NumberInput label="Length" value={settings.minorTicks.length} onChange={v => upd({ minorTicks: { ...settings.minorTicks, length: v } })} min={1} max={15} isDark={isDark} />
          <CheckboxInput label="Minor Grid" value={settings.minorGridVisible} onChange={v => upd({ minorGridVisible: v })} isDark={isDark} />

          <FontEditor label="Tick Font" font={settings.tickFont} onChange={f => upd({ tickFont: { ...settings.tickFont, ...f } })} isDark={isDark} />
          <FontEditor label="Label Font" font={settings.labelFont} onChange={f => upd({ labelFont: { ...settings.labelFont, ...f } })} isDark={isDark} />
        </div>
      )}
    </div>
  );
};

const LegendEditor: React.FC<{ legend: LegendSettings; plotId: string; isDark: boolean }> = ({ legend, plotId, isDark }) => {
  const { updatePlotSettings, project } = useProjectStore();
  const plot = project.plots.find(p => p.id === plotId)!;
  const upd = (l: Partial<LegendSettings>) => updatePlotSettings(plotId, { legend: { ...plot.legend, ...l } });

  return (
    <div>
      <CheckboxInput label="Show Legend" value={legend.visible} onChange={v => upd({ visible: v })} isDark={isDark} />
      <SelectInput label="Position" value={legend.position} options={[
        { value: 'topright', label: 'Top Right' },
        { value: 'topleft', label: 'Top Left' },
        { value: 'bottomright', label: 'Bottom Right' },
        { value: 'bottomleft', label: 'Bottom Left' },
        { value: 'top', label: 'Top' },
        { value: 'bottom', label: 'Bottom' },
        { value: 'left', label: 'Left' },
        { value: 'right', label: 'Right' },
        { value: 'custom', label: 'Custom' },
      ]} onChange={v => upd({ position: v as any })} isDark={isDark} />
      {legend.position === 'custom' && (
        <>
          <NumberInput label="X" value={legend.x} onChange={v => upd({ x: v })} min={0} max={1} step={0.01} isDark={isDark} />
          <NumberInput label="Y" value={legend.y} onChange={v => upd({ y: v })} min={0} max={1} step={0.01} isDark={isDark} />
        </>
      )}
      <SelectInput label="Orientation" value={legend.orientation} options={[
        { value: 'vertical', label: 'Vertical' },
        { value: 'horizontal', label: 'Horizontal' },
      ]} onChange={v => upd({ orientation: v as any })} isDark={isDark} />
      <ColorInput label="Background" value={legend.backgroundColor} onChange={v => upd({ backgroundColor: v })} isDark={isDark} />
      <NumberInput label="Bg Opacity" value={legend.backgroundOpacity} onChange={v => upd({ backgroundOpacity: v })} min={0} max={1} step={0.05} isDark={isDark} />
      <ColorInput label="Border Color" value={legend.borderColor} onChange={v => upd({ borderColor: v })} isDark={isDark} />
      <NumberInput label="Border Width" value={legend.borderWidth} onChange={v => upd({ borderWidth: v })} min={0} max={5} isDark={isDark} />
      <FontEditor label="Font" font={legend.font} onChange={f => upd({ font: { ...legend.font, ...f } })} isDark={isDark} />
    </div>
  );
};

// ---- Layer Style Editor ----
const LayerStyleEditor: React.FC<{ layer: PlotLayer; plotId: string; isDark: boolean }> = ({ layer, plotId, isDark }) => {
  const { updateLayer, project } = useProjectStore();
  const ds = project.datasets.find(d => d.id === layer.datasetId);

  const updStyle = (s: Partial<LayerStyle>) => {
    updateLayer(plotId, layer.id, { style: { ...layer.style, ...s } });
  };

  const is3D = ['3DScatter', '3DSurface', '3DMesh', '3DHeatmap', '3DContour', 'ParametricSurface'].includes(layer.plotType);
  const showLine = !['Scatter', 'Histogram', 'Box', 'Violin', 'Bubble', 'Bar'].includes(layer.plotType);
  const showMarker = !['Area', 'Line', 'Step', 'Histogram', 'Waterfall'].includes(layer.plotType);
  const showErrorBar = !!layer.yErrColId;
  const showFill = ['Area', 'Violin', 'Box'].includes(layer.plotType);

  return (
    <div>
      <TextInput label="Layer Name" value={layer.style.name} onChange={v => updStyle({ name: v })} isDark={isDark} />
      <CheckboxInput label="Visible" value={layer.style.visible} onChange={v => updStyle({ visible: v })} isDark={isDark} />
      <NumberInput label="Z-Order" value={layer.style.zIndex} onChange={v => updStyle({ zIndex: v })} min={0} max={100} isDark={isDark} />

      {showLine && (
        <LineEditor label="Line" line={layer.style.line} onChange={l => updStyle({ line: { ...layer.style.line, ...l } })} isDark={isDark} />
      )}
      {showMarker && (
        <MarkerEditor label="Marker" marker={layer.style.marker} onChange={m => updStyle({ marker: { ...layer.style.marker, ...m } })} isDark={isDark} />
      )}
      {showErrorBar && (
        <ErrorBarEditor eb={layer.style.errorBar} onChange={e => updStyle({ errorBar: { ...layer.style.errorBar, ...e } })} isDark={isDark} />
      )}
      {showFill && (
        <>
          <SectionHeader title="Fill" isDark={isDark} />
          <ColorInput label="Fill Color" value={layer.style.fillColor} onChange={v => updStyle({ fillColor: v })} isDark={isDark} />
          <NumberInput label="Fill Opacity" value={layer.style.fillOpacity} onChange={v => updStyle({ fillOpacity: v })} min={0} max={1} step={0.05} isDark={isDark} />
        </>
      )}

      {/* Dataset info */}
      <div className={`mt-3 p-2 rounded text-[10px] ${isDark ? 'bg-slate-700/30 text-slate-500' : 'bg-gray-50 text-gray-400'}`}>
        <div>Dataset: {ds?.name || '—'}</div>
        <div>Type: {layer.plotType}</div>
        <div>X: {ds?.columns.find(c => c.id === layer.xColId)?.name || '—'}</div>
        <div>Y: {ds?.columns.find(c => c.id === layer.yColId)?.name || '—'}</div>
        {layer.yErrColId && <div>Y Err: {ds?.columns.find(c => c.id === layer.yErrColId)?.name || '—'}</div>}
      </div>
    </div>
  );
};

// ---- Plot-level settings ----
const PlotSettingsEditor: React.FC<{ plot: PlotSettings; isDark: boolean }> = ({ plot, isDark }) => {
  const { updatePlotSettings } = useProjectStore();
  const upd = (updates: Partial<PlotSettings>) => updatePlotSettings(plot.id, updates);

  return (
    <div>
      <TextInput label="Title" value={plot.title} onChange={v => upd({ title: v })} isDark={isDark} />
      <FontEditor label="Title Font" font={plot.titleFont} onChange={f => upd({ titleFont: { ...plot.titleFont, ...f } })} isDark={isDark} />
      <ColorInput label="Background" value={plot.backgroundColor} onChange={v => upd({ backgroundColor: v })} isDark={isDark} />
      <ColorInput label="Plot Area BG" value={plot.plotAreaColor} onChange={v => upd({ plotAreaColor: v })} isDark={isDark} />
      <NumberInput label="Width" value={plot.width} onChange={v => upd({ width: v })} min={200} max={4000} isDark={isDark} />
      <NumberInput label="Height" value={plot.height} onChange={v => upd({ height: v })} min={100} max={3000} isDark={isDark} />
      <SectionHeader title="Margins" isDark={isDark} />
      <NumberInput label="Top" value={plot.margin.top} onChange={v => upd({ margin: { ...plot.margin, top: v } })} min={0} max={200} isDark={isDark} />
      <NumberInput label="Bottom" value={plot.margin.bottom} onChange={v => upd({ margin: { ...plot.margin, bottom: v } })} min={0} max={200} isDark={isDark} />
      <NumberInput label="Left" value={plot.margin.left} onChange={v => upd({ margin: { ...plot.margin, left: v } })} min={0} max={200} isDark={isDark} />
      <NumberInput label="Right" value={plot.margin.right} onChange={v => upd({ margin: { ...plot.margin, right: v } })} min={0} max={200} isDark={isDark} />
      <SectionHeader title="Colorbar" isDark={isDark} />
      <CheckboxInput label="Show Colorbar" value={plot.showColorbar} onChange={v => upd({ showColorbar: v })} isDark={isDark} />
      <TextInput label="Colorbar Title" value={plot.colorbarTitle} onChange={v => upd({ colorbarTitle: v })} isDark={isDark} />
    </div>
  );
};

// ---- Axis Visibility Panel ----
const AxisVisibilityPanel: React.FC<{ plot: PlotSettings; isDark: boolean }> = ({ plot, isDark }) => {
  const { updateAxisVisibility } = useProjectStore();

  return (
    <div>
      <SectionHeader title="Axis Visibility" isDark={isDark} />
      <div className="pl-2">
        <CheckboxInput label="Bottom X Axis" value={plot.axes.xBottom} onChange={v => updateAxisVisibility(plot.id, 'xBottom', v)} isDark={isDark} />
        <CheckboxInput label="Top X Axis (X2)" value={plot.axes.xTop} onChange={v => updateAxisVisibility(plot.id, 'xTop', v)} isDark={isDark} />
        <CheckboxInput label="Left Y Axis" value={plot.axes.yLeft} onChange={v => updateAxisVisibility(plot.id, 'yLeft', v)} isDark={isDark} />
        <CheckboxInput label="Right Y Axis (Y2)" value={plot.axes.yRight} onChange={v => updateAxisVisibility(plot.id, 'yRight', v)} isDark={isDark} />
      </div>
    </div>
  );
};

// ---- Export Settings ----
const ExportSettingsEditor: React.FC<{ isDark: boolean }> = ({ isDark }) => {
  const { project, setUI } = useProjectStore();
  const [fmt, setFmt] = useState(project.exportSettings.format);
  const [dpi, setDpi] = useState(project.exportSettings.dpi);
  const [w, setW] = useState(project.exportSettings.width);
  const [h, setH] = useState(project.exportSettings.height);

  return (
    <div>
      <SelectInput label="Format" value={fmt} options={[
        'PNG', 'JPG', 'JPEG', 'SVG', 'PDF', 'EPS', 'TIFF', 'BMP', 'WEBP', 'EMF', 'WMF'
      ].map(f => ({ value: f, label: f }))} onChange={setFmt} isDark={isDark} />
      <SelectInput label="DPI" value={String(dpi)} options={[
        72, 150, 300, 600, 1200, 2400, 4800, 9600
      ].map(d => ({ value: String(d), label: String(d) }))} onChange={v => setDpi(parseInt(v))} isDark={isDark} />
      <NumberInput label="Width (px)" value={w} onChange={setW} min={100} max={20000} isDark={isDark} />
      <NumberInput label="Height (px)" value={h} onChange={setH} min={100} max={20000} isDark={isDark} />
    </div>
  );
};

// ---- Main Panel ----
interface Tab {
  id: string;
  label: string;
}

const TABS: Tab[] = [
  { id: 'plot', label: 'Plot' },
  { id: 'axes', label: 'Axes' },
  { id: 'legend', label: 'Legend' },
  { id: 'layers', label: 'Layer' },
  { id: 'export', label: 'Export' },
];

export const ParameterPanel: React.FC = () => {
  const { project, ui, setUI } = useProjectStore();
  const dark = ui.darkMode;
  const activeTab = ui.rightTab;

  const activePlot = project.plots.find(p => p.id === project.activePlotId) ?? project.plots[0];
  const selectedLayer = activePlot?.layers.find(l => l.id === ui.selectedLayerId);

  if (!activePlot) return (
    <div className={`flex items-center justify-center h-full ${dark ? 'text-slate-500' : 'text-gray-400'} text-sm`}>
      No plot
    </div>
  );

  return (
    <div className={`flex flex-col h-full ${dark ? 'bg-slate-900 text-slate-200' : 'bg-white text-gray-800'}`}>
      {/* Tabs */}
      <div className={`flex border-b flex-wrap gap-0 ${dark ? 'border-slate-700' : 'border-gray-200'}`}>
        {TABS.map(tab => (
          <button
            key={tab.id}
            onClick={() => setUI({ rightTab: tab.id as any })}
            className={`px-3 py-1.5 text-xs font-medium border-b-2 transition-colors ${
              activeTab === tab.id
                ? 'border-blue-500 text-blue-400'
                : dark ? 'border-transparent text-slate-400 hover:text-slate-200' : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-2">
        {activeTab === 'plot' && (
          <>
            <PlotSettingsEditor plot={activePlot} isDark={dark} />
            <div className="mt-2">
              <AxisVisibilityPanel plot={activePlot} isDark={dark} />
            </div>
          </>
        )}

        {activeTab === 'axes' && (
          <>
            <AxisEditor label="Bottom X Axis" axisKey="x" settings={activePlot.axes.x} plotId={activePlot.id} isDark={dark} />
            {activePlot.axes.xTop && (
              <AxisEditor label="Top X Axis" axisKey="x2" settings={activePlot.axes.x2} plotId={activePlot.id} isDark={dark} />
            )}
            <AxisEditor label="Left Y Axis" axisKey="y" settings={activePlot.axes.y} plotId={activePlot.id} isDark={dark} />
            {activePlot.axes.yRight && (
              <AxisEditor label="Right Y Axis" axisKey="y2" settings={activePlot.axes.y2} plotId={activePlot.id} isDark={dark} />
            )}
          </>
        )}

        {activeTab === 'legend' && (
          <LegendEditor legend={activePlot.legend} plotId={activePlot.id} isDark={dark} />
        )}

        {activeTab === 'layers' && (
          selectedLayer ? (
            <LayerStyleEditor layer={selectedLayer} plotId={activePlot.id} isDark={dark} />
          ) : (
            <div className={`p-4 text-center text-xs ${dark ? 'text-slate-500' : 'text-gray-400'}`}>
              Select a layer from the left panel to edit its style
            </div>
          )
        )}

        {activeTab === 'export' && <ExportSettingsEditor isDark={dark} />}
      </div>
    </div>
  );
};
