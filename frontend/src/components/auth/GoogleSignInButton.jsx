import { useEffect, useRef, useState } from 'react'

const SCRIPT_SRC = 'https://accounts.google.com/gsi/client'
let scriptLoadPromise = null

function loadGoogleScript() {
  if (scriptLoadPromise) return scriptLoadPromise
  scriptLoadPromise = new Promise((resolve, reject) => {
    if (window.google?.accounts?.id) return resolve()
    const script = document.createElement('script')
    script.src = SCRIPT_SRC
    script.async = true
    script.defer = true
    script.onload = resolve
    script.onerror = reject
    document.head.appendChild(script)
  })
  return scriptLoadPromise
}

/**
 * Renders Google's own "Sign in with Google" button and forwards the ID
 * token credential to onCredential. Renders nothing if no client ID is
 * configured (VITE_GOOGLE_CLIENT_ID) — Google Sign-In is fully optional and
 * the rest of the app works without it.
 */
export default function GoogleSignInButton({ onCredential, onError }) {
  const containerRef = useRef(null)
  const [ready, setReady] = useState(false)
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID

  useEffect(() => {
    if (!clientId) return
    let cancelled = false

    loadGoogleScript()
      .then(() => {
        if (cancelled || !window.google?.accounts?.id) return
        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: (response) => {
            if (response?.credential) onCredential(response.credential)
            else onError?.(new Error('Google Sign-In did not return a credential'))
          },
        })
        setReady(true)
      })
      .catch(() => onError?.(new Error('Failed to load Google Sign-In')))

    return () => { cancelled = true }
  }, [clientId]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (ready && containerRef.current && window.google?.accounts?.id) {
      window.google.accounts.id.renderButton(containerRef.current, {
        theme: 'filled_black',
        size: 'large',
        shape: 'pill',
        width: containerRef.current.offsetWidth || 320,
      })
    }
  }, [ready])

  if (!clientId) return null

  return <div ref={containerRef} className="w-full flex justify-center [&>div]:w-full" />
}
