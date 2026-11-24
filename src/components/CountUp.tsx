import { useEffect, useRef, useState } from 'react'

const reduced = () => typeof document !== 'undefined' && (document.documentElement.classList.contains('reduce-motion') || (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches))

/** A figure that counts up to its value the first time it shows (and eases to a new value when it changes). Shows the final value at once under "reduce motion". */
export default function CountUp({ value, duration = 800, format = (n: number) => n.toLocaleString() }: { value: number; duration?: number; format?: (n: number) => string }) {
  const [shown, setShown] = useState(() => (reduced() ? value : 0))
  const from = useRef(shown)
  useEffect(() => {
    if (reduced() || typeof requestAnimationFrame !== 'function') { setShown(value); from.current = value; return }
    const start = performance.now(), begin = from.current
    let raf = 0
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration)
      const eased = 1 - Math.pow(1 - t, 3)
      const v = begin + (value - begin) * eased
      from.current = v
      setShown(t < 1 ? Math.round(v) : value)
      if (t < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [value, duration])
  return <>{format(shown)}</>
}
