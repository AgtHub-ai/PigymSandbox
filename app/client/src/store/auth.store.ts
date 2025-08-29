import { create } from 'zustand'
import { getToken } from '@/lib/auth'
import { immer } from 'zustand/middleware/immer'
import { message } from 'antd'
import { router } from '@/router'
import { serverApi } from '@/api'

export type UserInfo = {
  id: string
  username: string
  realName: string
  phone?: string
  email?: string
}

export type AuthStore = {
  token: string | null
  userInfo: UserInfo | null
  loading: boolean
  fetchData(): Promise<void>
  logout: () => Promise<void>
}

export const useAuthStore = create<AuthStore>()(
  immer((set, get) => {
    return {
      loading: true,
      token: getToken(),
      userInfo: null,
      fetchData: async () => {
        try {
          set((d) => {
            d.loading = true
          })
          const res = await serverApi.getUserInfo()
          const data = res.data.data as UserInfo
          set((d) => {
            d.userInfo = data
          })
        } catch (error) {
          console.log(error)
        } finally {
          set((d) => {
            d.loading = false
          })
        }
      },
      logout: async () => {
        set((d) => {
          d.token = ''
          d.userInfo = null
        })
        await serverApi.logout()
        message.success('退出成功')
        router.navigate('/passport/login')
      },
    }
  })
)
