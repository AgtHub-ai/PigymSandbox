import { CSSProperties, ReactNode, memo, useMemo } from 'react'
import { Image, Spin, Upload, UploadProps, message } from 'antd'
import { UseUploaderOptions, useUploader } from '@/hooks/use-uploader'
import { getImageSize, isImageUrl } from '@/utils'

import { IconText } from '../icon-text'
import { RcFile } from 'antd/es/upload'
import { appStorage } from '@/lib/storage'
import styles from './style.module.scss'
import { usePasteFiles } from '@/hooks/use-paste-files'

export type UploadImageProps = Partial<{
  value: string
  onChange: (value: string) => void
  placeholder: string
  formatKey: UseUploaderOptions['formatKey']
  paste: boolean
  fileSizeLimit: number // 文件大小限制 单位：mb
  sizeLimit: Partial<{
    width: number
    height: number
    rule: 'lt' | 'gt' | 'eq'
  }> // 文件尺寸大小限制 单位：像素
}>

export const UploadImage = memo<UploadImageProps>(
  ({
    onChange,
    fileSizeLimit = 1,
    sizeLimit,
    value,
    formatKey,
    placeholder,
    paste = false,
  }) => {
    const { customRequest, state, uploadFile } = useUploader({
      formatKey,
      onChange(value) {
        onChange?.(value)
      },
    })

    usePasteFiles(async (files) => {
      const file = files?.[0]
      if (!file) return
      if (handleBeforeUpload(file)) {
        uploadFile(file)
      }
    }, paste)

    const url = useMemo(() => {
      if (!value) return ''
      return isImageUrl(value as string)
        ? value
        : appStorage.formatUrl(value as string)
    }, [value])

    const handleBeforeUpload = async (file: File) => {
      const limitMb = fileSizeLimit * 1024 * 1024
      if (file.size > limitMb) {
        message.error('图片不能超过' + fileSizeLimit + 'MB')
        return false
      }

      if (sizeLimit) {
        const { width, height, rule } = sizeLimit
        const { width: w, height: h } = await getImageSize(file)
        switch (rule) {
          case 'eq':
            if (width !== w || height !== h) {
              message.error('图片尺寸不符合要求')
              return false
            }
            break
          case 'lt':
            if (width > w || height > h) {
              message.error('图片尺寸不符合要求')
              return false
            }
          case 'gt':
            if (width < w || height < h) {
              message.error('图片尺寸不符合要求')
              return false
            }
            break
        }
      }
      return true
    }

    const uploadProps: UploadProps = {
      showUploadList: false,
      beforeUpload: handleBeforeUpload,
      customRequest: customRequest,
      accept: 'image/png,image/jpeg,image/gif',
    }

    return (
      <Spin spinning={state.loading}>
        <div className={styles.wrap}>
          {url ? (
            <div className="flex flex-wrap items-center gap-3 ">
              <Image
                src={url}
                wrapperClassName="w-[200px] object-contain border"
              />
              <IconText
                type="primary"
                onClick={() => {
                  onChange?.('')
                }}
              >
                重新上传
              </IconText>
            </div>
          ) : (
            <Upload {...uploadProps}>
              <div className="flex flex-col items-center w-full gap-3 p-4 border border-dashed rounded-md hover:border-primary">
                <p className="text-secondary">
                  {placeholder || (
                    <>
                      <span>
                        支持png、jpg、gif图片，文件大小不超过{fileSizeLimit}MB
                      </span>
                    </>
                  )}
                </p>
                {paste && (
                  <p className="text-secondary">
                    支持粘贴上传，如果剪贴板有文件的话
                  </p>
                )}
                <IconText type="primary">点击上传</IconText>
              </div>
            </Upload>
          )}
        </div>
      </Spin>
    )
  }
)
