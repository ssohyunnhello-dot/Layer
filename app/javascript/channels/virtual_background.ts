// 가상 배경 프로세서 - TensorFlow.js BodyPix / MediaPipe Selfie Segmentation
// 배경 블러, 이미지 교체, 제거 지원

interface VirtualBackgroundOptions {
  type: 'none' | 'blur' | 'image';
  blurStrength: number; // 1-20
  backgroundImage?: string; // URL or data URL
  onReady?: () => void;
  onError?: (error: Error) => void;
}

export class VirtualBackgroundProcessor {
  private video: HTMLVideoElement | null = null;
  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private outputCanvas: HTMLCanvasElement | null = null;
  private outputCtx: CanvasRenderingContext2D | null = null;

  private options: VirtualBackgroundOptions;
  private isRunning: boolean = false;
  private animationFrameId: number | null = null;

  // MediaPipe Selfie Segmentation
  private selfieSegmentation: any = null;
  private backgroundImageElement: HTMLImageElement | null = null;

  // 성능 최적화
  private lastProcessTime: number = 0;
  private targetFps: number = 30;
  private frameInterval: number = 1000 / 30;

  constructor(options: Partial<VirtualBackgroundOptions> = {}) {
    this.options = {
      type: 'blur',
      blurStrength: 10,
      ...options
    };
  }

  async initialize(videoElement: HTMLVideoElement): Promise<MediaStream> {
    this.video = videoElement;

    // 캔버스 생성
    this.canvas = document.createElement('canvas');
    this.ctx = this.canvas.getContext('2d')!;
    this.outputCanvas = document.createElement('canvas');
    this.outputCtx = this.outputCanvas.getContext('2d')!;

    // 비디오 크기에 맞게 캔버스 설정
    await this.waitForVideoReady();
    this.canvas.width = this.video.videoWidth || 640;
    this.canvas.height = this.video.videoHeight || 480;
    this.outputCanvas.width = this.canvas.width;
    this.outputCanvas.height = this.canvas.height;

    // 배경 이미지 로드
    if (this.options.type === 'image' && this.options.backgroundImage) {
      await this.loadBackgroundImage(this.options.backgroundImage);
    }

    // MediaPipe Selfie Segmentation 초기화
    await this.initializeSegmentation();

    // 처리 시작
    this.startProcessing();

    // 출력 스트림 반환
    return this.outputCanvas.captureStream(this.targetFps);
  }

  private async waitForVideoReady(): Promise<void> {
    return new Promise((resolve) => {
      if (this.video!.readyState >= 2) {
        resolve();
      } else {
        this.video!.addEventListener('loadeddata', () => resolve(), { once: true });
      }
    });
  }

  private async initializeSegmentation(): Promise<void> {
    try {
      // MediaPipe Selfie Segmentation 로드 시도
      // CDN에서 스크립트 로드
      if (!(window as any).SelfieSegmentation) {
        await this.loadScript('https://cdn.jsdelivr.net/npm/@mediapipe/selfie_segmentation/selfie_segmentation.js');
      }

      const SelfieSegmentation = (window as any).SelfieSegmentation;

      if (SelfieSegmentation) {
        this.selfieSegmentation = new SelfieSegmentation({
          locateFile: (file: string) => {
            return `https://cdn.jsdelivr.net/npm/@mediapipe/selfie_segmentation/${file}`;
          }
        });

        this.selfieSegmentation.setOptions({
          modelSelection: 1, // 0: general, 1: landscape
          selfieMode: true,
        });

        this.selfieSegmentation.onResults((results: any) => {
          this.processSegmentationResults(results);
        });

        console.log('[VirtualBackground] MediaPipe Selfie Segmentation initialized');
        this.options.onReady?.();
      } else {
        throw new Error('SelfieSegmentation not available');
      }
    } catch (error) {
      console.warn('[VirtualBackground] MediaPipe not available, using fallback', error);
      // 폴백: 간단한 크로마키 또는 전체 블러
      this.useFallback = true;
      this.options.onReady?.();
    }
  }

  private useFallback: boolean = false;

  private loadScript(src: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = src;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error(`Failed to load script: ${src}`));
      document.head.appendChild(script);
    });
  }

  private async loadBackgroundImage(url: string): Promise<void> {
    return new Promise((resolve, reject) => {
      this.backgroundImageElement = new Image();
      this.backgroundImageElement.crossOrigin = 'anonymous';
      this.backgroundImageElement.onload = () => resolve();
      this.backgroundImageElement.onerror = () => reject(new Error('Failed to load background image'));
      this.backgroundImageElement.src = url;
    });
  }

  private startProcessing(): void {
    this.isRunning = true;
    this.processFrame();
  }

  private async processFrame(): Promise<void> {
    if (!this.isRunning) return;

    const now = performance.now();
    const elapsed = now - this.lastProcessTime;

    if (elapsed >= this.frameInterval) {
      this.lastProcessTime = now;

      if (this.options.type === 'none') {
        // 효과 없음 - 원본 비디오 그대로
        this.outputCtx!.drawImage(this.video!, 0, 0);
      } else if (this.useFallback) {
        // 폴백 모드
        this.applyFallbackEffect();
      } else if (this.selfieSegmentation) {
        // MediaPipe 세그멘테이션
        await this.selfieSegmentation.send({ image: this.video });
      }
    }

    this.animationFrameId = requestAnimationFrame(() => this.processFrame());
  }

  private processSegmentationResults(results: any): void {
    if (!results.segmentationMask) return;

    const { width, height } = this.canvas!;

    // 원본 비디오 그리기
    this.ctx!.save();
    this.ctx!.drawImage(results.image, 0, 0, width, height);
    this.ctx!.restore();

    // 마스크 적용
    this.outputCtx!.save();

    if (this.options.type === 'blur') {
      // 배경 블러
      // 1. 블러된 배경 그리기
      this.outputCtx!.filter = `blur(${this.options.blurStrength}px)`;
      this.outputCtx!.drawImage(this.video!, 0, 0, width, height);
      this.outputCtx!.filter = 'none';

      // 2. 마스크를 이용해 전경(사람) 영역만 선명하게
      this.outputCtx!.globalCompositeOperation = 'destination-out';
      this.outputCtx!.drawImage(results.segmentationMask, 0, 0, width, height);

      // 3. 원본 전경 합성
      this.outputCtx!.globalCompositeOperation = 'destination-over';
      this.outputCtx!.drawImage(this.video!, 0, 0, width, height);
    } else if (this.options.type === 'image' && this.backgroundImageElement) {
      // 배경 이미지 교체
      // 1. 배경 이미지 그리기
      this.outputCtx!.drawImage(
        this.backgroundImageElement,
        0, 0, width, height
      );

      // 2. 마스크를 이용해 전경 영역 비우기
      this.outputCtx!.globalCompositeOperation = 'destination-out';
      this.outputCtx!.drawImage(results.segmentationMask, 0, 0, width, height);

      // 3. 원본 전경 합성
      this.outputCtx!.globalCompositeOperation = 'destination-over';
      this.outputCtx!.drawImage(this.video!, 0, 0, width, height);
    }

    this.outputCtx!.restore();
  }

  private applyFallbackEffect(): void {
    const { width, height } = this.canvas!;

    if (this.options.type === 'blur') {
      // 전체 블러 (폴백)
      this.outputCtx!.filter = `blur(${Math.floor(this.options.blurStrength / 3)}px)`;
      this.outputCtx!.drawImage(this.video!, 0, 0, width, height);
      this.outputCtx!.filter = 'none';

      // 중앙 영역만 선명하게 (간단한 비네트 효과)
      const centerX = width / 2;
      const centerY = height / 2;
      const radius = Math.min(width, height) * 0.4;

      const gradient = this.outputCtx!.createRadialGradient(
        centerX, centerY, radius * 0.5,
        centerX, centerY, radius
      );
      gradient.addColorStop(0, 'rgba(0,0,0,0)');
      gradient.addColorStop(1, 'rgba(0,0,0,1)');

      this.outputCtx!.globalCompositeOperation = 'destination-in';
      this.outputCtx!.fillStyle = gradient;
      this.outputCtx!.fillRect(0, 0, width, height);
      this.outputCtx!.globalCompositeOperation = 'source-over';
    } else {
      // 이미지 또는 none
      this.outputCtx!.drawImage(this.video!, 0, 0, width, height);
    }
  }

  setType(type: 'none' | 'blur' | 'image'): void {
    this.options.type = type;
  }

  setBlurStrength(strength: number): void {
    this.options.blurStrength = Math.max(1, Math.min(20, strength));
  }

  async setBackgroundImage(url: string): Promise<void> {
    await this.loadBackgroundImage(url);
    this.options.backgroundImage = url;
    this.options.type = 'image';
  }

  getOutputStream(): MediaStream | null {
    return this.outputCanvas?.captureStream(this.targetFps) || null;
  }

  stop(): void {
    this.isRunning = false;
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
  }

  destroy(): void {
    this.stop();
    this.selfieSegmentation?.close();
    this.selfieSegmentation = null;
    this.video = null;
    this.canvas = null;
    this.outputCanvas = null;
    this.backgroundImageElement = null;
  }
}

export default VirtualBackgroundProcessor;
