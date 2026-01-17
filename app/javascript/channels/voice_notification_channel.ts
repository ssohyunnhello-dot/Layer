console.log("[DEBUG] voice_notification_channel.ts loading...")
import Pusher from "pusher-js"
console.log("[DEBUG] Pusher imported:", typeof Pusher)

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

interface WebRTCSignalData {
  type: string
  sender_id: number
  sender_name: string
  data: any
}

class VoiceNotificationManager {
  pusher: Pusher | null = null
  channel: any = null
  notificationContainer: HTMLElement | null = null
  currentNotification: HTMLElement | null = null
  countdownInterval: number | null = null
  userId: number | null = null

  connect() {
    const userMeta = document.querySelector('meta[name="current-user-id"]')
    const pusherKeyMeta = document.querySelector('meta[name="pusher-key"]')
    const pusherClusterMeta = document.querySelector('meta[name="pusher-cluster"]')

    if (!userMeta || !pusherKeyMeta) {
      console.log("[VoiceNotification] Missing user or Pusher config")
      return
    }

    this.userId = parseInt(userMeta.getAttribute("content") || "0")
    const pusherKey = pusherKeyMeta.getAttribute("content") || ""
    const pusherCluster = pusherClusterMeta?.getAttribute("content") || "ap3"

    if (!this.userId || !pusherKey) {
      console.log("[VoiceNotification] Invalid user ID or Pusher key")
      return
    }

    console.log("[VoiceNotification] Connecting to Pusher...")

    this.pusher = new Pusher(pusherKey, {
      cluster: pusherCluster,
    })

    this.channel = this.pusher.subscribe(`voice-notifications-${this.userId}`)

    this.channel.bind("pusher:subscription_succeeded", () => {
      console.log("[VoiceNotification] Connected successfully!")
    })

    this.channel.bind("pusher:subscription_error", (error: any) => {
      console.log("[VoiceNotification] Connection error:", error)
    })

    // Bind to events
    this.channel.bind("incoming-call", (data: IncomingCallData) => {
      console.log("[VoiceNotification] Received incoming call:", data)
      this.showIncomingCallNotification(data)
    })

    this.channel.bind("request-accepted", (data: RequestAcceptedData) => {
      console.log("[VoiceNotification] Request accepted:", data)
      this.handleRequestAccepted(data)
    })

    this.channel.bind("request-rejected", (data: RequestRejectedData) => {
      console.log("[VoiceNotification] Request rejected:", data)
      this.showRejectedNotification(data)
    })

    this.channel.bind("webrtc-offer", (data: WebRTCSignalData) => {
      console.log("[VoiceNotification] Received WebRTC offer")
      this.handleWebRTCOffer(data)
    })

    this.channel.bind("webrtc-answer", (data: WebRTCSignalData) => {
      console.log("[VoiceNotification] Received WebRTC answer")
      this.handleWebRTCAnswer(data)
    })

    this.channel.bind("webrtc-ice-candidate", (data: WebRTCSignalData) => {
      console.log("[VoiceNotification] Received ICE candidate")
      this.handleWebRTCIceCandidate(data)
    })

    this.channel.bind("webrtc-hangup", (data: WebRTCSignalData) => {
      console.log("[VoiceNotification] Received hangup")
      this.handleWebRTCHangup(data)
    })

    this.createNotificationContainer()
  }

  disconnect() {
    if (this.channel) {
      this.channel.unbind_all()
      this.pusher?.unsubscribe(`voice-notifications-${this.userId}`)
    }
    if (this.pusher) {
      this.pusher.disconnect()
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

  showIncomingCallNotification(data: IncomingCallData) {
    this.clearCurrentNotification()

    const expiresAt = new Date(data.expires_at)

    const notification = document.createElement("div")
    notification.id = `voice-notification-${data.request_id}`
    notification.className = "bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-2xl shadow-2xl p-6 max-w-sm border border-indigo-400/30"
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
        <button onclick="window.voiceNotificationManager.respondToCall(${data.request_id}, true)"
                class="flex-1 bg-emerald-500 hover:bg-emerald-400 text-white font-bold py-3 px-4 rounded-xl transition-all duration-200">
          수락
        </button>
        <button onclick="window.voiceNotificationManager.respondToCall(${data.request_id}, false)"
                class="flex-1 bg-red-500/80 hover:bg-red-500 text-white font-bold py-3 px-4 rounded-xl transition-all duration-200">
          거절
        </button>
      </div>
    `

    this.notificationContainer?.appendChild(notification)
    this.currentNotification = notification
    this.startCountdown(data.request_id, expiresAt)
    this.playNotificationSound()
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

  handleRequestAccepted(data: RequestAcceptedData) {
    this.showToast(`${data.callee_name}님이 연결 요청을 수락했습니다!`, "success")
    const webRTCManager = (window as any).webRTCManager
    if (webRTCManager) {
      webRTCManager.startCall(data.callee_id, data.callee_name)
    }
  }

  showRejectedNotification(data: RequestRejectedData) {
    this.showToast(`${data.callee_name}님이 연결 요청을 거절했습니다`, "error")
  }

  handleWebRTCOffer(data: WebRTCSignalData) {
    const webRTCManager = (window as any).webRTCManager
    if (webRTCManager) {
      webRTCManager.handleOffer(data.data, data.sender_id, data.sender_name)
    }
  }

  handleWebRTCAnswer(data: WebRTCSignalData) {
    const webRTCManager = (window as any).webRTCManager
    if (webRTCManager) {
      webRTCManager.handleAnswer(data.data)
    }
  }

  handleWebRTCIceCandidate(data: WebRTCSignalData) {
    const webRTCManager = (window as any).webRTCManager
    if (webRTCManager) {
      webRTCManager.handleIceCandidate(data.data)
    }
  }

  handleWebRTCHangup(data: WebRTCSignalData) {
    const webRTCManager = (window as any).webRTCManager
    if (webRTCManager) {
      webRTCManager.handleHangup()
    }
    this.showToast(`${data.sender_name}님이 연결을 종료했습니다`, "info")
  }

  showToast(message: string, type: "success" | "error" | "warning" | "info") {
    const colors = {
      success: "from-emerald-600 to-green-600",
      error: "from-red-600 to-rose-600",
      warning: "from-amber-600 to-orange-600",
      info: "from-blue-600 to-indigo-600"
    }

    const toast = document.createElement("div")
    toast.className = `bg-gradient-to-r ${colors[type]} text-white rounded-xl shadow-xl p-4 max-w-sm border flex items-center space-x-3`
    toast.innerHTML = `<span class="font-medium">${this.escapeHtml(message)}</span>`

    this.notificationContainer?.appendChild(toast)

    setTimeout(() => {
      toast.remove()
    }, 5000)
  }

  async respondToCall(requestId: number, accepted: boolean) {
    this.clearCurrentNotification()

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
    try {
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)()
      const oscillator = audioContext.createOscillator()
      const gainNode = audioContext.createGain()

      oscillator.connect(gainNode)
      gainNode.connect(audioContext.destination)

      oscillator.frequency.setValueAtTime(880, audioContext.currentTime)
      oscillator.frequency.setValueAtTime(1100, audioContext.currentTime + 0.1)

      gainNode.gain.setValueAtTime(0.3, audioContext.currentTime)
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5)

      oscillator.start(audioContext.currentTime)
      oscillator.stop(audioContext.currentTime + 0.5)
    } catch (e) {
      // Ignore audio errors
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

// Global instance
const voiceNotificationManager = new VoiceNotificationManager()

// Connect on DOM load
document.addEventListener("DOMContentLoaded", () => {
  const userMeta = document.querySelector('meta[name="current-user-id"]')
  if (userMeta) {
    voiceNotificationManager.connect()
  }
})

// Reconnect on Turbo navigation
document.addEventListener("turbo:load", () => {
  if (document.querySelector('meta[name="current-user-id"]') && !voiceNotificationManager.pusher) {
    voiceNotificationManager.connect()
  }
})

// Make accessible globally
;(window as any).voiceNotificationManager = voiceNotificationManager

export default voiceNotificationManager
