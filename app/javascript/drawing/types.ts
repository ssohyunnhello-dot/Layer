// Drawing App - Core Type Definitions

export interface Point {
  x: number;
  y: number;
  pressure: number;
  tiltX: number;
  tiltY: number;
  timestamp: number;
}

export interface Layer {
  id: string;
  name: string;
  canvas: OffscreenCanvas;
  opacity: number;
  blendMode: GlobalCompositeOperation;
  visible: boolean;
  locked: boolean;
}

export type TextureType = 'none' | 'paper-grain' | 'canvas-weave' | 'noise' | 'halftone';

export interface CustomBrushData {
  width: number;
  height: number;
  dataURL: string;
}

export interface SavedBrushPreset {
  id: string;
  name: string;
  settings: BrushSettings;
  color: string;
  presetType: BrushPresetType;
  customBrushData: CustomBrushData | null;
  createdAt: number;
}

export interface BrushSettings {
  size: number;
  opacity: number;
  flow: number;
  spacing: number;
  hardness: number;
  jitter: number;
  smoothing: number;
  symmetry: SymmetryMode;
  texture: string | null;
  textureType: TextureType;
  textureStrength: number;
  customBrushImage: string | null;
}

export interface Stroke {
  id: string;
  layerId: string;
  points: Point[];
  brush: BrushSettings;
  color: string;
  compositeOp: GlobalCompositeOperation;
}

export interface ViewTransform {
  offsetX: number;
  offsetY: number;
  scale: number;
}

export interface HistoryCommand {
  type: string;
  undo(): void;
  redo(): void;
}

export type SymmetryMode = 'none' | '2-axis' | '4-axis' | '6-axis' | '8-axis' | 'radial';

export type ToolType = 'brush' | 'eraser' | 'eyedropper' | 'fill' | 'shape' | 'select' | 'pan';

export type ShapeType = 'line' | 'rectangle' | 'ellipse' | 'triangle';

export type BrushPresetType = 'default' | 'pencil' | 'pen' | 'marker' | 'airbrush' | 'watercolor' | 'calligraphy' | 'crayon';

export type SelectionMode = 'rectangle' | 'ellipse' | 'lasso';

export type GradientType = 'linear' | 'radial';

export interface SelectionRect {
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
}

export interface GradientStop {
  offset: number;
  color: string;
}

export interface DrawingState {
  layers: Layer[];
  activeLayerId: string;
  activeTool: ToolType;
  brushSettings: BrushSettings;
  primaryColor: string;
  secondaryColor: string;
  viewTransform: ViewTransform;
  selection: SelectionRect | null;
}
