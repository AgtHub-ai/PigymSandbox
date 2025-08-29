import { DraggerProps, RcFile } from 'antd/es/upload'
import { FileInfo, getFileInfo } from '@/utils'

import { appStorage } from '@/lib/storage'
import { useEffect } from 'react'
import { useImmer } from 'use-immer'

export type UseUploaderOptions = {
  value?: string
  formatKey?: (fileInfo: FileInfo) => string
  enableClipboard?: boolean
  onChange?: (value: string, file: RcFile, fileInfo: FileInfo) => void
}

type UploaderState = {
  file: RcFile | null
  fileInfo: FileInfo | null
  loading: boolean
}
export type Uploader = {
  uploadFile: (file: File) => Promise<void>
  customRequest: DraggerProps['customRequest']
  reset: () => void
  state: UploaderState
}

export function useUploader({
  onChange,
  formatKey,
  value,
}: UseUploaderOptions): Uploader {
  const [state, setState] = useImmer<UploaderState>({
    file: null,
    fileInfo: null,
    loading: false,
  })

  const uploadFile = async (file: File) => {
    const fileInfo = await getFileInfo(file as File)
    setState((d) => {
      d.file = file as RcFile
      d.fileInfo = fileInfo
    })

    const key = formatKey
      ? formatKey(fileInfo)
      : `uploads/${fileInfo.md5}${fileInfo.ext}`
    try {
      setState((d) => {
        d.loading = true
      })
      await appStorage.uploadWithPresignedUrl(key, file as File)
      onChange?.(key, file as RcFile, fileInfo)
    } catch (error) {
      console.log('上传异常', error)
    } finally {
      setState((d) => {
        d.loading = false
      })
    }
  }
  const customRequest: DraggerProps['customRequest'] = async ({ file }) => {
    uploadFile(file as File)
  }
  const reset = () => {
    setState((d) => {
      d.file = null
      d.fileInfo = null
      d.loading = false
    })
  }

  return {
    uploadFile,
    customRequest,
    reset,
    state,
  }
}
