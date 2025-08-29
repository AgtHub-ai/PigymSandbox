import { Button, Menu, MenuProps } from 'antd'
import { DetailPageWrap, Loading } from '@/components'
import {
  emitSandboxLayoutEvent,
  useSandboxLayoutBus,
} from './sandbox-layout-bus'
import { useEffect, useMemo } from 'react'
import { useRoute, useRouter } from '@/hooks'

import { EditableWrap } from '@/components/EditableWrap'
import { Outlet } from 'react-router'
import { SandboxHelper } from '@/lib/sandbox-helper'
import { SandboxRunStatus } from '@/dicts/sandbox-run-status.dict'
import { menusBuilder } from '@/utils'
import styles from './style.module.scss'
import { use } from 'matter'
import { useImmer } from 'use-immer'
import { useSandboxStore } from '@/store/sandbox.store'

export type SandboxLayoutProps = Partial<{}>

const buildMenu = menusBuilder([
  {
    url: '/profile/:profileId/sandbox/:sandboxId/live',
    title: '实况',
  },
  {
    url: '/profile/:profileId/sandbox/:sandboxId/replay',
    title: '回放',
  },
])
export const SandboxLayout = ({}: SandboxLayoutProps) => {
  const route = useRoute()
  const router = useRouter()
  const {
    loading,
    fetchData,
    sandbox,
    submitting,
    resetStore,
    characterSpriteMaterialsLoading,
    getCharacterSpriteMaterialList,
    start,
    reset,
    pause,
    finish,
  } = useSandboxStore()
  const pageKey = useMemo(() => {
    return route.pathname.replace(
      `/profile/${route.params.profileId}/sandbox/${sandbox?.id}/`,
      ''
    )
  }, [route])

  const menus = useMemo(() => {
    const res = buildMenu(route.params)
    return res.map((item) => {
      return {
        key: item.url,
        label: item.title,
      }
    })
  }, [route.params.sandboxId])
  useEffect(() => {
    fetchData(route.params.sandboxId as string)
    getCharacterSpriteMaterialList()
  }, [route.pathname])
  useEffect(() => {
    return () => {
      resetStore()
    }
  }, [])

  useSandboxLayoutBus('finish', () => {
    finish()
  })

  const handleStart = async () => {
    await start()
    emitSandboxLayoutEvent('start', sandbox?.id)
  }
  const handlePause = async () => {
    await pause()
    emitSandboxLayoutEvent('pause', sandbox?.id)
  }

  const handleReset = async () => {
    await reset()
    emitSandboxLayoutEvent('reset', sandbox?.id)
  }

  const handleMenuClick: MenuProps['onClick'] = ({ key }) => {
    resetStore()
    router.push(key)
  }

  return (
    <DetailPageWrap
      onBack={`/profile/${route.params.profileId}/sandbox`}
      title={
        <EditableWrap
          formItemProps={{
            className: '!mb-0',
          }}
          displayValue={sandbox?.sandbox_name}
        />
      }
      headerMiddle={
        <Menu
          items={menus}
          mode="horizontal"
          className={styles.menu}
          onClick={handleMenuClick}
          selectedKeys={[route.pathname]}
        />
      }
      headerExtra={
        <>
          {pageKey === 'live' && (
            <>
              {[SandboxRunStatus.Pending, SandboxRunStatus.Paused].includes(
                sandbox?.running_status
              ) && (
                <Button
                  type="primary"
                  loading={submitting}
                  onClick={handleStart}
                >
                  运行
                </Button>
              )}
              <Button
                type="primary"
                loading={submitting}
                disabled={SandboxRunStatus.isRunning(sandbox?.running_status)}
                danger
                onClick={handleReset}
              >
                重置
              </Button>
              {SandboxRunStatus.isRunning(sandbox?.running_status) && (
                <Button
                  type="primary"
                  loading={submitting}
                  danger
                  onClick={handlePause}
                >
                  暂停
                </Button>
              )}
            </>
          )}
        </>
      }
      headerClassName="border-b border-light"
      contentClassName="p-0  overflow-hidden"
      hasFooter={false}
    >
      {loading || characterSpriteMaterialsLoading ? (
        <div className="w-full flex justify-center">
          <Loading />
        </div>
      ) : (
        <Outlet />
      )}
    </DetailPageWrap>
  )
}
