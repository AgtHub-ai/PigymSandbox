import React, {
  ReactNode,
  cloneElement,
  isValidElement,
  memo,
  useEffect,
  useRef,
} from 'react'

import { FFIcon } from '../icon'
import _ from 'lodash'
import styles from './style.module.scss'
import { useImmer } from 'use-immer'

export type ProLoadingProps = {
  loading?: boolean
  children?: ReactNode
  tips?: string
}

export const ProLoading = memo<ProLoadingProps>(
  ({ children, loading, tips = '加载中...' }) => {
    const [state, setState] = useImmer({
      left: 0,
      top: 0,
      width: 0,
      height: 0,
    })

    const childRef = useRef<HTMLElement>(null)

    const enChild = isValidElement(children)
      ? cloneElement(children, {
          // @ts-ignore
          ref: childRef as any,
        })
      : children

    const contentRef = useRef<HTMLDivElement>(null)
    const updateStyle = (child: HTMLElement) => {
      const rect = child.getBoundingClientRect()

      setState((draft) => {
        draft.left = rect.left
        draft.top = rect.top
        draft.width = rect.width
        draft.height = rect.height
      })
    }
    useEffect(() => {
      if (childRef.current) {
        const child = childRef.current

        const observer = new ResizeObserver((entries) => {
          updateStyle(child as HTMLElement)
        })

        observer.observe(child)
        const fn = () => {
          updateStyle(child as HTMLElement)
        }
        window.addEventListener('scroll', fn)

        return () => {
          observer.disconnect()
          window.removeEventListener('scroll', fn)
        }
      }
    }, [])
    return (
      <>
        <div
          className={styles.loading}
          style={{
            ...state,
            pointerEvents: loading ? 'auto' : 'none',
            visibility: loading ? 'visible' : 'hidden',
          }}
        >
          <FFIcon type="loading-outlined" />
          <p>{tips}</p>
        </div>

        {enChild}
      </>
    )
  }
)
