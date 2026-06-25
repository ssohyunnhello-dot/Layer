// Drawing App - Gradient & Pattern Fill

import { GradientType, GradientStop } from './types';
import { LayerManager } from './layer_manager';
import { CanvasEngine } from './canvas_engine';
import { HistoryManager } from './history_manager';

export class GradientFillManager {
  private type: GradientType = 'linear';
  private stops: GradientStop[] = [
    { offset: 0, color: '#000000' },
    { offset: 1, color: '#ffffff' }
  ];

  setType(type: GradientType): void {
    this.type = type;
  }

  getType(): GradientType {
    return this.type;
  }

  setStops(stops: GradientStop[]): void {
    this.stops = [...stops];
  }

  getStops(): GradientStop[] {
    return [...this.stops];
  }

  applyGradient(
    layerManager: LayerManager,
    canvasEngine: CanvasEngine,
    historyManager: HistoryManager,
    startX: number,
    startY: number,
    endX: number,
    endY: number
  ): void {
    const layer = layerManager.getActiveLayer();
    if (!layer || layer.locked) return;

    const { width, height } = canvasEngine.getCanvasSize();
    const snapshot = layerManager.getLayerSnapshot(layer.id)!;
    const ctx = layer.canvas.getContext('2d')!;

    let gradient: CanvasGradient;

    if (this.type === 'linear') {
      gradient = ctx.createLinearGradient(startX, startY, endX, endY);
    } else {
      const radius = Math.hypot(endX - startX, endY - startY);
      gradient = ctx.createRadialGradient(startX, startY, 0, startX, startY, radius);
    }

    for (const stop of this.stops) {
      gradient.addColorStop(stop.offset, stop.color);
    }

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);

    const layerId = layer.id;
    const newSnapshot = layerManager.getLayerSnapshot(layerId)!;
    historyManager.push({
      type: 'gradient',
      undo: () => layerManager.restoreLayerSnapshot(layerId, snapshot),
      redo: () => layerManager.restoreLayerSnapshot(layerId, newSnapshot)
    });

    canvasEngine.requestRender();
  }

  applyPatternFill(
    layerManager: LayerManager,
    canvasEngine: CanvasEngine,
    historyManager: HistoryManager,
    pattern: 'dots' | 'lines' | 'grid' | 'crosshatch',
    color: string,
    spacing: number = 10
  ): void {
    const layer = layerManager.getActiveLayer();
    if (!layer || layer.locked) return;

    const { width, height } = canvasEngine.getCanvasSize();
    const snapshot = layerManager.getLayerSnapshot(layer.id)!;
    const ctx = layer.canvas.getContext('2d')!;

    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 1;

    switch (pattern) {
      case 'dots':
        for (let y = 0; y < height; y += spacing) {
          for (let x = 0; x < width; x += spacing) {
            ctx.beginPath();
            ctx.arc(x, y, 1.5, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        break;
      case 'lines':
        for (let y = 0; y < height; y += spacing) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(width, y);
          ctx.stroke();
        }
        break;
      case 'grid':
        for (let y = 0; y < height; y += spacing) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(width, y);
          ctx.stroke();
        }
        for (let x = 0; x < width; x += spacing) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, height);
          ctx.stroke();
        }
        break;
      case 'crosshatch':
        for (let i = -height; i < width + height; i += spacing) {
          ctx.beginPath();
          ctx.moveTo(i, 0);
          ctx.lineTo(i + height, height);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(i + height, 0);
          ctx.lineTo(i, height);
          ctx.stroke();
        }
        break;
    }

    ctx.restore();

    const layerId = layer.id;
    const newSnapshot = layerManager.getLayerSnapshot(layerId)!;
    historyManager.push({
      type: 'pattern',
      undo: () => layerManager.restoreLayerSnapshot(layerId, snapshot),
      redo: () => layerManager.restoreLayerSnapshot(layerId, newSnapshot)
    });

    canvasEngine.requestRender();
  }
}
