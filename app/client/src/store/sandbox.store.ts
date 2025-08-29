import { ApiFun, PagerResponse } from '@/types/domains/base'
import {
  CharacterSpriteMaterialModel,
  GetSandboxDetailDto,
  PageQueryCharacterSpriteMaterialDto,
  PauseSandboxDto,
  SandboxModel,
  StartSandboxDto,
} from '@/types/domains/sandbox.domain'

import { SandboxRunStatus } from '@/dicts/sandbox-run-status.dict'
import _ from 'lodash'
import { create } from 'zustand'
import { immer } from 'zustand/middleware/immer'
import { serverApi } from '@/api'

export type SandboxStore = {
  loading: boolean
  sandbox: SandboxModel | null
  submitting: boolean
  characterSpriteMaterialsLoading: boolean
  characterSpriteMaterials: CharacterSpriteMaterialModel[] | null
  resetStore: () => void
  fetchData: (sandboxId: string) => Promise<void>
  getCharacterSpriteMaterialList: () => Promise<void>
  start: () => Promise<void>
  pause: () => Promise<void>
  reset: () => Promise<void>
  finish: () => Promise<void>
}

type WithOutFun<T> = {
  [K in keyof T as T[K] extends Function ? never : K]: T[K]
}

const initialState: WithOutFun<SandboxStore> = {
  loading: true,
  sandbox: null,
  characterSpriteMaterials: null,
  characterSpriteMaterialsLoading: false,
  submitting: false,
}
export const useSandboxStore = create<SandboxStore>()(
  immer((set, get) => {
    return {
      ...initialState,
      async finish() {
        set((d) => {
          d.sandbox.running_status = SandboxRunStatus.Paused
        })
      },
      async reset() {
        const state = get()
        if (state.submitting) return
        set((d) => {
          d.submitting = true
        })
        try {
          const fn = serverApi.resetSandbox as ApiFun<
            SandboxModel,
            StartSandboxDto
          >
          const res = await fn({
            sandbox_id: state.sandbox?.id,
          })
          set((d) => {
            d.sandbox = res.data.data
          })
        } catch (error) {
          console.log('sandbox reset run error: ', error)
          throw error
        } finally {
          set((d) => {
            d.submitting = false
          })
        }
      },
      resetStore() {
        set((d) => {
          Object.assign(d, initialState)
        })
      },

      async start() {
        const state = get()
        if (state.submitting) return
        set((d) => {
          d.submitting = true
        })
        try {
          const fn = serverApi.startSandbox as ApiFun<any, StartSandboxDto>
          const res = await fn({
            sandbox_id: state.sandbox?.id,
          })
          set((d) => {
            d.sandbox.running_status = SandboxRunStatus.Running
          })
        } catch (error) {
          console.log('sandbox store run error: ', error)
          throw error
        } finally {
          set((d) => {
            d.submitting = false
          })
        }
      },
      async pause() {
        const state = get()
        if (state.submitting) return
        set((d) => {
          d.submitting = true
        })
        try {
          const fn = serverApi.pauseSandbox as ApiFun<any, PauseSandboxDto>
          await fn({
            sandbox_id: state.sandbox?.id,
          })
          set((d) => {
            d.sandbox.running_status = SandboxRunStatus.Paused
          })
        } catch (error) {
          console.log('sandbox store pause error: ', error)
          throw error
        } finally {
          set((d) => {
            d.submitting = false
          })
        }
      },

      async fetchData(sandboxId: string) {
        set((d) => {
          d.loading = true
        })
        try {
          const fn = serverApi.getSandboxDetail as ApiFun<
            SandboxModel,
            GetSandboxDetailDto
          >
          const res = await fn({
            sandbox_id: sandboxId,
          })
          const data = res.data.data
          set((d) => {
            d.sandbox = data
          })
        } catch (error) {
          console.log('sandbox store fetchData error: ', error)
        } finally {
          set((d) => {
            d.loading = false
          })
        }
      },
      async getCharacterSpriteMaterialList() {
        const state = get()
        if (!_.isEmpty(state.characterSpriteMaterials)) return
        const fn = serverApi.getCharacterSpriteMaterialList as ApiFun<
          PagerResponse<CharacterSpriteMaterialModel>,
          PageQueryCharacterSpriteMaterialDto
        >
        set((d) => {
          d.characterSpriteMaterialsLoading = true
        })
        try {
          const res = await fn({
            page_num: 1,
            page_size: 999,
          })
          set((d) => {
            d.characterSpriteMaterials = res.data.data.data
          })
        } catch (error) {
        } finally {
          set((d) => {
            d.characterSpriteMaterialsLoading = false
          })
        }
      },
    }
  })
)

export const useSandboxUtils = () => {
  const { characterSpriteMaterials } = useSandboxStore()
  const getSpriteData = (spriteId: string) => {
    return characterSpriteMaterials.find((material) => material.id === spriteId)
  }
  const formatAgentAvatar = (spriteId: string) => {
    const spriteData = getSpriteData(spriteId)
    return spriteData?.base_url + spriteData?.portrait_key
  }
  return {
    getSpriteData,
    formatAgentAvatar,
  }
}
