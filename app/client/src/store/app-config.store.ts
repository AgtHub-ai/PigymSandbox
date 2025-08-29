import i18n, { loadDayjsLocale } from '@/i18n'

import { Language } from '@/dicts/language.dict'
import { LocaleLanguage } from '@/types/util-types'
import { create } from 'zustand'
import dayjs from 'dayjs'
import { immer } from 'zustand/middleware/immer'

export interface AppConfigStore {
  language: LocaleLanguage

  loading: boolean

  changeLanguage(lang: LocaleLanguage): void
}

export const useAppConfigStore = create<AppConfigStore>()(
  immer((set, get) => {
    return {
      language: localStorage.getItem('language') || Language.ZhCn,

      loading: true,

      changeLanguage(lang) {
        set((d) => {
          d.language = lang
        })
        i18n.changeLanguage(lang)

        dayjs.locale(loadDayjsLocale(lang))
        localStorage.setItem('language', lang)
        document.documentElement.lang = lang
      },
    }
  })
)
