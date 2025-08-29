import { Avatar, Button, Upload } from 'antd'
import { memo, useMemo } from 'react'

import { appStorage } from '@/lib/storage'
import { isImageUrl } from '@/utils'
import { useUploader } from '@/hooks/use-uploader'

export type UploadAvatarProps = Partial<{
  value: string
  onChange: (key: string) => void
}>

export const UploadAvatar = memo<UploadAvatarProps>(({ onChange, value }) => {
  const { customRequest } = useUploader({
    onChange(value, file, fileInfo) {
      onChange?.(value)
    },
  })

  const url = useMemo(() => {
    if (!value) return ''
    return isImageUrl(value as string)
      ? value
      : appStorage.formatUrl(value as string)
  }, [value])

  return (
    <Upload
      showUploadList={false}
      customRequest={customRequest}
      accept="image/png,image/jpeg,image/gif"
    >
      <div className="flex items-center gap-6">
        <Avatar src={url} shape="square" size={48} />
        <Button>
          <span>上传头像</span>
        </Button>
      </div>
    </Upload>
  )
})
