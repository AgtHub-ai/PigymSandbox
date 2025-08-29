import { CSSProperties, ReactNode, useMemo } from 'react'

import { cn } from '@/lib/css'

export type MediaItemProps = Partial<{
  src: string
  alt: string
  imageSize: number | [number, number]
  fit: 'cover' | 'contain' | 'none' | 'fill'
  radius: number | string
  title: ReactNode
  desc: ReactNode
  space: number
  className: string
  style: CSSProperties
}>

export const MediaItem = ({
  src,
  alt,
  imageSize = 40,
  fit = 'cover',
  title,
  desc,
  space = 16,
  className,
  radius,
  style,
}: MediaItemProps) => {
  const imageStyle = useMemo(() => {
    let res: CSSProperties = {}
    if (typeof imageSize === 'number')
      res = { width: imageSize, height: imageSize }
    else if (Array.isArray(imageSize) && imageSize.length === 2) {
      res = {
        width: imageSize[0],
        height: imageSize[1],
      }
    }
    if (radius) {
      res.borderRadius = radius
      res.overflow = 'hidden'
    }
    return res
  }, [imageSize, radius])

  return (
    <div
      className={cn('flex items-center', className)}
      style={{ gap: space, ...style }}
    >
      {src && (
        <div className="flex items-center justify-center" style={imageStyle}>
          <img
            className={cn(
              'align-middle border-none outline-none w-full h-full',
              {
                'object-fill': fit === 'fill',
                'object-contain': fit === 'contain',
                'object-cover': fit === 'cover',
                'object-none': fit === 'none',
              }
            )}
            src={src}
            alt={alt}
          />
        </div>
      )}
      <div className="flex flex-col gap-2">
        {title && <div className="text-sm ">{title}</div>}
        {desc && <div className="text-xs leading-4 text-secondary">{desc}</div>}
      </div>
    </div>
  )
}
