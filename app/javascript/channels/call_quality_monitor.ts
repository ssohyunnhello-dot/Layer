// 통화 품질 모니터링 - WebRTC getStats() 기반
// RTT, 지터, 패킷 손실, 비트레이트, FPS 등 측정

interface QualityMetrics {
  // 네트워크
  roundTripTime: number;      // ms
  jitter: number;             // ms
  packetLossRate: number;     // %
  packetsSent: number;
  packetsReceived: number;
  packetsLost: number;

  // 비디오
  videoWidth: number;
  videoHeight: number;
  framesPerSecond: number;
  framesDropped: number;
  videoBitrate: number;       // bps

  // 오디오
  audioBitrate: number;       // bps
  audioLevel: number;         // 0-1
  audioJitterBuffer: number;  // ms

  // 연결 정보
  localCandidateType: string;
  remoteCandidateType: string;
  transportProtocol: string;
  iceState: string;
  connectionState: string;

  // 종합 점수
  qualityScore: number;       // 0-100
  qualityLevel: 'excellent' | 'good' | 'fair' | 'poor';
}

interface QualityMonitorCallbacks {
  onMetricsUpdate?: (metrics: QualityMetrics) => void;
  onQualityChange?: (level: string, score: number) => void;
  onWarning?: (message: string) => void;
}

export class CallQualityMonitor {
  private peerConnection: RTCPeerConnection;
  private callbacks: QualityMonitorCallbacks;
  private intervalId: number | null = null;
  private updateInterval: number = 1000; // 1초

  private lastStats: {
    timestamp: number;
    bytesSent: number;
    bytesReceived: number;
    packetsSent: number;
    packetsReceived: number;
    framesDecoded: number;
  } | null = null;

  private metricsHistory: QualityMetrics[] = [];
  private maxHistoryLength: number = 60; // 60초간 기록

  constructor(peerConnection: RTCPeerConnection, callbacks: QualityMonitorCallbacks = {}) {
    this.peerConnection = peerConnection;
    this.callbacks = callbacks;
  }

  start(): void {
    this.intervalId = window.setInterval(() => {
      this.collectMetrics();
    }, this.updateInterval);
  }

  stop(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  private async collectMetrics(): Promise<void> {
    try {
      const stats = await this.peerConnection.getStats();
      const metrics = this.parseStats(stats);

      // 품질 점수 계산
      metrics.qualityScore = this.calculateQualityScore(metrics);
      metrics.qualityLevel = this.getQualityLevel(metrics.qualityScore);

      // 히스토리에 추가
      this.metricsHistory.push(metrics);
      if (this.metricsHistory.length > this.maxHistoryLength) {
        this.metricsHistory.shift();
      }

      // 콜백 호출
      this.callbacks.onMetricsUpdate?.(metrics);

      // 품질 변화 감지
      this.checkQualityChange(metrics);

      // 경고 조건 체크
      this.checkWarnings(metrics);
    } catch (error) {
      console.error('[QualityMonitor] Failed to collect metrics:', error);
    }
  }

  private parseStats(stats: RTCStatsReport): QualityMetrics {
    const metrics: QualityMetrics = {
      roundTripTime: 0,
      jitter: 0,
      packetLossRate: 0,
      packetsSent: 0,
      packetsReceived: 0,
      packetsLost: 0,
      videoWidth: 0,
      videoHeight: 0,
      framesPerSecond: 0,
      framesDropped: 0,
      videoBitrate: 0,
      audioBitrate: 0,
      audioLevel: 0,
      audioJitterBuffer: 0,
      localCandidateType: 'unknown',
      remoteCandidateType: 'unknown',
      transportProtocol: 'unknown',
      iceState: this.peerConnection.iceConnectionState,
      connectionState: this.peerConnection.connectionState,
      qualityScore: 0,
      qualityLevel: 'good'
    };

    const now = Date.now();
    let currentBytesSent = 0;
    let currentBytesReceived = 0;
    let currentPacketsSent = 0;
    let currentPacketsReceived = 0;
    let currentFramesDecoded = 0;

    stats.forEach((report) => {
      switch (report.type) {
        case 'candidate-pair':
          if (report.state === 'succeeded') {
            metrics.roundTripTime = report.currentRoundTripTime ? report.currentRoundTripTime * 1000 : 0;
          }
          break;

        case 'local-candidate':
          if (report.isRemote === false) {
            metrics.localCandidateType = report.candidateType || 'unknown';
            metrics.transportProtocol = report.protocol || 'unknown';
          }
          break;

        case 'remote-candidate':
          metrics.remoteCandidateType = report.candidateType || 'unknown';
          break;

        case 'inbound-rtp':
          if (report.kind === 'video') {
            metrics.packetsReceived = report.packetsReceived || 0;
            metrics.packetsLost = report.packetsLost || 0;
            metrics.jitter = report.jitter ? report.jitter * 1000 : 0;
            metrics.framesDropped = report.framesDropped || 0;
            currentFramesDecoded = report.framesDecoded || 0;
            currentBytesReceived += report.bytesReceived || 0;

            if (report.frameWidth && report.frameHeight) {
              metrics.videoWidth = report.frameWidth;
              metrics.videoHeight = report.frameHeight;
            }
          } else if (report.kind === 'audio') {
            metrics.audioJitterBuffer = report.jitterBufferDelay ?
              (report.jitterBufferDelay / (report.jitterBufferEmittedCount || 1)) * 1000 : 0;
            currentBytesReceived += report.bytesReceived || 0;
          }
          break;

        case 'outbound-rtp':
          if (report.kind === 'video') {
            currentPacketsSent += report.packetsSent || 0;
            currentBytesSent += report.bytesSent || 0;
          } else if (report.kind === 'audio') {
            currentBytesSent += report.bytesSent || 0;
          }
          break;

        case 'track':
          if (report.kind === 'audio' && report.audioLevel !== undefined) {
            metrics.audioLevel = report.audioLevel;
          }
          break;
      }
    });

    // 비트레이트 계산 (이전 stats와 비교)
    if (this.lastStats) {
      const timeDiff = (now - this.lastStats.timestamp) / 1000;
      if (timeDiff > 0) {
        const bytesSentDiff = currentBytesSent - this.lastStats.bytesSent;
        const bytesReceivedDiff = currentBytesReceived - this.lastStats.bytesReceived;

        metrics.videoBitrate = Math.round((bytesSentDiff * 8) / timeDiff);
        metrics.audioBitrate = Math.round((bytesReceivedDiff * 8) / timeDiff);

        // FPS 계산
        const framesDiff = currentFramesDecoded - this.lastStats.framesDecoded;
        metrics.framesPerSecond = Math.round(framesDiff / timeDiff);
      }
    }

    // 패킷 손실률 계산
    const totalPackets = metrics.packetsReceived + metrics.packetsLost;
    if (totalPackets > 0) {
      metrics.packetLossRate = (metrics.packetsLost / totalPackets) * 100;
    }

    // 현재 stats 저장
    this.lastStats = {
      timestamp: now,
      bytesSent: currentBytesSent,
      bytesReceived: currentBytesReceived,
      packetsSent: currentPacketsSent,
      packetsReceived: currentPacketsReceived,
      framesDecoded: currentFramesDecoded
    };

    metrics.packetsSent = currentPacketsSent;

    return metrics;
  }

  private calculateQualityScore(metrics: QualityMetrics): number {
    let score = 100;

    // RTT 기반 감점 (이상적: < 100ms)
    if (metrics.roundTripTime > 300) score -= 30;
    else if (metrics.roundTripTime > 200) score -= 20;
    else if (metrics.roundTripTime > 100) score -= 10;

    // 패킷 손실 기반 감점 (이상적: < 1%)
    if (metrics.packetLossRate > 10) score -= 40;
    else if (metrics.packetLossRate > 5) score -= 25;
    else if (metrics.packetLossRate > 2) score -= 15;
    else if (metrics.packetLossRate > 1) score -= 5;

    // 지터 기반 감점 (이상적: < 30ms)
    if (metrics.jitter > 100) score -= 20;
    else if (metrics.jitter > 50) score -= 10;
    else if (metrics.jitter > 30) score -= 5;

    // FPS 기반 감점 (이상적: >= 24fps)
    if (metrics.framesPerSecond > 0) {
      if (metrics.framesPerSecond < 10) score -= 20;
      else if (metrics.framesPerSecond < 15) score -= 10;
      else if (metrics.framesPerSecond < 24) score -= 5;
    }

    // 연결 상태
    if (metrics.connectionState !== 'connected') score -= 10;
    if (metrics.iceState !== 'connected' && metrics.iceState !== 'completed') score -= 10;

    return Math.max(0, Math.min(100, score));
  }

  private getQualityLevel(score: number): 'excellent' | 'good' | 'fair' | 'poor' {
    if (score >= 85) return 'excellent';
    if (score >= 70) return 'good';
    if (score >= 50) return 'fair';
    return 'poor';
  }

  private lastQualityLevel: string = 'good';

  private checkQualityChange(metrics: QualityMetrics): void {
    if (metrics.qualityLevel !== this.lastQualityLevel) {
      this.callbacks.onQualityChange?.(metrics.qualityLevel, metrics.qualityScore);
      this.lastQualityLevel = metrics.qualityLevel;
    }
  }

  private checkWarnings(metrics: QualityMetrics): void {
    if (metrics.packetLossRate > 5) {
      this.callbacks.onWarning?.('높은 패킷 손실이 감지되었습니다');
    }
    if (metrics.roundTripTime > 300) {
      this.callbacks.onWarning?.('네트워크 지연이 높습니다');
    }
    if (metrics.framesPerSecond > 0 && metrics.framesPerSecond < 15) {
      this.callbacks.onWarning?.('비디오 프레임 레이트가 낮습니다');
    }
  }

  getAverageMetrics(): Partial<QualityMetrics> {
    if (this.metricsHistory.length === 0) return {};

    const sum = this.metricsHistory.reduce((acc, m) => ({
      roundTripTime: acc.roundTripTime + m.roundTripTime,
      jitter: acc.jitter + m.jitter,
      packetLossRate: acc.packetLossRate + m.packetLossRate,
      qualityScore: acc.qualityScore + m.qualityScore,
    }), { roundTripTime: 0, jitter: 0, packetLossRate: 0, qualityScore: 0 });

    const count = this.metricsHistory.length;
    return {
      roundTripTime: Math.round(sum.roundTripTime / count),
      jitter: Math.round(sum.jitter / count),
      packetLossRate: Math.round(sum.packetLossRate / count * 100) / 100,
      qualityScore: Math.round(sum.qualityScore / count),
    };
  }

  getCurrentMetrics(): QualityMetrics | null {
    return this.metricsHistory[this.metricsHistory.length - 1] || null;
  }

  getMetricsHistory(): QualityMetrics[] {
    return [...this.metricsHistory];
  }
}

// 품질 표시 UI 컴포넌트
export class QualityIndicator {
  private container: HTMLElement;
  private monitor: CallQualityMonitor;

  constructor(container: HTMLElement, peerConnection: RTCPeerConnection) {
    this.container = container;
    this.monitor = new CallQualityMonitor(peerConnection, {
      onMetricsUpdate: (metrics) => this.updateUI(metrics),
      onQualityChange: (level, score) => this.showQualityChange(level, score),
      onWarning: (message) => this.showWarning(message),
    });
  }

  start(): void {
    this.monitor.start();
    this.render();
  }

  stop(): void {
    this.monitor.stop();
  }

  private render(): void {
    this.container.innerHTML = `
      <div class="quality-indicator bg-gray-800/90 rounded-lg p-3 text-sm backdrop-blur">
        <div class="flex items-center space-x-2 mb-2">
          <div id="quality-dot" class="w-3 h-3 rounded-full bg-emerald-500"></div>
          <span id="quality-label" class="text-white font-medium">연결 양호</span>
          <span id="quality-score" class="text-gray-400">(100)</span>
        </div>
        <div class="grid grid-cols-2 gap-2 text-xs">
          <div class="flex justify-between">
            <span class="text-gray-400">지연시간</span>
            <span id="metric-rtt" class="text-white">- ms</span>
          </div>
          <div class="flex justify-between">
            <span class="text-gray-400">패킷손실</span>
            <span id="metric-loss" class="text-white">- %</span>
          </div>
          <div class="flex justify-between">
            <span class="text-gray-400">비트레이트</span>
            <span id="metric-bitrate" class="text-white">- kbps</span>
          </div>
          <div class="flex justify-between">
            <span class="text-gray-400">FPS</span>
            <span id="metric-fps" class="text-white">-</span>
          </div>
        </div>
      </div>
    `;
  }

  private updateUI(metrics: QualityMetrics): void {
    const dot = this.container.querySelector('#quality-dot') as HTMLElement;
    const label = this.container.querySelector('#quality-label') as HTMLElement;
    const score = this.container.querySelector('#quality-score') as HTMLElement;
    const rtt = this.container.querySelector('#metric-rtt') as HTMLElement;
    const loss = this.container.querySelector('#metric-loss') as HTMLElement;
    const bitrate = this.container.querySelector('#metric-bitrate') as HTMLElement;
    const fps = this.container.querySelector('#metric-fps') as HTMLElement;

    if (!dot) return;

    // 품질 상태 색상
    const colors = {
      excellent: 'bg-emerald-500',
      good: 'bg-green-500',
      fair: 'bg-yellow-500',
      poor: 'bg-red-500'
    };
    const labels = {
      excellent: '매우 양호',
      good: '양호',
      fair: '보통',
      poor: '불량'
    };

    dot.className = `w-3 h-3 rounded-full ${colors[metrics.qualityLevel]}`;
    label.textContent = labels[metrics.qualityLevel];
    score.textContent = `(${metrics.qualityScore})`;

    rtt.textContent = `${Math.round(metrics.roundTripTime)} ms`;
    loss.textContent = `${metrics.packetLossRate.toFixed(1)} %`;
    bitrate.textContent = `${Math.round(metrics.videoBitrate / 1000)} kbps`;
    fps.textContent = `${metrics.framesPerSecond}`;
  }

  private showQualityChange(level: string, qualityScore: number): void {
    console.log(`[Quality] Changed to ${level} (${qualityScore})`);
  }

  private showWarning(message: string): void {
    console.warn(`[Quality Warning] ${message}`);
  }
}

export default CallQualityMonitor;
