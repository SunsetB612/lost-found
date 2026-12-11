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
    const notifyMatches = () => {
      window.dispatchEvent(new Event('matches-updated'))
    }
    const notifyMatchRemoved = () => {
      notifyMatches()
      window.dispatchEvent(new Event('match-removed'))
    }

    source.addEventListener('message-created', notifyMessages)
    source.addEventListener('system-notification', notifyMessages)
    source.addEventListener('unread-updated', notifyMessages)
    source.addEventListener('match-created', notifyMatches)
    source.addEventListener('match-updated', notifyMatches)
    source.addEventListener('match-removed', notifyMatchRemoved)

    return () => {
      source.removeEventListener('message-created', notifyMessages)
      source.removeEventListener('system-notification', notifyMessages)
      source.removeEventListener('unread-updated', notifyMessages)
      source.removeEventListener('match-created', notifyMatches)
      source.removeEventListener('match-updated', notifyMatches)
      source.removeEventListener('match-removed', notifyMatchRemoved)
      source.close()
    }
  }, [enabled])
}
