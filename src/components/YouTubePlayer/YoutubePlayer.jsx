import { useEffect, useId, useRef, useState } from 'react'
import { loadYoutubeApi } from '../../lib/youtube.js'
import { useMessages } from '../../context/LanguageContext.jsx'
import styles from './YoutubePlayer.module.css'

export function YoutubePlayer({ youtubeId, title, onEnded }) {
  const { t } = useMessages('learning')
  const hostId = useId().replace(/:/g, '')
  const playerRef = useRef(null)
  const onEndedRef = useRef(onEnded)
  const titleRef = useRef(title)
  const [error, setError] = useState(null)

  useEffect(() => {
    onEndedRef.current = onEnded
  }, [onEnded])

  useEffect(() => {
    titleRef.current = title
    const iframe = document.querySelector(`#yt-${hostId} iframe`) ?? document.querySelector(`iframe#yt-${hostId}`)
    iframe?.setAttribute('title', title)
  }, [hostId, title])

  useEffect(() => {
    let cancelled = false
    let player

    setError(null)

    if (!youtubeId) {
      setError('videoMissing')
      return () => {
        cancelled = true
      }
    }

    loadYoutubeApi()
      .then((YT) => {
        if (cancelled) return
        player = new YT.Player(`yt-${hostId}`, {
          videoId: youtubeId,
          host: 'https://www.youtube-nocookie.com',
          playerVars: {
            rel: 0,
            modestbranding: 1,
            playsinline: 1,
          },
          events: {
            onReady(event) {
              event.target.getIframe()?.setAttribute('title', titleRef.current)
            },
            onStateChange(event) {
              if (event.data === YT.PlayerState.ENDED) {
                onEndedRef.current?.()
              }
            },
            onError() {
              setError('videoEmbed')
            },
          },
        })
        playerRef.current = player
      })
      .catch(() => {
        if (!cancelled) {
          setError('videoLoad')
        }
      })

    return () => {
      cancelled = true
      try {
        player?.destroy?.()
      } catch {
        // player may already be gone
      }
      playerRef.current = null
    }
  }, [hostId, youtubeId])

  return (
    <div className={styles.wrap}>
      <div className={styles.frame} dir="ltr">
        <div id={`yt-${hostId}`} className={styles.player} title={title} />
      </div>
      {error ? <p className={styles.error}>{t(error)}</p> : null}
    </div>
  )
}
