let apiPromise

export function loadYoutubeApi() {
  if (window.YT?.Player) {
    return Promise.resolve(window.YT)
  }

  if (!apiPromise) {
    apiPromise = new Promise((resolve, reject) => {
      const previous = window.onYouTubeIframeAPIReady
      const onReady = () => {
        previous?.()
        resolve(window.YT)
      }
      window.onYouTubeIframeAPIReady = onReady

      let script = document.querySelector('script[data-careerx-yt]')
      const needsInsert = !script
      if (needsInsert) {
        script = document.createElement('script')
        script.src = 'https://www.youtube.com/iframe_api'
        script.async = true
        script.dataset.careerxYt = 'true'
      }
      script.addEventListener('error', () => {
        script.remove()
        if (window.onYouTubeIframeAPIReady === onReady) window.onYouTubeIframeAPIReady = previous
        apiPromise = undefined
        reject(new Error('YouTube iframe API failed to load.'))
      }, { once: true })
      if (needsInsert) document.head.appendChild(script)
    })
  }

  return apiPromise
}
