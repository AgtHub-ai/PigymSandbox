import { download, isImageUrl } from '@/utils'

import { ApiFun } from '@/types/domains/base'
import { EventEmitter } from './classes/event-emitter'
import axios from 'axios'
import { serverApi } from '@/api'
import { storageUrl } from './constants'

export type GetStorageUploadPresignedUrlDto = {
  path: string
  access?: string
}

export type GetStorageDownloadUrlDto = {
  key: string
}

export type StorageStsModel = {
  endpoint: string
  bucket: string
  region: string
  accessKeyId: string
  secretAccessKey: string
  sessionToken: string
  expiration: number
}

export type StoragePresignedUrlModel = {
  url: string
  method: string
  headers: Record<string, string>
}

class AppStorage extends EventEmitter<'uploaded'> {
  get appApi() {
    return serverApi
  }
  get previewHost() {
    return storageUrl
  }
  async getObjUrl(key: string) {
    const fn = this.appApi.getDownloadUrl as ApiFun<
      StoragePresignedUrlModel,
      GetStorageDownloadUrlDto
    >

    const res = await fn({
      key,
    })
    return res.data.data.url
  }

  async uploadWithPresignedUrl(key: string, file: File, access?: string) {
    const getUploadUrl = this.appApi.getUploadUrl as ApiFun<
      StoragePresignedUrlModel,
      GetStorageUploadPresignedUrlDto
    >
    const res = await getUploadUrl({
      path: key,
      access,
    })

    const data = res.data.data

    await axios.request({
      url: data.url,
      method: data.method,
      headers: data.headers,
      data: file,
    })
    // 后端会返回真实key

    return key
  }

  formatUrl(key: string = '') {
    if (isImageUrl(key)) {
      return key
    }
    key = key?.startsWith?.('/') ? key : `/${key}`
    return `${this.previewHost}${key}`
  }

  async download(key: string, filename: string) {
    const url = await this.getObjUrl(key)
    download(url, filename)
  }
}

export const appStorage = new AppStorage()
