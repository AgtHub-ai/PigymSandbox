import _, { remove } from 'lodash'
import { createApi, isAvailableData } from '@/utils'

import { ApiMethod } from '@/dicts/api-method.dict'
import { AppResponse } from '@/types/domains/base'
import { getToken } from '@/lib/auth'
import { message } from 'antd'
import { router } from '@/router'
import { serverUrl } from '@/lib/constants'

export const createServerApi = createApi(() => {
  return {
    getUploadUrl: [ApiMethod.Post, '/admin/cos/upload'],
    getDownloadUrl: [ApiMethod.Post, '/storage/get-download-url'],

    login: [ApiMethod.Post, '/auth/login'],
    logout: [ApiMethod.Post, '/auth/logout'],
    register: [ApiMethod.Post, '/auth/register'],
    getUserInfo: [ApiMethod.Post, '/auth/info'],

    getProfileList: [ApiMethod.Post, '/profile/list'],
    getProfileDetail: [ApiMethod.Post, '/profile/get'],
    createProfile: [ApiMethod.Post, '/profile/create'],
    updateProfile: [ApiMethod.Post, '/profile/update'],
    removeProfile: [ApiMethod.Post, '/profile/delete'],

    getSandboxList: [ApiMethod.Post, '/sandbox/list'],
    getSandboxDetail: [ApiMethod.Post, '/sandbox/get'],

    createSandbox: [ApiMethod.Post, '/sandbox/create'],
    deleteSandbox: [ApiMethod.Post, '/sandbox/delete'],
    updateSandbox: [ApiMethod.Post, '/sandbox/update'],

    resetSandbox: [ApiMethod.Post, '/sandbox/reset'],
    startSandbox: [ApiMethod.Post, '/sandbox/start'],
    pauseSandbox: [ApiMethod.Post, '/sandbox/pause'],
    replaySandbox: [ApiMethod.Post, '/sandbox/replay'],

    getCharacterSpriteMaterialList: [ApiMethod.Post, '/material/sprite/list'],

    addSandboxAgent: [ApiMethod.Post, '/character/agent/create'],
    updateSandboxAgent: [ApiMethod.Post, '/character/agent/update'],
    removeSandboxAgent: [ApiMethod.Post, '/character/agent/delete'],
    pageQueryAgentList: [ApiMethod.Post, '/character/list'],
    getAgentDetail: [ApiMethod.Post, '/character/get'],

    getAgentFov: [ApiMethod.Post, '/character/agent/fov'],

    testLLM: [ApiMethod.Post, '/admin/llm/test'],

    pageQueryActItemList: [ApiMethod.Post, '/actitem/list'],
    getActItemDetail: [ApiMethod.Post, '/actitem/get'],
    updateActItem: [ApiMethod.Post, '/actitem/update'],
    removeActItem: [ApiMethod.Post, '/actitem/delete'],
    createActItem: [ApiMethod.Post, '/actitem/create'],

    getActItemSelectableAttrs: [ApiMethod.Post, '/actitem/optional/attrs'],

    getSandboxReportList: [ApiMethod.Post, '/report/list'],
    createSandboxReport: [ApiMethod.Post, '/report/create'],
    getSandboxReportDetail: [ApiMethod.Post, '/report/get'],
    removeSandboxReport: [ApiMethod.Post, '/report/delete'],

    getConversationList: [ApiMethod.Post, '/character/agent/conv/list'],
    createConversation: [ApiMethod.Post, '/character/agent/conv/create'],
    getConversionDetail: [ApiMethod.Post, '/character/agent/conv/get'],
    sendConversationMessage: [ApiMethod.Post, '/character/agent/conv/chat'],
    removeConversation: [ApiMethod.Post, '/character/agent/conv/delete'],
  }
})
export type ServerApi = ReturnType<typeof createServerApi>

export const serverApi: ServerApi = createServerApi({
  baseURL: serverUrl,
  beforeRequest(config) {
    const token = getToken()

    if (isAvailableData(token)) {
      config.headers['Authorization'] = `Bearer ${token}`
    }
    return config
  },
  onResponse(res) {
    const code = res.data.errcode
    if (code !== 0) {
      message.error(res.data.detail)
      return Promise.reject(new Error(res.data?.detail))
    }
    return res
  },
  onError(error) {
    const response = _.get(error, 'response')

    const data = response?.data as AppResponse
    let msg = data?.errmsg
    // message.error(msg)
    if (response?.status === 401) {
      router.navigate('/passport/login')
    } else {
    }
  },
})
