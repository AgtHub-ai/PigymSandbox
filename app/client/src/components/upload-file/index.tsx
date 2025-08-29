import { ButtonProps, DraggerProps, Spin, Upload, message } from 'antd'
import { HTMLAttributes, ReactNode, memo } from 'react'
import { RcFile, UploadProps } from 'antd/es/upload'
import { UseUploaderOptions, useUploader } from '../../hooks/use-uploader'

import { FileInfo } from '@/utils'
import { IconText } from '../icon-text'
import styles from './style.module.scss'
import { usePasteFiles } from '@/hooks/use-paste-files'

export type UploadFileProps = Partial<{
  placeholder: ReactNode
  tip: ReactNode
  value: string
  accept: string
  paste: boolean
  fileSizeLimit: number // 文件大小限制 单位：mb
  formatKey: UseUploaderOptions['formatKey']
  onChange: (value: string, file: RcFile, fileInfo: FileInfo) => void
}>

export const UploadFile = memo<UploadFileProps>(
  ({
    placeholder,
    accept,
    value,
    tip,
    paste = false,
    fileSizeLimit,
    onChange,
    formatKey,
  }) => {
    const { customRequest, reset, state, uploadFile } = useUploader({
      formatKey,
      onChange(value, file, fileInfo) {
        onChange?.(value, file, fileInfo)
      },
    })

    const beforeUpload = async (file: File) => {
      if (fileSizeLimit) {
        const limitMb = fileSizeLimit * 1024 * 1024
        if (file.size > limitMb) {
          message.error('文件不能超过' + fileSizeLimit + 'MB')
          return false
        }
      }

      return true
    }

    usePasteFiles(async (files) => {
      const file = files?.[0]
      if (!file) return
      if (beforeUpload(file)) {
        uploadFile(file)
      }
    }, paste)

    const reupload: ButtonProps['onClick'] = (e) => {
      e.stopPropagation()
      reset()
      onChange?.('', null, null)
    }
    return (
      <Spin spinning={state.loading}>
        <Upload.Dragger
          className={styles.wrap}
          customRequest={customRequest}
          showUploadList={false}
          disabled={!!state?.file}
          accept={accept}
        >
          {state.file || value ? (
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm">
                {/* <RatioImage
                className="w-8 h-8"
                data={fileIconResolver.resolve(state?.fileInfo?.extname)}
              /> */}
                <span className="text-default">
                  {state?.fileInfo?.name || value}
                </span>
              </div>
              <IconText type="primary" onClick={reupload}>
                重新上传
              </IconText>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              <div>
                {placeholder}
                <IconText type="primary">上传文件</IconText>
              </div>
              <div className="text-xs text-light">{tip}</div>
            </div>
          )}
        </Upload.Dragger>
      </Spin>
    )
  }
)
