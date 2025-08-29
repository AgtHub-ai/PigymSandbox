import { CharacterSpriteMaterialModel } from '@/types/domains/sandbox.domain'
import { Checkbox } from 'antd'
import { MediaItem } from '@/components'
import { cn } from '@/lib/css'
import { useSandboxStore } from '@/store/sandbox.store'

export type SpriteSelectorProps = Partial<{
  value: string
  onChange: (value: string) => void
}>

export const SpriteSelector = ({ value, onChange }: SpriteSelectorProps) => {
  const { characterSpriteMaterials: sprites, sandbox } = useSandboxStore()
  const formatAvatarUrl = (sprite: CharacterSpriteMaterialModel) => {
    const prefix = sprite.base_url || sandbox.state.assets.url
    return `${prefix}${sprite.portrait_key}`
  }
  return (
    <div
      className="grid gap-2"
      style={{
        gridTemplateColumns: 'repeat(auto-fill, minmax(78px, 1fr))',
      }}
    >
      {sprites.map((sprite) => {
        return (
          <div
            className={cn(
              'flex gap-2 items-center border border-light p-2 rounded-md cursor-pointer hover:border-primary',
              {
                'border-primary': sprite.id === value,
              }
            )}
            onClick={() => onChange?.(value === sprite.id ? '' : sprite.id)}
          >
            <Checkbox
              checked={sprite.id === value}
              onChange={(e) => onChange?.(e.target.checked ? sprite.id : '')}
            />
            <MediaItem
              key={sprite.id}
              src={formatAvatarUrl(sprite)}
              imageSize={20}
            ></MediaItem>
          </div>
        )
      })}
    </div>
  )
}
