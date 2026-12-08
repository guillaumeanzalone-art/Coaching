import { Capacitor, registerPlugin } from '@capacitor/core'

const Display = registerPlugin('ValebrumeDisplay')
const SystemBars = registerPlugin('SystemBars')

export function mountValebrumePresentation(wrap, frame, launch) {
  const native = Capacitor.isNativePlatform()
  const ios = Capacitor.getPlatform() === 'ios'
  const gameUrl = frame.getAttribute('src')
  let open = false
  let disposed = false
  let immersive = true
  let pending = Promise.resolve()
  const safeArea = document.createElement('span')
  safeArea.hidden = true
  for (const edge of ['top', 'right', 'bottom', 'left']) {
    safeArea.style.setProperty('padding-' + edge, 'env(safe-area-inset-' + edge + ', 0px)')
  }
  wrap.append(safeArea)

  function syncViewport() {
    if (!open || disposed) return
    const style = getComputedStyle(safeArea)
    const insets = Object.fromEntries(['top', 'right', 'bottom', 'left'].map(edge => [
      edge, Number.parseFloat(style.getPropertyValue('padding-' + edge)) || 0,
    ]))
    frame.contentWindow?.postMessage({ type: 'vb-ultimate-safe-area', insets }, location.origin)
  }

  function unlockBrowserOrientation() {
    try { screen.orientation?.unlock?.() } catch { /* Optional browser API. */ }
  }

  function applyNative(active) {
    if (!native) return
    pending = pending.then(async () => {
      await (active ? Display.enter() : Display.exit())
      if (ios) await setHomeIndicator(active)
    }).catch(() => {})
  }

  function setHomeIndicator(hidden) {
    const options = { bar: 'NavigationBar' }
    return hidden ? SystemBars.hide(options) : SystemBars.show(options)
  }

  function expand() {
    if (disposed || open) return
    if (frame.getAttribute('src') !== gameUrl) frame.setAttribute('src', gameUrl)
    open = true
    immersive = true
    wrap.classList.add('is-fullscreen')
    document.body.classList.add('vb-ultimate-lock')
    applyNative(true)
    syncViewport()
  }

  function restore() {
    if (!open) return
    open = false
    if (document.fullscreenElement === wrap) void document.exitFullscreen().catch(() => {})
    if (!native) unlockBrowserOrientation()
    wrap.classList.remove('is-fullscreen')
    document.body.classList.remove('vb-ultimate-lock')
    applyNative(false)
  }

  function toggle() {
    if (native) {
      immersive = !immersive
      const active = immersive
      pending = pending.then(async () => {
        await Display.fullscreen({ active })
        if (ios) await setHomeIndicator(active)
      }).catch(() => {})
      return
    }
    if (document.fullscreenElement === wrap) {
      void document.exitFullscreen().catch(() => {})
      unlockBrowserOrientation()
    } else {
      void wrap.requestFullscreen?.().then(() => screen.orientation?.lock?.('landscape')).catch(() => {})
    }
  }

  function handle(action) {
    if (action === 'toggle' && open) toggle()
    if (action === 'exit' && open) {
      restore()
      frame.setAttribute('src', 'about:blank')
      launch.focus()
    }
  }

  function onLaunch() {
    expand()
    if (!native && !document.fullscreenElement) toggle()
  }

  function dispose() {
    disposed = true
    restore()
    window.removeEventListener('pagehide', restore)
    window.removeEventListener('pageshow', reopen)
    window.removeEventListener('resize', syncViewport)
    window.visualViewport?.removeEventListener('resize', syncViewport)
    frame.removeEventListener('load', syncViewport)
    safeArea.remove()
  }

  function reopen(event) {
    if (event.persisted && frame.getAttribute('src') === gameUrl && wrap.isConnected) expand()
  }

  launch.onclick = onLaunch
  window.addEventListener('pagehide', restore)
  window.addEventListener('pageshow', reopen)
  window.addEventListener('resize', syncViewport)
  window.visualViewport?.addEventListener('resize', syncViewport)
  frame.addEventListener('load', syncViewport)
  expand()
  if (!native && navigator.userActivation?.isActive) toggle()
  return { handle, dispose }
}
