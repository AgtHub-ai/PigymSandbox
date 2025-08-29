import { useEffect, useRef } from 'react'

export const usePasteFiles = (
  fn: (files?: File[]) => void | Promise<void>,
  enable: boolean = true
) => {
  useEffect(() => {
    if (enable) {
      const handlePaste = async (e: ClipboardEvent) => {
        const files = e.clipboardData?.files || []
        await fn?.(Array.from(files))
      }

      window.addEventListener('paste', handlePaste)
      return () => {
        window.removeEventListener('paste', handlePaste)
      }
    }
  }, [fn, enable])
}
