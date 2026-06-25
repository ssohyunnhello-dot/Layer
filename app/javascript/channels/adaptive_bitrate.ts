// 적응형 비트레이트 컨트롤러 (ABR)
// 네트워크 상태에 따라 자동으로 화질 조절

interface BitrateProfile {
  name: string;
  videoBitrate: number;      // bps
  audioBitrate: number;      // bps
  maxFramerate: number;
  scaleResolutionDownBy: number;
  priority: 'very-low' | 'low' | 'medium' | 'high';
}

interface ABROptions {
  enabled: boolean;
  initialProfile: string;
  profiles: BitrateProfile[];
  onProfileChange?: (profile: BitrateProfile) => void;
  onBitrateChange?: (videoBitrate: number, audioBitrate: number) => void;
}

const DEFAULT_PROFILES: BitrateProfile[] = [
  {
    name: '1080p',
    videoBitrate: 4000000,  // 4 Mbps
    audioBitrate: 128000,   // 128 kbps
    maxFramerate: 30,
    scaleResolutionDownBy: 1,
    priority: 'high'
  },
  {
    name: '720p',
    videoBitrate: 2500000,  // 2.5 Mbps
    audioBitrate: 96000,    // 96 kbps
    maxFramerate: 30,
    scaleResolutionDownBy: 1.5,
    priority: 'medium'
  },
  {
    name: '480p',
    videoBitrate: 1000000,  // 1 Mbps
    audioBitrate: 64000,    // 64 kbps
    maxFramerate: 30,
    scaleResolutionDownBy: 2,
    priority: 'low'
  },
  {
    name: '360p',
    videoBitrate: 500000,   // 500 kbps
    audioBitrate: 48000,    // 48 kbps
    maxFramerate: 24,
    scaleResolutionDownBy: 3,
    priority: 'very-low'
  },
  {
    name: '240p',
    videoBitrate: 250000,   // 250 kbps
    audioBitrate: 32000,    // 32 kbps
    maxFramerate: 15,
    scaleResolutionDownBy: 4,
    priority: 'very-low'
  }
];

export class AdaptiveBitrateController {
  private peerConnection: RTCPeerConnection;
  private options: ABROptions;
  private currentProfile: BitrateProfile;
  private intervalId: number | null = null;
  private checkInterval: number = 2000; // 2초마다 체크

  // 측정 데이터
  private lastBytesReceived: number = 0;
  private lastTimestamp: number = 0;
  private bandwidthHistory: number[] = [];
  private maxHistoryLength: number = 10;

  // 품질 변경 쿨다운
  private lastQualityChange: number = 0;
  private qualityChangeCooldown: number = 5000; // 5초

  constructor(peerConnection: RTCPeerConnection, options: Partial<ABROptions> = {}) {
    this.peerConnection = peerConnection;
    this.options = {
      enabled: true,
      initialProfile: '720p',
      profiles: DEFAULT_PROFILES,
      ...options
    };
    this.currentProfile = this.getProfileByName(this.options.initialProfile) || DEFAULT_PROFILES[1];
  }

  async start(): Promise<void> {
    if (!this.options.enabled) return;

    // 초기 프로파일 적용
    await this.applyProfile(this.currentProfile);

    // 주기적 체크 시작
    this.intervalId = window.setInterval(() => {
      this.checkAndAdapt();
    }, this.checkInterval);

    console.log('[ABR] Started with profile:', this.currentProfile.name);
  }

  stop(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  private async checkAndAdapt(): Promise<void> {
    const stats = await this.peerConnection.getStats();
    const bandwidth = await this.estimateBandwidth(stats);

    if (bandwidth === null) return;

    // 대역폭 히스토리에 추가
    this.bandwidthHistory.push(bandwidth);
    if (this.bandwidthHistory.length > this.maxHistoryLength) {
      this.bandwidthHistory.shift();
    }

    // 평균 대역폭 계산
    const avgBandwidth = this.bandwidthHistory.reduce((a, b) => a + b, 0) / this.bandwidthHistory.length;

    // 적절한 프로파일 선택
    const newProfile = this.selectProfile(avgBandwidth);

    // 쿨다운 체크
    const now = Date.now();
    if (now - this.lastQualityChange < this.qualityChangeCooldown) {
      return;
    }

    // 프로파일 변경 필요 여부 확인
    if (newProfile.name !== this.currentProfile.name) {
      console.log(`[ABR] Changing profile: ${this.currentProfile.name} -> ${newProfile.name} (bandwidth: ${Math.round(avgBandwidth / 1000)} kbps)`);
      await this.applyProfile(newProfile);
      this.currentProfile = newProfile;
      this.lastQualityChange = now;
      this.options.onProfileChange?.(newProfile);
    }
  }

  private async estimateBandwidth(stats: RTCStatsReport): Promise<number | null> {
    let totalBytesReceived = 0;
    const now = Date.now();

    stats.forEach((report) => {
      if (report.type === 'inbound-rtp' || report.type === 'outbound-rtp') {
        totalBytesReceived += report.bytesReceived || report.bytesSent || 0;
      }
    });

    if (this.lastTimestamp === 0) {
      this.lastBytesReceived = totalBytesReceived;
      this.lastTimestamp = now;
      return null;
    }

    const timeDiff = (now - this.lastTimestamp) / 1000; // 초
    const bytesDiff = totalBytesReceived - this.lastBytesReceived;

    this.lastBytesReceived = totalBytesReceived;
    this.lastTimestamp = now;

    if (timeDiff <= 0) return null;

    // bps로 변환
    return (bytesDiff * 8) / timeDiff;
  }

  private selectProfile(availableBandwidth: number): BitrateProfile {
    // 여유 대역폭의 80%를 사용 가능한 것으로 간주
    const usableBandwidth = availableBandwidth * 0.8;

    // 사용 가능한 대역폭에 맞는 가장 높은 품질 선택
    const sortedProfiles = [...this.options.profiles].sort((a, b) => b.videoBitrate - a.videoBitrate);

    for (const profile of sortedProfiles) {
      const totalBitrate = profile.videoBitrate + profile.audioBitrate;
      if (usableBandwidth >= totalBitrate) {
        return profile;
      }
    }

    // 가장 낮은 품질 반환
    return sortedProfiles[sortedProfiles.length - 1];
  }

  private async applyProfile(profile: BitrateProfile): Promise<void> {
    const senders = this.peerConnection.getSenders();

    for (const sender of senders) {
      if (!sender.track) continue;

      const params = sender.getParameters();
      if (!params.encodings || params.encodings.length === 0) {
        params.encodings = [{}];
      }

      if (sender.track.kind === 'video') {
        params.encodings[0].maxBitrate = profile.videoBitrate;
        params.encodings[0].maxFramerate = profile.maxFramerate;
        params.encodings[0].scaleResolutionDownBy = profile.scaleResolutionDownBy;
        params.encodings[0].priority = profile.priority;
      } else if (sender.track.kind === 'audio') {
        params.encodings[0].maxBitrate = profile.audioBitrate;
      }

      try {
        await sender.setParameters(params);
      } catch (error) {
        console.error('[ABR] Failed to apply parameters:', error);
      }
    }

    this.options.onBitrateChange?.(profile.videoBitrate, profile.audioBitrate);
  }

  // 수동 프로파일 설정
  async setProfile(profileName: string): Promise<void> {
    const profile = this.getProfileByName(profileName);
    if (profile) {
      await this.applyProfile(profile);
      this.currentProfile = profile;
      this.options.onProfileChange?.(profile);
    }
  }

  // 자동/수동 모드 전환
  setAutoMode(enabled: boolean): void {
    this.options.enabled = enabled;
    if (enabled && !this.intervalId) {
      this.start();
    } else if (!enabled && this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  private getProfileByName(name: string): BitrateProfile | undefined {
    return this.options.profiles.find(p => p.name === name);
  }

  getCurrentProfile(): BitrateProfile {
    return this.currentProfile;
  }

  getAvailableProfiles(): BitrateProfile[] {
    return [...this.options.profiles];
  }

  getEstimatedBandwidth(): number {
    if (this.bandwidthHistory.length === 0) return 0;
    return this.bandwidthHistory.reduce((a, b) => a + b, 0) / this.bandwidthHistory.length;
  }
}

// 비트레이트 선택 UI
export class BitrateSelector {
  private container: HTMLElement;
  private controller: AdaptiveBitrateController;

  constructor(container: HTMLElement, controller: AdaptiveBitrateController) {
    this.container = container;
    this.controller = controller;
    this.render();
  }

  private render(): void {
    const profiles = this.controller.getAvailableProfiles();
    const current = this.controller.getCurrentProfile();

    this.container.innerHTML = `
      <div class="bitrate-selector bg-gray-800 rounded-xl p-4">
        <div class="flex items-center justify-between mb-3">
          <span class="text-white font-medium">화질 설정</span>
          <label class="flex items-center space-x-2 text-sm">
            <input type="checkbox" id="auto-quality" class="rounded" checked>
            <span class="text-gray-400">자동</span>
          </label>
        </div>
        <div class="space-y-2">
          ${profiles.map(p => `
            <button
              data-profile="${p.name}"
              class="quality-btn w-full text-left px-3 py-2 rounded-lg transition-colors ${p.name === current.name ? 'bg-emerald-500/20 border border-emerald-500' : 'hover:bg-gray-700'}"
            >
              <div class="flex justify-between items-center">
                <span class="text-white font-medium">${p.name}</span>
                <span class="text-gray-400 text-sm">${Math.round(p.videoBitrate / 1000)} kbps</span>
              </div>
            </button>
          `).join('')}
        </div>
        <div class="mt-3 text-xs text-gray-500">
          현재 대역폭: <span id="current-bandwidth">측정 중...</span>
        </div>
      </div>
    `;

    // 이벤트 리스너
    const autoCheckbox = this.container.querySelector('#auto-quality') as HTMLInputElement;
    autoCheckbox?.addEventListener('change', () => {
      this.controller.setAutoMode(autoCheckbox.checked);
      this.updateButtons(!autoCheckbox.checked);
    });

    this.container.querySelectorAll('.quality-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const target = e.currentTarget as HTMLElement;
        const profileName = target.dataset.profile;
        if (profileName && !autoCheckbox.checked) {
          this.controller.setProfile(profileName);
          this.updateSelection(profileName);
        }
      });
    });

    // 대역폭 업데이트
    setInterval(() => {
      const bandwidth = this.controller.getEstimatedBandwidth();
      const el = this.container.querySelector('#current-bandwidth');
      if (el) {
        el.textContent = bandwidth > 0 ? `${Math.round(bandwidth / 1000)} kbps` : '측정 중...';
      }
    }, 1000);
  }

  private updateSelection(profileName: string): void {
    this.container.querySelectorAll('.quality-btn').forEach(btn => {
      const el = btn as HTMLElement;
      if (el.dataset.profile === profileName) {
        el.classList.add('bg-emerald-500/20', 'border', 'border-emerald-500');
      } else {
        el.classList.remove('bg-emerald-500/20', 'border', 'border-emerald-500');
      }
    });
  }

  private updateButtons(enabled: boolean): void {
    this.container.querySelectorAll('.quality-btn').forEach(btn => {
      (btn as HTMLButtonElement).disabled = !enabled;
      btn.classList.toggle('opacity-50', !enabled);
    });
  }
}

export default AdaptiveBitrateController;
