// ============================================================
// GNUPlot Scientific Studio - Project Store (Zustand)
// ============================================================
import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import { v4 as uuidv4 } from 'uuid';
import type {
  Project, Dataset, DataColumn, PlotSettings, PlotLayer,
  FitSelection, FitType, ColumnType, PlotType, AxisSettings,
  TickSettings, LegendSettings, FontSettings, LayerStyle,
  ExportSettings, PointInfo, PlotAxes
} from '../types';
import { generateGNUScript } from '../utils/gnuScriptGenerator';

const defaultFont = (): FontSettings => ({
  family: 'Arial', size: 12, color: '#e2e8f0', bold: false, italic: false
});

const defaultTick = (): TickSettings => ({
  direction: 'in', length: 5, width: 1, color: '#94a3b8', count: 5, visible: true
});

const defaultAxis = (label = ''): AxisSettings => ({
  label,
  scale: 'linear',
  min: 'auto',
  max: 'auto',
  visible: true,
  gridVisible: true,
  gridColor: '#334155',
  gridWidth: 1,
  gridDash: 'dot',
  minorGridVisible: false,
  minorGridColor: '#1e293b',
  minorGridWidth: 0.5,
  majorTicks: defaultTick(),
  minorTicks: { ...defaultTick(), length: 3, count: 10 },
  tickFormat: '',
  tickAngle: 0,
  tickFont: defaultFont(),
  labelFont: { ...defaultFont(), size: 14 },
  color: '#94a3b8',
  lineWidth: 1,
  mirrorAxis: false,
  zeroLine: false,
});

const defaultAxes = (): PlotAxes => ({
  xTop: false,
  xBottom: true,
  yLeft: true,
  yRight: false,
  x: defaultAxis('X Axis'),
  x2: { ...defaultAxis('Top X Axis'), visible: false },
  y: defaultAxis('Y Axis'),
  y2: { ...defaultAxis('Right Y Axis'), visible: false },
});

const defaultLegend = (): LegendSettings => ({
  visible: true,
  position: 'topright',
  x: 0.98,
  y: 0.98,
  borderColor: '#475569',
  borderWidth: 1,
  backgroundColor: '#1e293b',
  backgroundOpacity: 0.9,
  font: defaultFont(),
  orientation: 'vertical',
});

const defaultLayerStyle = (idx = 0): LayerStyle => {
  const colors = ['#60a5fa','#f472b6','#34d399','#fbbf24','#a78bfa','#f87171','#38bdf8','#fb923c'];
  return {
    line: { color: colors[idx % colors.length], width: 2, dash: 'solid', opacity: 1 },
    marker: { symbol: 'circle', size: 8, color: colors[idx % colors.length], opacity: 0.9, lineColor: '#fff', lineWidth: 1, filled: true },
    errorBar: { color: colors[idx % colors.length], width: 1, capSize: 5, opacity: 0.8, visible: true, type: 'symmetric' },
    fillColor: colors[idx % colors.length],
    fillOpacity: 0.3,
    name: `Layer ${idx + 1}`,
    visible: true,
    zIndex: idx,
  };
};

const createDefaultPlot = (): PlotSettings => ({
  id: uuidv4(),
  title: 'New Plot',
  titleFont: { ...defaultFont(), size: 18, bold: true },
  backgroundColor: '#0f172a',
  plotAreaColor: '#1e293b',
  width: 800,
  height: 600,
  margin: { top: 60, bottom: 80, left: 80, right: 40 },
  axes: defaultAxes(),
  legend: defaultLegend(),
  layers: [],
  annotations: [],
  showColorbar: false,
  colorbarTitle: 'Intensity',
  aspectRatio: 'auto',
});

const defaultExportSettings = (): ExportSettings => ({
  format: 'PNG',
  dpi: 300,
  width: 1200,
  height: 900,
  transparent: false,
  quality: 95,
});

interface UIState {
  leftPanelVisible: boolean;
  rightPanelVisible: boolean;
  activeTab: 'workbook' | 'layers' | 'fits' | 'gnuscript';
  rightTab: 'plot' | 'axes' | 'legend' | 'layers' | 'fits' | 'export';
  selectedLayerId: string | null;
  selectedFitId: string | null;
  selectedDatasetId: string | null;
  selectedRows: number[];
  fitSelectedIndices: number[];
  hoveredPointInfo: PointInfo | null;
  clickedPointInfo: PointInfo | null;
  selectionMode: 'none' | 'box' | 'lasso' | 'point';
  zoomLevel: number;
  panOffset: { x: number; y: number };
  darkMode: boolean;
  gnuScriptEditorVisible: boolean;
}

interface StoreState {
  project: Project;
  ui: UIState;
  // Actions
  importDataset: (dataset: Dataset) => void;
  updateColumnType: (datasetId: string, colId: string, type: ColumnType) => void;
  addPlot: () => void;
  setActivePlot: (plotId: string) => void;
  addLayer: (plotId: string, layer: PlotLayer) => void;
  updateLayer: (plotId: string, layerId: string, updates: Partial<PlotLayer>) => void;
  removeLayer: (plotId: string, layerId: string) => void;
  updatePlotSettings: (plotId: string, updates: Partial<PlotSettings>) => void;
  updateAxisSettings: (plotId: string, axis: 'x'|'x2'|'y'|'y2', updates: Partial<AxisSettings>) => void;
  updateAxisVisibility: (plotId: string, axis: 'xTop'|'xBottom'|'yLeft'|'yRight', visible: boolean) => void;
  addFit: (fit: FitSelection) => void;
  updateFit: (fitId: string, updates: Partial<FitSelection>) => void;
  removeFit: (fitId: string) => void;
  setFitSelectedIndices: (indices: number[]) => void;
  toggleFitIndex: (index: number) => void;
  setGNUScript: (script: string) => void;
  setUI: (updates: Partial<UIState>) => void;
  removeDataset: (id: string) => void;
  updateDataCell: (datasetId: string, row: number, col: number, value: number | string | null) => void;
  regenerateGNU: () => void;
  getDefaultLayerStyle: (idx: number) => LayerStyle;
  duplicateLayer: (plotId: string, layerId: string) => void;
  updateLayerStyle: (plotId: string, layerId: string, path: string[], value: any) => void;
  reorderLayer: (plotId: string, fromIdx: number, toIdx: number) => void;
}

export const useProjectStore = create<StoreState>()(
  immer((set, get) => ({
    project: {
      datasets: [],
      plots: [createDefaultPlot()],
      fits: [],
      layouts: [],
      styles: [],
      gnuScript: '# GNUPlot Scientific Studio\n# No data loaded\n\nset terminal pngcairo size 800,600\nset output "output.png"\n\nset title "New Plot"\nset xlabel "X Axis"\nset ylabel "Y Axis"\n\nplot sin(x) title "sin(x)" with lines\n',
      exportSettings: defaultExportSettings(),
      metadata: {
        name: 'Untitled Project',
        author: '',
        description: '',
        createdAt: Date.now(),
        modifiedAt: Date.now(),
        version: '1.0.0',
      },
      activePlotId: null,
      activeDatasetId: null,
    },
    ui: {
      leftPanelVisible: true,
      rightPanelVisible: true,
      activeTab: 'workbook',
      rightTab: 'plot',
      selectedLayerId: null,
      selectedFitId: null,
      selectedDatasetId: null,
      selectedRows: [],
      fitSelectedIndices: [],
      hoveredPointInfo: null,
      clickedPointInfo: null,
      selectionMode: 'none',
      zoomLevel: 1,
      panOffset: { x: 0, y: 0 },
      darkMode: true,
      gnuScriptEditorVisible: false,
    },

    getDefaultLayerStyle: (idx: number) => defaultLayerStyle(idx),

    importDataset: (dataset) => set(state => {
      state.project.datasets.push(dataset);
      if (!state.project.activeDatasetId) {
        state.project.activeDatasetId = dataset.id;
        state.ui.selectedDatasetId = dataset.id;
      }
      state.project.metadata.modifiedAt = Date.now();
    }),

    removeDataset: (id) => set(state => {
      state.project.datasets = state.project.datasets.filter(d => d.id !== id);
      if (state.project.activeDatasetId === id) {
        state.project.activeDatasetId = state.project.datasets[0]?.id ?? null;
      }
    }),

    updateColumnType: (datasetId, colId, type) => set(state => {
      const ds = state.project.datasets.find(d => d.id === datasetId);
      if (!ds) return;
      const col = ds.columns.find(c => c.id === colId);
      if (col) col.type = type;
      state.project.gnuScript = generateGNUScript(state.project);
    }),

    addPlot: () => set(state => {
      const plot = createDefaultPlot();
      plot.title = `Plot ${state.project.plots.length + 1}`;
      state.project.plots.push(plot);
      state.project.activePlotId = plot.id;
    }),

    setActivePlot: (plotId) => set(state => {
      state.project.activePlotId = plotId;
    }),

    addLayer: (plotId, layer) => set(state => {
      const plot = state.project.plots.find(p => p.id === plotId);
      if (plot) {
        plot.layers.push(layer);
        state.ui.selectedLayerId = layer.id;
        state.project.gnuScript = generateGNUScript(state.project);
      }
    }),

    updateLayer: (plotId, layerId, updates) => set(state => {
      const plot = state.project.plots.find(p => p.id === plotId);
      if (!plot) return;
      const layer = plot.layers.find(l => l.id === layerId);
      if (layer) {
        Object.assign(layer, updates);
        state.project.gnuScript = generateGNUScript(state.project);
      }
    }),

    removeLayer: (plotId, layerId) => set(state => {
      const plot = state.project.plots.find(p => p.id === plotId);
      if (plot) {
        plot.layers = plot.layers.filter(l => l.id !== layerId);
        state.project.gnuScript = generateGNUScript(state.project);
      }
    }),

    duplicateLayer: (plotId, layerId) => set(state => {
      const plot = state.project.plots.find(p => p.id === plotId);
      if (!plot) return;
      const layer = plot.layers.find(l => l.id === layerId);
      if (!layer) return;
      const newLayer = { ...JSON.parse(JSON.stringify(layer)), id: uuidv4() };
      newLayer.style.name += ' (copy)';
      plot.layers.push(newLayer);
    }),

    reorderLayer: (plotId, fromIdx, toIdx) => set(state => {
      const plot = state.project.plots.find(p => p.id === plotId);
      if (!plot) return;
      const [moved] = plot.layers.splice(fromIdx, 1);
      plot.layers.splice(toIdx, 0, moved);
    }),

    updateLayerStyle: (plotId, layerId, path, value) => set(state => {
      const plot = state.project.plots.find(p => p.id === plotId);
      if (!plot) return;
      const layer = plot.layers.find(l => l.id === layerId);
      if (!layer) return;
      let obj: any = layer.style;
      for (let i = 0; i < path.length - 1; i++) obj = obj[path[i]];
      obj[path[path.length - 1]] = value;
      state.project.gnuScript = generateGNUScript(state.project);
    }),

    updatePlotSettings: (plotId, updates) => set(state => {
      const plot = state.project.plots.find(p => p.id === plotId);
      if (plot) {
        Object.assign(plot, updates);
        state.project.gnuScript = generateGNUScript(state.project);
      }
    }),

    updateAxisSettings: (plotId, axis, updates) => set(state => {
      const plot = state.project.plots.find(p => p.id === plotId);
      if (plot) {
        Object.assign(plot.axes[axis], updates);
        state.project.gnuScript = generateGNUScript(state.project);
      }
    }),

    updateAxisVisibility: (plotId, axis, visible) => set(state => {
      const plot = state.project.plots.find(p => p.id === plotId);
      if (plot) {
        (plot.axes as any)[axis] = visible;
        state.project.gnuScript = generateGNUScript(state.project);
      }
    }),

    addFit: (fit) => set(state => {
      state.project.fits.push(fit);
      state.project.gnuScript = generateGNUScript(state.project);
    }),

    updateFit: (fitId, updates) => set(state => {
      const fit = state.project.fits.find(f => f.id === fitId);
      if (fit) {
        Object.assign(fit, updates);
        state.project.gnuScript = generateGNUScript(state.project);
      }
    }),

    removeFit: (fitId) => set(state => {
      state.project.fits = state.project.fits.filter(f => f.id !== fitId);
      state.project.gnuScript = generateGNUScript(state.project);
    }),

    setFitSelectedIndices: (indices) => set(state => {
      state.ui.fitSelectedIndices = indices;
      state.project.gnuScript = generateGNUScript(state.project);
    }),

    toggleFitIndex: (index) => set(state => {
      const arr = state.ui.fitSelectedIndices;
      const pos = arr.indexOf(index);
      if (pos === -1) arr.push(index);
      else arr.splice(pos, 1);
      state.project.gnuScript = generateGNUScript(state.project);
    }),

    setGNUScript: (script) => set(state => {
      state.project.gnuScript = script;
    }),

    setUI: (updates) => set(state => {
      Object.assign(state.ui, updates);
    }),

    updateDataCell: (datasetId, row, col, value) => set(state => {
      const ds = state.project.datasets.find(d => d.id === datasetId);
      if (ds && ds.rows[row]) {
        ds.rows[row][col] = value;
        state.project.gnuScript = generateGNUScript(state.project);
      }
    }),

    regenerateGNU: () => set(state => {
      state.project.gnuScript = generateGNUScript(state.project);
    }),
  }))
);
