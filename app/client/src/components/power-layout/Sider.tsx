import { CSSProperties, MouseEvent, ReactNode, memo, useContext } from 'react'

import { MenuItem } from './interface'
import { PowerLayoutContext } from './context'
import { SiderMenu } from './SiderMenu'
import { SiderMenuCollapsed } from './SiderMenuCollapsed'
import { cn } from '@/lib/css'
import { genActualUrl } from '@/utils'
import { useRoute } from '../../hooks'

export type SiderProps = Partial<{
  collapsed: boolean
  onCollapse: () => void
  onMenuClick: (menu: MenuItem, event: MouseEvent) => void
  checkIsActive: (menu: MenuItem, idx: number) => boolean
  submenus: MenuItem[]
  mainMenus: MenuItem[]
  bottomMenus: MenuItem[]
  top: ReactNode
  activeMenuKey?: string
  className?: string
}>

export const Sider = memo<SiderProps>(
  ({
    collapsed,
    onCollapse,
    onMenuClick,
    checkIsActive,
    mainMenus = [],
    submenus = [],
    bottomMenus = [],
    top,
    activeMenuKey,
    className,
  }) => {
    const { submenuDisplayMode, menuTree } = useContext(PowerLayoutContext)
    const isSiderMode = submenuDisplayMode === 'sider'
    const coll = collapsed || isSiderMode
    const style: CSSProperties = {
      width: coll ? 72 : 200,
    }

    const route = useRoute()
    const checkSubmenuActive = (menu: MenuItem, idx: number) => {
      const pathname = route.pathname

      const itemUrl = genActualUrl(menu.url || '', route.params)
      return pathname.startsWith(itemUrl)
    }
    return (
      <div
        className={cn(
          'relative z-20 h-full flex flex-col  bg-white shadow-sm shrink-0 shadow-base',
          className
        )}
      >
        {top && (
          <div className="px-4 py-4 h-[56px] border-b border-r shrink-0">
            {top}
          </div>
        )}
        {!isSiderMode && (
          <SiderMenuCollapsed collapsed={collapsed} onCollapse={onCollapse} />
        )}
        {/* 主菜单 */}
        <div className="flex flex-1">
          <div className="relative h-full pt-2" style={style}>
            <SiderMenu
              menus={mainMenus}
              onClick={onMenuClick}
              checkIsActive={checkIsActive}
              collapsed={coll}
              itemTextStyle={{
                fontSize: coll ? 10 : 14,
              }}
            />
            <SiderMenu
              menus={bottomMenus}
              onClick={onMenuClick}
              className="absolute w-full bottom-4"
              checkIsActive={checkIsActive}
              collapsed={coll}
              itemTextStyle={{
                fontSize: coll ? 10 : 14,
              }}
            />
          </div>
          {isSiderMode && (
            <SiderMenu
              menus={submenus}
              onClick={onMenuClick}
              className="h-full border-l pt-2 text-xs  min-w-[120px]"
              checkIsActive={checkSubmenuActive}
              itemTextStyle={{
                fontSize: 12,
              }}
              collapsed={collapsed}
            />
          )}
        </div>
      </div>
    )
  }
)
