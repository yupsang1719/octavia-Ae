import { useEffect, useRef } from 'react'

// The Chrysalis script renders its calculator where its own <script> tag sits,
// so we inject the tag into this container on mount.
export default function ChrysalisCalculator({ src }) {
  const ref = useRef(null)

  useEffect(() => {
    const el = ref.current
    if (!el || !src) return
    const script = document.createElement('script')
    script.src = src
    script.async = true
    el.appendChild(script)
    return () => { el.innerHTML = '' }
  }, [src])

  return <div ref={ref} data-integration="chrysalis-finance" />
}
