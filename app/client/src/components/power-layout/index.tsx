import {
  CurrentMenu,
  LayoutContext,
  LoaderData,
  MenuItem,
  PowerLayoutState,
  SubmenuDisplayMode,
} from './interface'
import { MenuTree, filterAuthMenus, getCurrentMenu, getTitle } from './utils'
import { ReactNode, memo, useEffect, useMemo } from 'react'
import { genActualUrl, maybeFun, resolveMenus } from '@/utils'
import { useRoute, useRouter } from '../../hooks'

import { LayoutHeader } from './LayoutHeader'
import { Loading } from '../loading'
import { PowerLayoutContext } from './context'
import { Sider } from './Sider'
import _ from 'lodash'
import { cn } from '@/lib/css'
import { useImmer } from 'use-immer'

export type PowerLayoutProps = Partial<{
  mainMenus: MenuItem[]
  bottomMenus: MenuItem[]
  children: ReactNode

  submenuDisplayMode?: SubmenuDisplayMode
  onCollapseChange: (collapsed: boolean) => void
  loaderData: LoaderData
  onLoaderDataChange: (loaderData: LoaderData) => LoaderData
  // 渲染顶部
  siderTop: ReactNode | ((data: PowerLayoutState) => ReactNode)
  headerExtra: ReactNode
  language: string
  noAuth?: ReactNode
  className?: string
  siderClassName?: string
  showBackDepth: number
  contentClassName?: string
  authCodes?: string[] // 已有权限码
}>

export * from './interface'

export const PowerLayout = memo<PowerLayoutProps>(
  ({
    onCollapseChange,
    onLoaderDataChange,
    loaderData = {},
    siderTop,
    headerExtra,
    noAuth,
    children,
    language,

    className,
    siderClassName,
    submenuDisplayMode = 'tab',
    contentClassName,
    showBackDepth = 3,
    ...props
  }) => {
    const rawMenus = [...(props.mainMenus || []), ...(props.bottomMenus || [])]

    const mainMenus = useMemo(() => {
      return filterAuthMenus(
        _.cloneDeep(props.mainMenus || []),
        props.authCodes
      )
    }, [props.mainMenus, props.authCodes])

    const bottomMenus = useMemo(() => {
      return filterAuthMenus(
        _.cloneDeep(props.bottomMenus || []),
        props.authCodes
      )
    }, [props.bottomMenus, props.authCodes])

    const menus = useMemo(() => {
      const mergedMenus = [...mainMenus, ...bottomMenus].filter(
        (item) => !item.divider
      )
      return mergedMenus
    }, [mainMenus, bottomMenus])

    const menuTree = useMemo(() => {
      return new MenuTree(menus)
    }, [menus])

    const router = useRouter()
    const route = useRoute()
    const [{ collapsed, loading, ...state }, setState] =
      useImmer<PowerLayoutState>({
        collapsed: false,
        loading: true,

        currentMenu: null,
        title: null,
        submenus: [],
      })

    const toggleSiderMenu = () => {
      setState((d) => {
        d.collapsed = !d.collapsed
        onCollapseChange?.(d.collapsed)
      })
    }

    const handleBackClick = () => {
      const currentMenu = state.currentMenu
      router.push(genActualUrl(currentMenu?.parent?.url, route.params))
    }

    const getNewMenus = (list: MenuItem[]) => {
      return list.filter((item) => {
        if (item.visible) {
          return maybeFun(item.visible, { route, ...item })
        }
        return true
      })
    }

    const handleMenuItemClick = (item: MenuItem) => {
      const path = genActualUrl(item.url || item.redirect, route.params)
      if (path && path !== route.pathname) {
        setState((d) => {
          d.loading = true
        })
        router.push(path)
      } else if (item.link) {
        window.open(item.link, '_blank')
      }
    }

    const getSubmenus = (currentMenu: CurrentMenu) => {
      if (!currentMenu) {
        return []
      }

      const useParentSubmenu = currentMenu?.menu?.useParentSubmenu
      let menus: MenuItem[] = []

      if (useParentSubmenu) {
        const node = menuTree.findNode(currentMenu?.menu?.key)
        const parent = node.parent?.parent

        const rawData = menuTree.findRawData(parent?.key)
        menus = rawData?.children || []
      } else {
        menus = currentMenu?.parent?.children || []
      }

      const submenus = resolveMenus(menus, route.params)

      if (submenus.length === 1 && submenuDisplayMode === 'tab') {
        return []
      }
      return submenus as MenuItem[]
    }

    const refresh = async (currentMenu: CurrentMenu, submenus: MenuItem[]) => {
      let title = getTitle(currentMenu?.menu, language)
      try {
        const context: LayoutContext = {
          route,
          data: loaderData,
        }

        const tasks =
          currentMenu?.path
            ?.filter((item) => item.loader)
            .map((item) => {
              return {
                dataKey: item.dataKey || item.key,
                loader: item.loader,
              }
            }) || []
        const res = (
          await Promise.allSettled(tasks?.map((item) => item.loader(context)))
        ).map((item) => {
          return item.status === 'fulfilled' ? item.value : null
        })

        const updateData = tasks.reduce((acc, item, index) => {
          return {
            ...acc,
            [item.dataKey]: res[index],
          }
        }, {})

        const newLoaderData = onLoaderDataChange?.(updateData)

        if (_.isFunction(currentMenu?.menu?.displayTitle)) {
          const displayTitle = currentMenu.menu?.displayTitle?.({
            ...context,
            data: newLoaderData,
          })

          title = displayTitle
        }

        const newSubMenus = submenus.filter((item) => {
          if (_.isFunction(item.visible)) {
            return item.visible?.({
              ...context,
              data: newLoaderData,
            })
          }
          return true
        })

        setState((d) => {
          d.title = title
          d.currentMenu = currentMenu
          d.submenus = newSubMenus
          d.loading = false
        })
      } catch (error) {
        console.log(error)
        setState((d) => {
          d.loading == false
        })
      } finally {
        setState((d) => {
          d.loading == false
        })
      }
    }

    useEffect(() => {
      const currentMenu = menuTree.getCurrentMenu(route.pathname, route.params)
      const submenus = getSubmenus(currentMenu)

      refresh(currentMenu, submenus)
    }, [route.pathname, route.params])

    const hasAuth = useMemo(() => {
      const hasAuthDom = !!noAuth

      const rawCurrentMenu = getCurrentMenu(
        rawMenus,
        route.pathname,
        route.params
      )
      const currentAuthCode = rawCurrentMenu?.menu?.authCode
      if (!hasAuthDom || !currentAuthCode) return true
      return props.authCodes.includes(currentAuthCode)
    }, [
      noAuth,
      state.currentMenu,
      props.authCodes,
      rawMenus,
      route.pathname,
      route.params,
    ])

    return (
      <PowerLayoutContext.Provider
        value={{ language, submenuDisplayMode, menuTree }}
      >
        <div
          className={cn(
            'flex w-screen h-screen overflow-hidden relative bg-[#F7F8FA]',
            className
          )}
        >
          <Sider
            className={siderClassName}
            top={
              siderTop
                ? typeof siderTop === 'function'
                  ? maybeFun(siderTop, {
                      collapsed,
                      loading,
                      ...state,
                    })
                  : siderTop
                : undefined
            }
            submenus={state.submenus}
            mainMenus={getNewMenus(mainMenus)}
            bottomMenus={getNewMenus(bottomMenus)}
            collapsed={collapsed}
            activeMenuKey={state.currentMenu?.menu?.key}
            onCollapse={toggleSiderMenu}
            onMenuClick={handleMenuItemClick}
            checkIsActive={(item) => {
              return item.key === state.currentMenu?.top?.key
            }}
          />
          <div className="relative flex flex-col flex-1 h-full overflow-x-hidden overflow-y-auto">
            {hasAuth ? (
              <>
                <LayoutHeader
                  extra={headerExtra}
                  activeMenuKey={state.currentMenu?.menu?.key}
                  title={state.title}
                  menus={state.submenus}
                  onMenuClick={handleMenuItemClick}
                  showBack={state.currentMenu?.depth >= showBackDepth}
                  onBackClick={handleBackClick}
                />
                <div
                  className={cn(
                    'flex-1 p-4 m-4  bg-white rounded-md shadow-sm shrink-0 y-scroll',
                    contentClassName
                  )}
                >
                  {loading ? <Loading /> : children}
                </div>
              </>
            ) : (
              <div
                className={cn(
                  'flex items-center justify-center h-full m-4 bg-white rounded-md shadow-md'
                )}
              >
                {noAuth}
              </div>
            )}
          </div>
        </div>
      </PowerLayoutContext.Provider>
    )
  }
)
