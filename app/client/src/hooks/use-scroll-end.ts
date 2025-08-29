import { useCallback, useRef } from 'react'

import { animate } from 'animejs'

export const useScrollEnd = () => {
  const domRef = useRef<HTMLDivElement>(null)
  const play = useCallback(() => {
    animate(domRef.current, {
      scrollTop: domRef.current?.scrollHeight,
      duration: 400,
      easing: 'linear',
    })
  }, [])
  return { domRef, play }
}
