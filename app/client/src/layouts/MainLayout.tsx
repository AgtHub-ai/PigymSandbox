import { BaseLayout, IconText, Loading } from '@/components'

import { AuthGuard } from '@/guards/AuthGuard'
import { Outlet } from 'react-router'
import { useAuthStore } from '@/store/auth.store'
import { useMount } from 'ahooks'
import { useRoute } from '@/hooks'

export type MainLayoutProps = Partial<{}>

export const MainLayout = AuthGuard(({}: MainLayoutProps) => {
  const { userInfo, fetchData, loading, logout } = useAuthStore()
  const route = useRoute()
  useMount(() => {
    fetchData()
  })
  if (loading) {
    return <Loading className="w-full" />
  }
  return (
    <BaseLayout
      hasSider={false}
      menus={[
        { title: '项目主页', url: '/project' },
        { title: '小镇', url: '/game/town' },
        { title: '沙盒测试', url: '/test-sandbox' },
      ]}
      activeFn={(data) => {
        return data.url === route.pathname
      }}
      contentClass="h-full y-scroll"
      headerRight={
        <div className="flex gap-2">
          {/* <div>{userInfo?.realName || userInfo?.username}</div>
          <IconText type="danger" onClick={logout}>
            退出登录
          </IconText> */}
        </div>
      }
    >
      <Outlet />
    </BaseLayout>
  )
})
