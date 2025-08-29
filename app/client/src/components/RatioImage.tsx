import { ImgHTMLAttributes, memo } from 'react'

import { cn } from '@/lib/css'

export type RatioImageData = {
  src: string
  src2x?: string
}

export type RatioImageProps = Partial<
  {
    data: RatioImageData
    only2x?: boolean
  } & ImgHTMLAttributes<HTMLImageElement>
>

export const RatioImage = memo<RatioImageProps>(
  ({ className, data, only2x = false, ...otherProps }) => {
    const props: ImgHTMLAttributes<HTMLImageElement> = {
      ...otherProps,
    }
    if (only2x) {
      props.src = data?.src2x
    } else {
      props.src = data?.src
      if (data?.src2x) {
        props.srcSet = `${data?.src2x} 2x`
      }
    }
    return <img className={cn('align-middle', className)} {...props} />
  }
)
