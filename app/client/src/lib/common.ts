import { Language } from '@/dicts/language.dict'
import { Timezones } from '@/dicts/timezones.dict'
import _ from 'lodash'

interface Module {
  [key: string]: any
}

export function loadFiles(
  globMatches: Record<string, Module> = {},
  makeKey = (url: string, module: Module) => {
    return url
  },
  makeValue = (module: Module) => {
    return module.default
  }
) {
  return Object.entries(globMatches).reduce((acc, [url, item]) => {
    item = item as Module
    const key = makeKey(url, item) || url
    const value = makeValue(item) || item.default

    return {
      ...acc,
      [key]: value,
    }
  }, {})
}

export function createImageResolver(globMatches: Record<string, Module> = {}) {
  const images = loadFiles(globMatches, getImageName)

  const resolve = (name: string) => {
    const src = images[name]
    const image2x = images[`${name}@2x`]
    return {
      src,
      src2x: image2x ?? src,
    }
  }
  return { resolve, images }
}

export function getUrlFilename(url: string, suffix: string) {
  const regexp = new RegExp(`\/([^\/]+)(?:\.${suffix})$`)
  const match = regexp.exec(url)
  return match?.[1]
}
export function getImageName(url: string) {
  return getUrlFilename(url, 'png|jpg|jpeg|gif')
}

export function getSvgName(url: string) {
  return getUrlFilename(url, 'svg')
}

export function getDefaultLanguage() {
  return localStorage.getItem('language') || Language.ZhCn
}

export function getDefaultTimezone() {
  return (
    localStorage.getItem('timezone') ||
    Intl.DateTimeFormat().resolvedOptions().timeZone ||
    Timezones.AsiaShanghai
  )
}

const cache = new Map<string, string>()
export function generateUserAvatar(name: string) {
  const letter = name?.slice(0, 1)?.toLocaleUpperCase() || 'U'
  if (cache.has(letter)) {
    return cache.get(letter)
  }

  const canvas = document.createElement('canvas')
  canvas.width = 100
  canvas.height = 100

  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#1677ff'

  ctx.fillRect(0, 0, 100, 100)
  ctx.fillStyle = '#fff'
  ctx.font = '60px sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(letter, 50, 50)

  const url = canvas.toDataURL('image/png')
  cache.set(letter, url)
  return url
}

export async function openLink(link: string) {
  window.open(link, '_blank')
}
