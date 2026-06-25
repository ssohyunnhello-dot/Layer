// E2E 암호화 (End-to-End Encryption) 관리자
// WebRTC Insertable Streams API 기반

interface E2EEOptions {
  enabled: boolean;
  onKeyExchange?: (publicKey: string) => void;
  onEncryptionReady?: () => void;
  onError?: (error: Error) => void;
}

export class E2EEManager {
  private options: E2EEOptions;
  private cryptoKey: CryptoKey | null = null;
  private keyPair: CryptoKeyPair | null = null;
  private sharedSecret: CryptoKey | null = null;
  private encoder: TextEncoder;
  private decoder: TextDecoder;

  // Insertable Streams
  private senderTransforms: Map<string, TransformStream> = new Map();
  private receiverTransforms: Map<string, TransformStream> = new Map();

  // 암호화 파라미터
  private readonly ALGORITHM = 'AES-GCM';
  private readonly KEY_LENGTH = 256;
  private readonly IV_LENGTH = 12;

  constructor(options: Partial<E2EEOptions> = {}) {
    this.options = {
      enabled: false,
      ...options
    };
    this.encoder = new TextEncoder();
    this.decoder = new TextDecoder();
  }

  async initialize(): Promise<void> {
    if (!this.isSupported()) {
      throw new Error('E2EE is not supported in this browser');
    }

    try {
      // ECDH 키 쌍 생성
      this.keyPair = await crypto.subtle.generateKey(
        {
          name: 'ECDH',
          namedCurve: 'P-256'
        },
        true,
        ['deriveKey', 'deriveBits']
      );

      // 공개 키 내보내기
      const publicKeyData = await crypto.subtle.exportKey('raw', this.keyPair.publicKey);
      const publicKeyBase64 = this.arrayBufferToBase64(publicKeyData);

      console.log('[E2EE] Key pair generated');
      this.options.onKeyExchange?.(publicKeyBase64);
    } catch (error) {
      console.error('[E2EE] Failed to initialize:', error);
      this.options.onError?.(error as Error);
      throw error;
    }
  }

  async deriveSharedSecret(remotePublicKeyBase64: string): Promise<void> {
    if (!this.keyPair) {
      throw new Error('Key pair not initialized');
    }

    try {
      // 원격 공개 키 가져오기
      const remotePublicKeyData = this.base64ToArrayBuffer(remotePublicKeyBase64);
      const remotePublicKey = await crypto.subtle.importKey(
        'raw',
        remotePublicKeyData,
        {
          name: 'ECDH',
          namedCurve: 'P-256'
        },
        false,
        []
      );

      // 공유 비밀 키 도출
      this.sharedSecret = await crypto.subtle.deriveKey(
        {
          name: 'ECDH',
          public: remotePublicKey
        },
        this.keyPair.privateKey,
        {
          name: this.ALGORITHM,
          length: this.KEY_LENGTH
        },
        false,
        ['encrypt', 'decrypt']
      );

      console.log('[E2EE] Shared secret derived');
      this.options.onEncryptionReady?.();
    } catch (error) {
      console.error('[E2EE] Failed to derive shared secret:', error);
      this.options.onError?.(error as Error);
      throw error;
    }
  }

  // RTCRtpSender에 암호화 적용
  setupSenderEncryption(sender: RTCRtpSender, trackId: string): void {
    if (!this.options.enabled || !this.sharedSecret) {
      console.warn('[E2EE] Not enabled or no shared secret');
      return;
    }

    if (!this.isInsertableStreamsSupported()) {
      console.warn('[E2EE] Insertable Streams not supported');
      return;
    }

    try {
      const streams = (sender as any).createEncodedStreams();
      const transformStream = new TransformStream({
        transform: async (chunk, controller) => {
          const encryptedChunk = await this.encryptChunk(chunk);
          controller.enqueue(encryptedChunk);
        }
      });

      streams.readable
        .pipeThrough(transformStream)
        .pipeTo(streams.writable);

      this.senderTransforms.set(trackId, transformStream);
      console.log(`[E2EE] Sender encryption set up for track: ${trackId}`);
    } catch (error) {
      console.error('[E2EE] Failed to setup sender encryption:', error);
    }
  }

  // RTCRtpReceiver에 복호화 적용
  setupReceiverDecryption(receiver: RTCRtpReceiver, trackId: string): void {
    if (!this.options.enabled || !this.sharedSecret) {
      console.warn('[E2EE] Not enabled or no shared secret');
      return;
    }

    if (!this.isInsertableStreamsSupported()) {
      console.warn('[E2EE] Insertable Streams not supported');
      return;
    }

    try {
      const streams = (receiver as any).createEncodedStreams();
      const transformStream = new TransformStream({
        transform: async (chunk, controller) => {
          try {
            const decryptedChunk = await this.decryptChunk(chunk);
            controller.enqueue(decryptedChunk);
          } catch (error) {
            // 복호화 실패 시 원본 전달 (비암호화 프레임일 수 있음)
            controller.enqueue(chunk);
          }
        }
      });

      streams.readable
        .pipeThrough(transformStream)
        .pipeTo(streams.writable);

      this.receiverTransforms.set(trackId, transformStream);
      console.log(`[E2EE] Receiver decryption set up for track: ${trackId}`);
    } catch (error) {
      console.error('[E2EE] Failed to setup receiver decryption:', error);
    }
  }

  private async encryptChunk(chunk: RTCEncodedVideoFrame | RTCEncodedAudioFrame): Promise<RTCEncodedVideoFrame | RTCEncodedAudioFrame> {
    if (!this.sharedSecret) {
      return chunk;
    }

    const data = new Uint8Array(chunk.data);

    // IV 생성 (랜덤)
    const iv = crypto.getRandomValues(new Uint8Array(this.IV_LENGTH));

    // 암호화
    const encryptedData = await crypto.subtle.encrypt(
      {
        name: this.ALGORITHM,
        iv: iv
      },
      this.sharedSecret,
      data
    );

    // IV + 암호화된 데이터 결합
    const result = new Uint8Array(iv.length + encryptedData.byteLength);
    result.set(iv);
    result.set(new Uint8Array(encryptedData), iv.length);

    // 새 청크 생성
    const newChunk = chunk;
    (newChunk as any).data = result.buffer;

    return newChunk;
  }

  private async decryptChunk(chunk: RTCEncodedVideoFrame | RTCEncodedAudioFrame): Promise<RTCEncodedVideoFrame | RTCEncodedAudioFrame> {
    if (!this.sharedSecret) {
      return chunk;
    }

    const data = new Uint8Array(chunk.data);

    // IV 추출
    const iv = data.slice(0, this.IV_LENGTH);
    const encryptedData = data.slice(this.IV_LENGTH);

    // 복호화
    const decryptedData = await crypto.subtle.decrypt(
      {
        name: this.ALGORITHM,
        iv: iv
      },
      this.sharedSecret,
      encryptedData
    );

    // 새 청크 생성
    const newChunk = chunk;
    (newChunk as any).data = decryptedData;

    return newChunk;
  }

  // 지원 여부 확인
  isSupported(): boolean {
    return typeof crypto !== 'undefined' &&
           typeof crypto.subtle !== 'undefined' &&
           typeof crypto.subtle.generateKey === 'function';
  }

  isInsertableStreamsSupported(): boolean {
    return typeof RTCRtpSender !== 'undefined' &&
           'createEncodedStreams' in RTCRtpSender.prototype;
  }

  // 유틸리티 함수
  private arrayBufferToBase64(buffer: ArrayBuffer): string {
    const bytes = new Uint8Array(buffer);
    let binary = '';
    for (let i = 0; i < bytes.byteLength; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  }

  private base64ToArrayBuffer(base64: string): ArrayBuffer {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes.buffer;
  }

  // 키 교환 메시지 생성
  createKeyExchangeMessage(): { type: 'key-exchange'; publicKey: string } | null {
    if (!this.keyPair) return null;

    return {
      type: 'key-exchange',
      publicKey: '', // 이미 onKeyExchange 콜백으로 전달됨
    };
  }

  // 활성화/비활성화
  setEnabled(enabled: boolean): void {
    this.options.enabled = enabled;
    console.log(`[E2EE] ${enabled ? 'Enabled' : 'Disabled'}`);
  }

  isEnabled(): boolean {
    return this.options.enabled && this.sharedSecret !== null;
  }

  // 정리
  destroy(): void {
    this.cryptoKey = null;
    this.keyPair = null;
    this.sharedSecret = null;
    this.senderTransforms.clear();
    this.receiverTransforms.clear();
  }
}

// E2EE 상태 표시 UI
export class E2EEIndicator {
  private container: HTMLElement;
  private manager: E2EEManager;

  constructor(container: HTMLElement, manager: E2EEManager) {
    this.container = container;
    this.manager = manager;
    this.render();
  }

  private render(): void {
    const isEnabled = this.manager.isEnabled();
    const isSupported = this.manager.isSupported();

    this.container.innerHTML = `
      <div class="e2ee-indicator flex items-center space-x-2 text-xs">
        ${isEnabled ? `
          <svg class="w-4 h-4 text-emerald-500" fill="currentColor" viewBox="0 0 20 20">
            <path fill-rule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clip-rule="evenodd"/>
          </svg>
          <span class="text-emerald-500">E2E 암호화</span>
        ` : `
          <svg class="w-4 h-4 text-gray-500" fill="currentColor" viewBox="0 0 20 20">
            <path d="M10 2a5 5 0 00-5 5v2a2 2 0 00-2 2v5a2 2 0 002 2h10a2 2 0 002-2v-5a2 2 0 00-2-2H7V7a3 3 0 015.905-.75 1 1 0 001.937-.5A5.002 5.002 0 0010 2z"/>
          </svg>
          <span class="text-gray-500">${isSupported ? '비암호화' : 'E2EE 미지원'}</span>
        `}
      </div>
    `;
  }

  update(): void {
    this.render();
  }
}

export default E2EEManager;
