import { useLayoutEffect } from 'react'
import type { RefObject } from 'react'

/**
 * B-043: the start screen headline is exactly as wide as the logo above it and stays on one
 * line. Each device draws it in its own system font, so the size is measured on the device.
 */
export function useHeadlineFitsLogo(container: RefObject<HTMLElement | null>, active: boolean) {
  useLayoutEffect(() => {
    const text = container.current?.querySelector<HTMLElement>('h1'), brand = container.current?.querySelector<HTMLElement>('.brand-hero')
    if (!active || !text || !brand) return
    const fit = () => {
      const target = brand.getBoundingClientRect().width
      if (!target) return
      text.style.fontSize = '100px'
      const range = document.createRange(); range.selectNodeContents(text)
      const width = range.getBoundingClientRect().width
      if (width) text.style.fontSize = `${Math.max(16, Math.min(72, 100 * target / width))}px`
    }
    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(brand)
    return () => observer.disconnect()
  }, [container, active])
}
