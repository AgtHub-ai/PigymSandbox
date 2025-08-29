import { Language } from './dicts/language.dict'
import { LocaleLanguage } from './types/util-types'
import antdEn from 'antd/locale/en_US'
import antdZh from 'antd/locale/zh_CN'
import { createInstance } from 'i18next'
import dayjsEn from 'dayjs/locale/en'
import dayjsZh from 'dayjs/locale/zh-cn'
import enLocale from './locales/en-US.json'
import { getDefaultLanguage } from './lib/common'
import { initReactI18next } from 'react-i18next'
import zhLocale from './locales/zh-CN.json'

const i18n = createInstance()
export const loadDayjsLocale = (lang: LocaleLanguage) => {
  const dayjsLocaleMap = {
    [Language.ZhCn]: dayjsZh,
    [Language.EnUs]: dayjsEn,
  }
  return dayjsLocaleMap[lang]
}

export const loadAntdLocale = (lang: LocaleLanguage) => {
  const antdLocalMap = {
    [Language.ZhCn]: antdZh,
    [Language.EnUs]: antdEn,
  }
  return antdLocalMap[lang]
}

const resources = {
  [Language.ZhCn]: {
    translation: zhLocale,
  },
  [Language.EnUs]: {
    translation: enLocale,
  },
}
i18n.use(initReactI18next).init({
  resources,
  debug: true,
  lng: getDefaultLanguage(),
  fallbackLng: Language.ZhCn,
  interpolation: {
    escapeValue: false,
  },
})

export default i18n
