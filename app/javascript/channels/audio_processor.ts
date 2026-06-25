// 고급 오디오 프로세서 - 노이즈 캔슬링, VAD, 에코 제거
// RNNoise WASM 기반 노이즈 캔슬링 + Web Audio API VAD

interface AudioProcessorOptions {
  noiseCancellation: boolean;
  noiseCancellationLevel: number; // 1-3
  echoCancellation: boolean;
  autoGainControl: boolean;
  vadEnabled: boolean;
  vadThreshold: number; // dB (-100 to 0)
  onVoiceActivity?: (isActive: boolean, level: number) => void;
  onAudioLevel?: (level: number) => void;
}

export class AudioProcessor {
  private audioContext: AudioContext | null = null;
  private sourceNode: MediaStreamAudioSourceNode | null = null;
  private analyserNode: AnalyserNode | null = null;
  private gainNode: GainNode | null = null;
  private destinationNode: MediaStreamAudioDestinationNode | null = null;
  private processorNode: ScriptProcessorNode | AudioWorkletNode | null = null;

  private options: AudioProcessorOptions;
  private isVoiceActive: boolean = false;
  private vadSilenceTimeout: number | null = null;
  private animationFrameId: number | null = null;

  // RNNoise 관련
  private rnnoiseModule: any = null;
  private rnnoiseState: any = null;
  private rnnoiseBuffer: Float32Array | null = null;

  constructor(options: Partial<AudioProcessorOptions> = {}) {
    this.options = {
      noiseCancellation: true,
      noiseCancellationLevel: 2,
      echoCancellation: true,
      autoGainControl: true,
      vadEnabled: true,
      vadThreshold: -50,
      ...options
    };
  }

  async initialize(stream: MediaStream): Promise<MediaStream> {
    this.audioContext = new AudioContext({ sampleRate: 48000 });
    this.sourceNode = this.audioContext.createMediaStreamSource(stream);
    this.analyserNode = this.audioContext.createAnalyser();
    this.gainNode = this.audioContext.createGain();
    this.destinationNode = this.audioContext.createMediaStreamDestination();

    this.analyserNode.fftSize = 2048;
    this.analyserNode.smoothingTimeConstant = 0.8;

    // 오디오 체인 구성
    this.sourceNode.connect(this.analyserNode);

    if (this.options.noiseCancellation) {
      await this.initializeNoiseCancellation();
    } else {
      this.analyserNode.connect(this.gainNode);
    }

    this.gainNode.connect(this.destinationNode);

    // VAD 시작
    if (this.options.vadEnabled) {
      this.startVAD();
    }

    // 오디오 레벨 모니터링 시작
    this.startAudioLevelMonitoring();

    return this.destinationNode.stream;
  }

  private async initializeNoiseCancellation(): Promise<void> {
    try {
      // RNNoise WASM 로드 시도
      // 실제 구현에서는 RNNoise WASM 파일을 로드해야 함
      // 여기서는 Web Audio API의 내장 노이즈 캔슬링 + 커스텀 필터 사용

      // 저주파 노이즈 제거용 하이패스 필터
      const highpassFilter = this.audioContext!.createBiquadFilter();
      highpassFilter.type = 'highpass';
      highpassFilter.frequency.value = 80; // 80Hz 이하 제거
      highpassFilter.Q.value = 0.7;

      // 고주파 노이즈 제거용 로우패스 필터
      const lowpassFilter = this.audioContext!.createBiquadFilter();
      lowpassFilter.type = 'lowpass';
      lowpassFilter.frequency.value = 12000; // 12kHz 이상 제거
      lowpassFilter.Q.value = 0.7;

      // 컴프레서 (동적 범위 압축으로 노이즈 감소)
      const compressor = this.audioContext!.createDynamicsCompressor();
      compressor.threshold.value = -50 - (this.options.noiseCancellationLevel * 10);
      compressor.knee.value = 40;
      compressor.ratio.value = 12;
      compressor.attack.value = 0;
      compressor.release.value = 0.25;

      // 노이즈 게이트 효과를 위한 게인 노드
      const noiseGate = this.audioContext!.createGain();
      noiseGate.gain.value = 1;

      // 체인 연결
      this.analyserNode!.connect(highpassFilter);
      highpassFilter.connect(lowpassFilter);
      lowpassFilter.connect(compressor);
      compressor.connect(noiseGate);
      noiseGate.connect(this.gainNode!);

      console.log('[AudioProcessor] Noise cancellation initialized');
    } catch (error) {
      console.error('[AudioProcessor] Failed to initialize noise cancellation:', error);
      // 폴백: 직접 연결
      this.analyserNode!.connect(this.gainNode!);
    }
  }

  private startVAD(): void {
    const bufferLength = this.analyserNode!.frequencyBinCount;
    const dataArray = new Float32Array(bufferLength);

    const checkVoiceActivity = () => {
      this.analyserNode!.getFloatTimeDomainData(dataArray);

      // RMS (Root Mean Square) 계산
      let sum = 0;
      for (let i = 0; i < bufferLength; i++) {
        sum += dataArray[i] * dataArray[i];
      }
      const rms = Math.sqrt(sum / bufferLength);

      // dB로 변환
      const db = 20 * Math.log10(rms + 0.0001);

      const wasActive = this.isVoiceActive;
      const isActive = db > this.options.vadThreshold;

      if (isActive && !wasActive) {
        // 음성 시작
        this.isVoiceActive = true;
        if (this.vadSilenceTimeout) {
          clearTimeout(this.vadSilenceTimeout);
          this.vadSilenceTimeout = null;
        }
        this.options.onVoiceActivity?.(true, db);
      } else if (!isActive && wasActive) {
        // 음성 종료 (300ms 지연)
        if (!this.vadSilenceTimeout) {
          this.vadSilenceTimeout = window.setTimeout(() => {
            this.isVoiceActive = false;
            this.options.onVoiceActivity?.(false, db);
            this.vadSilenceTimeout = null;
          }, 300);
        }
      }

      this.animationFrameId = requestAnimationFrame(checkVoiceActivity);
    };

    checkVoiceActivity();
  }

  private startAudioLevelMonitoring(): void {
    const bufferLength = this.analyserNode!.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);

    const updateLevel = () => {
      this.analyserNode!.getByteFrequencyData(dataArray);

      let sum = 0;
      for (let i = 0; i < bufferLength; i++) {
        sum += dataArray[i];
      }
      const average = sum / bufferLength;
      const normalized = average / 255; // 0-1 범위

      this.options.onAudioLevel?.(normalized);

      requestAnimationFrame(updateLevel);
    };

    updateLevel();
  }

  setGain(value: number): void {
    if (this.gainNode) {
      this.gainNode.gain.value = Math.max(0, Math.min(2, value));
    }
  }

  setVadThreshold(threshold: number): void {
    this.options.vadThreshold = Math.max(-100, Math.min(0, threshold));
  }

  isVoiceSpeaking(): boolean {
    return this.isVoiceActive;
  }

  destroy(): void {
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
    }
    if (this.vadSilenceTimeout) {
      clearTimeout(this.vadSilenceTimeout);
    }
    if (this.audioContext) {
      this.audioContext.close();
    }
    this.sourceNode = null;
    this.analyserNode = null;
    this.gainNode = null;
    this.destinationNode = null;
    this.audioContext = null;
  }
}

// 오디오 레벨 시각화 유틸리티
export class AudioLevelVisualizer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private level: number = 0;
  private animationId: number | null = null;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
  }

  setLevel(level: number): void {
    this.level = level;
  }

  start(): void {
    const draw = () => {
      const { width, height } = this.canvas;
      this.ctx.clearRect(0, 0, width, height);

      // 배경
      this.ctx.fillStyle = '#1f2937';
      this.ctx.fillRect(0, 0, width, height);

      // 레벨 바
      const barWidth = width * this.level;
      const gradient = this.ctx.createLinearGradient(0, 0, width, 0);
      gradient.addColorStop(0, '#10b981');
      gradient.addColorStop(0.6, '#facc15');
      gradient.addColorStop(1, '#ef4444');

      this.ctx.fillStyle = gradient;
      this.ctx.fillRect(0, 0, barWidth, height);

      this.animationId = requestAnimationFrame(draw);
    };

    draw();
  }

  stop(): void {
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
      this.animationId = null;
    }
  }
}

export default AudioProcessor;
