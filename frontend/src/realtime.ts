import { useEffect } from 'react'

export function useRealtimeEvents(enabled: boolean) {
  useEffect(() => {
    if (!enabled) {
      return
    }

    const source = new EventSource('/api/realtime/events', {
      withCredentials: true,
    })
    const notifyMessages = () => {
      window.dispatchEvent(new Event('messages-updated'))
    }

    source.addEventListener('message-created', notifyMessages)
    source.addEventListener('system-notification', notifyMessages)
    source.addEventListener('unread-updated', notifyMessages)

    return () => {
      source.removeEventListener('message-created', notifyMessages)
      source.removeEventListener('system-notification', notifyMessages)
      source.removeEventListener('unread-updated', notifyMessages)
      source.close()
    }
  }, [enabled])
}
