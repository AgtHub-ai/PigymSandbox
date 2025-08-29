import {
  SandboxInfoPanelProvider,
  SandboxInfoPanelTabs,
  useSandboxInfoPanelStore,
} from './store'
import { memo, useMemo } from 'react'

import { AgentList } from './agent-list'
import { CustomTab } from '../custom-tab'
import { SandboxInfoPanelProps } from './types'
import _ from 'lodash'

const InternalSandboxInfoPanel = memo(() => {
  const { state, setState } = useSandboxInfoPanelStore()
  return (
    <CustomTab
      activeKey={state.activeKey}
      className="h-full overflow-hidden flex flex-col"
      headerClassName="bg-white h-8 shrink-0 items-center px-5"
      tabClassName="pb-0 text-sm"
      contentClassName="flex-1 y-scroll"
      items={SandboxInfoPanelTabs.options}
      onChange={(key) => {
        setState((d) => {
          d.activeKey = key
        })
      }}
    />
  )
})

export const SandboxInfoPanel = memo((props: SandboxInfoPanelProps) => {
  const actualProps = useMemo(() => {
    return _.assign(
      {
        addable: true,
        enablePolling: true,
        conversation: true,
        activityMap: {},
      },
      props
    )
  }, [props])
  return (
    <SandboxInfoPanelProvider {...actualProps}>
      <InternalSandboxInfoPanel />
    </SandboxInfoPanelProvider>
  )
})
