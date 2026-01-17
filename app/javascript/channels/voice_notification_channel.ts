import consumer from "./consumer"

interface IncomingCallData {
  type: "incoming_call"
  request_id: number
  caller_id: number
  caller_name: string
  channel_name: string
  expires_at: string
}

interface RequestAcceptedData {
  type: "request_accepted"
  request_id: number
  callee_id: number
  callee_name: string
  channel_name: string
}

interface RequestRejectedData {
  type: "request_rejected"
  request_id: number
  callee_id: number
  callee_name: string
}

type VoiceNotificationData = IncomingCallData | RequestAcceptedData | RequestRejectedData

class VoiceNotificationManager {
  subscription: any = null
  notificationContainer: HTMLElement | null = null
  currentNotification: HTMLElement | null = null
  countdownInterval: number | null = null

  connect() {
    console.log("[VoiceNotification] Attempting to connect...")

    this.subscription = consumer.subscriptions.create("VoiceNotificationChannel", {
      connected: () => {
        console.log("[VoiceNotification] Connected successfully!")
      },
      disconnected: () => {
        console.log("[VoiceNotification] Disconnected")
      },
      rejected: () => {
        console.log("[VoiceNotification] Connection rejected - check if logged in")
      },
      received: (data: VoiceNotificationData) => {
        console.log("[VoiceNotification] Received data:", data)
        this.handleNotification(data)
      }
    })

    this.createNotificationContainer()
  }

  disconnect() {
    if (this.subscription) {
      this.subscription.unsubscribe()
    }
    if (this.countdownInterval) {
      clearInterval(this.countdownInterval)
    }
  }

  createNotificationContainer() {
    if (document.getElementById("voice-notification-container")) return

    const container = document.createElement("div")
    container.id = "voice-notification-container"
    container.className = "fixed top-4 right-4 z-50 space-y-2"
    document.body.appendChild(container)
    this.notificationContainer = container
  }

  handleNotification(data: VoiceNotificationData) {
    switch (data.type) {
      case "incoming_call":
        this.showIncomingCallNotification(data)
        break
      case "request_accepted":
        this.showAcceptedNotification(data)
        break
      case "request_rejected":
        this.showRejectedNotification(data)
        break
    }
  }

  showIncomingCallNotification(data: IncomingCallData) {
    // 기존 알림 제거
    this.clearCurrentNotification()

    const expiresAt = new Date(data.expires_at)

    // 팝업 알림 (오른쪽 상단)
    const notification = document.createElement("div")
    notification.id = `voice-notification-${data.request_id}`
    notification.className = "bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-2xl shadow-2xl p-6 max-w-sm animate-slide-in border border-indigo-400/30"
    notification.innerHTML = `
      <div class="flex items-start space-x-4">
        <div class="flex-shrink-0">
          <div class="w-14 h-14 bg-white/20 rounded-full flex items-center justify-center animate-pulse">
            <svg class="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"/>
            </svg>
          </div>
        </div>
        <div class="flex-1 min-w-0">
          <p class="text-lg font-bold">음성 연결 요청</p>
          <p class="text-sm text-indigo-100 mt-1">
            <span class="font-semibold">${this.escapeHtml(data.caller_name)}</span>님이
          </p>
          <p class="text-sm text-indigo-100">
            <span class="font-medium text-yellow-300">${this.escapeHtml(data.channel_name)}</span> 채널로 초대합니다
          </p>
          <p class="text-xs text-indigo-200 mt-2">
            <span id="countdown-${data.request_id}" class="font-mono bg-white/10 px-2 py-0.5 rounded">30</span>초 후 만료
          </p>
        </div>
      </div>
      <div class="flex space-x-3 mt-4">
        <button onclick="voiceNotificationManager.respondToCall(${data.request_id}, true)"
                class="flex-1 bg-emerald-500 hover:bg-emerald-400 text-white font-bold py-3 px-4 rounded-xl transition-all duration-200 flex items-center justify-center space-x-2 shadow-lg hover:shadow-emerald-500/25">
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/>
          </svg>
          <span>수락</span>
        </button>
        <button onclick="voiceNotificationManager.respondToCall(${data.request_id}, false)"
                class="flex-1 bg-red-500/80 hover:bg-red-500 text-white font-bold py-3 px-4 rounded-xl transition-all duration-200 flex items-center justify-center space-x-2">
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
          </svg>
          <span>거절</span>
        </button>
      </div>
    `

    this.notificationContainer?.appendChild(notification)
    this.currentNotification = notification

    // 왼쪽 패널에도 알림 추가 (음성 페이지에서만)
    this.addToNotificationPanel(data, expiresAt)

    // 헤더 알림 패널에 추가 (모든 페이지에서)
    this.addToHeaderNotificationPanel(data, expiresAt)

    // 카운트다운 시작
    this.startCountdown(data.request_id, expiresAt)

    // 알림음 재생 (옵션)
    this.playNotificationSound()
  }

  addToNotificationPanel(data: IncomingCallData, expiresAt: Date) {
    const panel = document.getElementById("notification-panel")
    const noNotifications = document.getElementById("no-notifications")
    const badge = document.getElementById("notification-badge")

    if (!panel) return

    // "알림 없음" 메시지 숨기기
    if (noNotifications) {
      noNotifications.classList.add("hidden")
    }

    // 배지 업데이트
    if (badge) {
      badge.classList.remove("hidden")
      const count = parseInt(badge.textContent || "0") + 1
      badge.textContent = count.toString()
    }

    // 패널용 알림 카드 생성
    const panelCard = document.createElement("div")
    panelCard.id = `panel-notification-${data.request_id}`
    panelCard.className = "bg-gradient-to-r from-indigo-500/20 to-purple-500/20 rounded-xl border border-indigo-500/50 p-4 animate-pulse-slow"
    panelCard.innerHTML = `
      <div class="flex items-center space-x-3 mb-3">
        <div class="w-10 h-10 bg-gradient-to-br from-indigo-500 to-purple-500 rounded-full flex items-center justify-center">
          <span class="text-white font-bold text-sm">${this.escapeHtml(data.caller_name.substring(0, 2).toUpperCase())}</span>
        </div>
        <div class="flex-1 min-w-0">
          <p class="font-medium text-white truncate">${this.escapeHtml(data.caller_name)}</p>
          <p class="text-xs text-indigo-300">${this.escapeHtml(data.channel_name)}</p>
        </div>
        <span id="panel-countdown-${data.request_id}" class="text-xs font-mono bg-slate-700 text-amber-400 px-2 py-1 rounded">30s</span>
      </div>
      <div class="flex space-x-2">
        <button onclick="voiceNotificationManager.respondToCall(${data.request_id}, true)"
                class="flex-1 bg-emerald-500 hover:bg-emerald-400 text-white text-sm font-bold py-2 px-3 rounded-lg transition-colors">
          수락
        </button>
        <button onclick="voiceNotificationManager.respondToCall(${data.request_id}, false)"
                class="flex-1 bg-red-500/80 hover:bg-red-500 text-white text-sm font-bold py-2 px-3 rounded-lg transition-colors">
          거절
        </button>
      </div>
    `

    panel.insertBefore(panelCard, panel.firstChild)

    // 패널용 카운트다운도 시작
    this.startPanelCountdown(data.request_id, expiresAt)
  }

  addToHeaderNotificationPanel(data: IncomingCallData, expiresAt: Date) {
    const headerList = document.getElementById("header-notification-list")
    const headerNoNotifications = document.getElementById("header-no-notifications")
    const headerBadge = document.getElementById("header-notification-badge")

    if (!headerList) return

    // "알림 없음" 메시지 숨기기
    if (headerNoNotifications) {
      headerNoNotifications.classList.add("hidden")
    }

    // 헤더 배지 업데이트
    if (headerBadge) {
      headerBadge.classList.remove("hidden")
      const count = parseInt(headerBadge.textContent || "0") + 1
      headerBadge.textContent = count.toString()
    }

    // 헤더용 알림 카드 생성
    const headerCard = document.createElement("div")
    headerCard.id = `header-notification-${data.request_id}`
    headerCard.className = "border-b border-slate-100 last:border-b-0"
    headerCard.innerHTML = `
      <div class="p-4 hover:bg-slate-50 transition-colors">
        <div class="flex items-center space-x-3 mb-3">
          <div class="w-10 h-10 bg-gradient-to-br from-violet-500 to-indigo-500 rounded-full flex items-center justify-center flex-shrink-0">
            <span class="text-white font-bold text-sm">${this.escapeHtml(data.caller_name.substring(0, 2).toUpperCase())}</span>
          </div>
          <div class="flex-1 min-w-0">
            <p class="font-medium text-slate-800 truncate">${this.escapeHtml(data.caller_name)}</p>
            <p class="text-xs text-slate-500">${this.escapeHtml(data.channel_name)} 채널로 초대</p>
          </div>
          <span id="header-countdown-${data.request_id}" class="text-xs font-mono bg-amber-100 text-amber-700 px-2 py-1 rounded flex-shrink-0">30s</span>
        </div>
        <div class="flex space-x-2">
          <button onclick="voiceNotificationManager.respondToCall(${data.request_id}, true)"
                  class="flex-1 bg-emerald-500 hover:bg-emerald-600 text-white text-sm font-bold py-2 px-3 rounded-lg transition-colors">
            수락
          </button>
          <button onclick="voiceNotificationManager.respondToCall(${data.request_id}, false)"
                  class="flex-1 bg-slate-200 hover:bg-slate-300 text-slate-700 text-sm font-bold py-2 px-3 rounded-lg transition-colors">
            거절
          </button>
        </div>
      </div>
    `

    headerList.insertBefore(headerCard, headerList.firstChild)

    // 헤더용 카운트다운 시작
    this.startHeaderCountdown(data.request_id, expiresAt)
  }

  startHeaderCountdown(requestId: number, expiresAt: Date) {
    const interval = window.setInterval(() => {
      const remaining = Math.max(0, Math.floor((expiresAt.getTime() - Date.now()) / 1000))
      const countdownEl = document.getElementById(`header-countdown-${requestId}`)

      if (countdownEl) {
        countdownEl.textContent = `${remaining}s`
      }

      if (remaining <= 0) {
        clearInterval(interval)
        this.removeFromHeaderNotificationPanel(requestId)
      }
    }, 1000)
  }

  removeFromHeaderNotificationPanel(requestId: number) {
    const headerCard = document.getElementById(`header-notification-${requestId}`)
    const headerList = document.getElementById("header-notification-list")
    const headerNoNotifications = document.getElementById("header-no-notifications")
    const headerBadge = document.getElementById("header-notification-badge")

    if (headerCard) {
      headerCard.remove()
    }

    // 헤더 배지 업데이트
    if (headerBadge) {
      const count = Math.max(0, parseInt(headerBadge.textContent || "0") - 1)
      headerBadge.textContent = count.toString()
      if (count === 0) {
        headerBadge.classList.add("hidden")
      }
    }

    // 남은 알림이 없으면 "알림 없음" 메시지 표시
    if (headerList && headerNoNotifications) {
      const remainingCards = headerList.querySelectorAll("[id^='header-notification-']")
      if (remainingCards.length === 0) {
        headerNoNotifications.classList.remove("hidden")
      }
    }
  }

  startPanelCountdown(requestId: number, expiresAt: Date) {
    const interval = window.setInterval(() => {
      const remaining = Math.max(0, Math.floor((expiresAt.getTime() - Date.now()) / 1000))
      const countdownEl = document.getElementById(`panel-countdown-${requestId}`)

      if (countdownEl) {
        countdownEl.textContent = `${remaining}s`
      }

      if (remaining <= 0) {
        clearInterval(interval)
        this.removeFromNotificationPanel(requestId)
      }
    }, 1000)
  }

  removeFromNotificationPanel(requestId: number) {
    const panelCard = document.getElementById(`panel-notification-${requestId}`)
    const panel = document.getElementById("notification-panel")
    const noNotifications = document.getElementById("no-notifications")
    const badge = document.getElementById("notification-badge")

    if (panelCard) {
      panelCard.remove()
    }

    // 배지 업데이트
    if (badge) {
      const count = Math.max(0, parseInt(badge.textContent || "0") - 1)
      badge.textContent = count.toString()
      if (count === 0) {
        badge.classList.add("hidden")
      }
    }

    // 남은 알림이 없으면 "알림 없음" 메시지 표시
    if (panel && noNotifications) {
      const remainingCards = panel.querySelectorAll("[id^='panel-notification-']")
      if (remainingCards.length === 0) {
        noNotifications.classList.remove("hidden")
      }
    }
  }

  startCountdown(requestId: number, expiresAt: Date) {
    if (this.countdownInterval) {
      clearInterval(this.countdownInterval)
    }

    const countdownEl = document.getElementById(`countdown-${requestId}`)

    this.countdownInterval = window.setInterval(() => {
      const remaining = Math.max(0, Math.floor((expiresAt.getTime() - Date.now()) / 1000))

      if (countdownEl) {
        countdownEl.textContent = remaining.toString()
      }

      if (remaining <= 0) {
        this.clearCurrentNotification()
        this.showToast("연결 요청이 만료되었습니다", "warning")
      }
    }, 1000)
  }

  showAcceptedNotification(data: RequestAcceptedData) {
    this.showToast(`${data.callee_name}님이 연결 요청을 수락했습니다! 🎉`, "success")
  }

  showRejectedNotification(data: RequestRejectedData) {
    this.showToast(`${data.callee_name}님이 연결 요청을 거절했습니다`, "error")
  }

  showToast(message: string, type: "success" | "error" | "warning" | "info") {
    const colors = {
      success: "from-emerald-600 to-green-600 border-emerald-400/30",
      error: "from-red-600 to-rose-600 border-red-400/30",
      warning: "from-amber-600 to-orange-600 border-amber-400/30",
      info: "from-blue-600 to-indigo-600 border-blue-400/30"
    }

    const icons = {
      success: `<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/>`,
      error: `<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>`,
      warning: `<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/>`,
      info: `<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>`
    }

    const toast = document.createElement("div")
    toast.className = `bg-gradient-to-r ${colors[type]} text-white rounded-xl shadow-xl p-4 max-w-sm animate-slide-in border flex items-center space-x-3`
    toast.innerHTML = `
      <svg class="w-6 h-6 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        ${icons[type]}
      </svg>
      <span class="font-medium">${this.escapeHtml(message)}</span>
    `

    this.notificationContainer?.appendChild(toast)

    // 5초 후 자동 제거
    setTimeout(() => {
      toast.classList.add("animate-slide-out")
      setTimeout(() => toast.remove(), 300)
    }, 5000)
  }

  async respondToCall(requestId: number, accepted: boolean) {
    this.clearCurrentNotification()
    this.removeFromNotificationPanel(requestId)
    this.removeFromHeaderNotificationPanel(requestId)

    try {
      const response = await fetch("/voice/respond", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-CSRF-Token": this.getCSRFToken()
        },
        body: JSON.stringify({ request_id: requestId, accepted })
      })

      const data = await response.json()

      if (data.success) {
        if (accepted) {
          this.showToast("연결 요청을 수락했습니다", "success")
        } else {
          this.showToast("연결 요청을 거절했습니다", "info")
        }
      } else {
        this.showToast(data.error || "오류가 발생했습니다", "error")
      }
    } catch (error) {
      console.error("Failed to respond to call:", error)
      this.showToast("요청 처리 중 오류가 발생했습니다", "error")
    }
  }

  clearCurrentNotification() {
    if (this.countdownInterval) {
      clearInterval(this.countdownInterval)
      this.countdownInterval = null
    }
    if (this.currentNotification) {
      this.currentNotification.remove()
      this.currentNotification = null
    }
  }

  playNotificationSound() {
    // Web Audio API로 간단한 알림음 생성
    try {
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)()
      const oscillator = audioContext.createOscillator()
      const gainNode = audioContext.createGain()

      oscillator.connect(gainNode)
      gainNode.connect(audioContext.destination)

      oscillator.frequency.setValueAtTime(880, audioContext.currentTime)
      oscillator.frequency.setValueAtTime(1100, audioContext.currentTime + 0.1)
      oscillator.frequency.setValueAtTime(880, audioContext.currentTime + 0.2)

      gainNode.gain.setValueAtTime(0.3, audioContext.currentTime)
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5)

      oscillator.start(audioContext.currentTime)
      oscillator.stop(audioContext.currentTime + 0.5)
    } catch (e) {
      // 오디오 재생 실패 시 무시
    }
  }

  getCSRFToken(): string {
    const meta = document.querySelector('meta[name="csrf-token"]')
    return meta?.getAttribute("content") || ""
  }

  escapeHtml(text: string): string {
    const div = document.createElement("div")
    div.textContent = text
    return div.innerHTML
  }
}

// 전역 인스턴스 생성
const voiceNotificationManager = new VoiceNotificationManager()

// DOM 로드 시 연결
document.addEventListener("DOMContentLoaded", () => {
  console.log("[VoiceNotification] DOMContentLoaded fired")
  // 로그인된 사용자인 경우에만 연결
  const userMeta = document.querySelector('meta[name="current-user-id"]')
  console.log("[VoiceNotification] User meta tag:", userMeta)
  if (userMeta) {
    console.log("[VoiceNotification] User ID:", userMeta.getAttribute("content"))
    voiceNotificationManager.connect()
  } else {
    console.log("[VoiceNotification] No user meta tag - not logged in")
  }
})

// Turbo 네비게이션 시에도 연결 유지
document.addEventListener("turbo:load", () => {
  if (document.querySelector('meta[name="current-user-id"]') && !voiceNotificationManager.subscription) {
    voiceNotificationManager.connect()
  }
})

// 전역에서 접근 가능하도록 설정
;(window as any).voiceNotificationManager = voiceNotificationManager

export default voiceNotificationManager
