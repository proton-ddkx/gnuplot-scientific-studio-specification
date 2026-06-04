// ============================================================
// GNUPlot Scientific Studio - Core Type Definitions
// ============================================================

export type ColumnType =
  | 'X' | 'Y' | 'Z'
  | 'XError' | 'YError' | 'ZError'
  | 'Label' | 'Category' | 'Weight'
  | 'ColorMap' | 'SizeMap' | 'ShapeMap'
  | 'Ignore';

export interface DataColumn {
  id: string;
  name: string;
  type: ColumnType;
  format?: 'number' | 'text' | 'datetime';
  unit?: string;
}

export interface Dataset {
  id: string;
  name: string;
  columns: DataColumn[];
  rows: (number | string | null)[][];
  filename?: string;
  format?: string;
  createdAt: number;
}

export type PlotType2D =
  | 'Line' | 'Scatter' | 'LineScatter' | 'Step' | 'Spline'
  | 'Area' | 'Bar' | 'Histogram' | 'ErrorBar' | 'Bubble'
  | 'Radar' | 'Polar' | 'Heatmap' | 'Contour' | 'Box'
  | 'Violin' | 'Vector' | 'Waterfall' | 'Candlestick';

export type PlotType3D =
  | '3DScatter' | '3DSurface' | '3DMesh' | '3DHeatmap'
  | '3DContour' | 'ParametricSurface';

export type PlotType = PlotType2D | PlotType3D;

export interface MarkerStyle {
  symbol: string;
  size: number;
  color: string;
  opacity: number;
  lineColor: string;
  lineWidth: number;
  filled: boolean;
}

export interface LineStyle {
  color: string;
  width: number;
  dash: string; // solid, dash, dot, dashdot
  opacity: number;
}

export interface ErrorBarStyle {
  color: string;
  width: number;
  capSize: number;
  opacity: number;
  visible: boolean;
  type: 'symmetric' | 'asymmetric';
}

export interface LayerStyle {
  line: LineStyle;
  marker: MarkerStyle;
  errorBar: ErrorBarStyle;
  fillColor: string;
  fillOpacity: number;
  name: string;
  visible: boolean;
  zIndex: number;
}

export interface PlotLayer {
  id: string;
  datasetId: string;
  xColId: string;
  yColId: string;
  zColId?: string;
  yErrColId?: string;
  xErrColId?: string;
  plotType: PlotType;
  style: LayerStyle;
  label?: string;
  fitIds: string[];
}

export type AxisScale = 'linear' | 'log' | 'ln' | 'datetime' | 'probability' | 'reciprocal';
export type TickDirection = 'in' | 'out' | 'both';

export interface TickSettings {
  direction: TickDirection;
  length: number;
  width: number;
  color: string;
  count: number;
  visible: boolean;
}

export interface AxisSettings {
  label: string;
  scale: AxisScale;
  min: number | 'auto';
  max: number | 'auto';
  visible: boolean;
  gridVisible: boolean;
  gridColor: string;
  gridWidth: number;
  gridDash: string;
  minorGridVisible: boolean;
  minorGridColor: string;
  minorGridWidth: number;
  majorTicks: TickSettings;
  minorTicks: TickSettings;
  tickFormat: string;
  tickAngle: number;
  tickFont: FontSettings;
  labelFont: FontSettings;
  color: string;
  lineWidth: number;
  mirrorAxis: boolean;
  zeroLine: boolean;
}

export interface FontSettings {
  family: string;
  size: number;
  color: string;
  bold: boolean;
  italic: boolean;
}

export interface LegendSettings {
  visible: boolean;
  position: 'top' | 'bottom' | 'left' | 'right' | 'topright' | 'topleft' | 'bottomright' | 'bottomleft' | 'custom';
  x: number;
  y: number;
  borderColor: string;
  borderWidth: number;
  backgroundColor: string;
  backgroundOpacity: number;
  font: FontSettings;
  orientation: 'vertical' | 'horizontal';
}

export interface PlotAnnotation {
  id: string;
  type: 'text' | 'arrow' | 'line' | 'rect' | 'ellipse';
  x: number;
  y: number;
  text?: string;
  font?: FontSettings;
  color: string;
  arrowHead?: boolean;
}

export interface PlotAxes {
  xTop: boolean;
  xBottom: boolean;
  yLeft: boolean;
  yRight: boolean;
  x: AxisSettings;
  x2: AxisSettings;
  y: AxisSettings;
  y2: AxisSettings;
  z?: AxisSettings;
}

export interface PlotSettings {
  id: string;
  title: string;
  titleFont: FontSettings;
  backgroundColor: string;
  plotAreaColor: string;
  width: number;
  height: number;
  margin: { top: number; bottom: number; left: number; right: number };
  axes: PlotAxes;
  legend: LegendSettings;
  layers: PlotLayer[];
  annotations: PlotAnnotation[];
  showColorbar: boolean;
  colorbarTitle: string;
  aspectRatio: 'auto' | number;
}

export type FitType =
  | 'Linear' | 'Polynomial' | 'Exponential' | 'Power' | 'Logarithm'
  | 'Gaussian' | 'MultiGaussian' | 'Lorentz' | 'Logistic' | 'Boltzmann'
  | 'Hill' | 'Langmuir' | 'MichaelisMenten' | 'UserDefined';

export interface FitParam {
  name: string;
  value: number;
  error?: number;
  fixed: boolean;
  min?: number;
  max?: number;
}

export interface FitResult {
  params: FitParam[];
  rSquared: number;
  rmse: number;
  sse: number;
  iterations: number;
  converged: boolean;
  equation: string;
  covMatrix?: number[][];
  fittedX: number[];
  fittedY: number[];
}

export interface FitSelection {
  id: string;
  datasetId: string;
  layerId: string;
  selectedIndices: number[];
  fitType: FitType;
  polynomialDegree: number;
  params: FitParam[];
  result?: FitResult;
  userFormula?: string;
  style: LineStyle;
  label?: string;
  visible: boolean;
}

export interface ExportSettings {
  format: string;
  dpi: number;
  width: number;
  height: number;
  transparent: boolean;
  quality: number;
}

export interface ProjectMetadata {
  name: string;
  author: string;
  description: string;
  createdAt: number;
  modifiedAt: number;
  version: string;
}

export interface Project {
  datasets: Dataset[];
  plots: PlotSettings[];
  fits: FitSelection[];
  layouts: any[];
  styles: any[];
  gnuScript: string;
  exportSettings: ExportSettings;
  metadata: ProjectMetadata;
  activePlotId: string | null;
  activeDatasetId: string | null;
}

export interface PointInfo {
  datasetId: string;
  layerId: string;
  rowIndex: number;
  colIndex: number;
  x: number | string;
  y: number | string;
  datasetName: string;
}
