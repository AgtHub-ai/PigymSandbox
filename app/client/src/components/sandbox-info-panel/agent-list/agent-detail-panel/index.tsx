import {
  AgentDetailPanelProvider,
  TabItems,
  useAgentDetailPanelStore,
} from './store'

import { ActivityPanel } from './ActivityPanel'
import { AgentDetailPanelProps } from './types'
import { BaseInfoPanel } from './BaseInfoPanel'
import { CustomTab } from '@/components/custom-tab'
import { memo } from 'react'

const InternalAgentDetailPanel = memo(() => {
  const { activeKey, setActiveKey, conversation } = useAgentDetailPanelStore()
  return (
    <CustomTab
      activeKey={activeKey}
      onChange={setActiveKey}
      tabClassName="text-xs"
      className="h-full relative flex flex-col overflow-hidden w-full"
      headerClassName="bg-white h-8 shrink-0 items-center"
      contentClassName="flex-1 overflow-hidden w-full"
      items={TabItems.options.filter((item) => {
        if (item.value === TabItems.Conversation && !conversation) {
          return false
        }
        return true
      })}
      // render={(pane) => {
      //   switch (pane.value) {
      //     case 'base-info':
      //       return <BaseInfoPanel />
      //     case 'activity':
      //       return <ActivityPanel />
      //   }
      // }}
    />
  )
})

export const AgentDetailPanel = (props: AgentDetailPanelProps) => {
  return (
    <AgentDetailPanelProvider {...props}>
      <InternalAgentDetailPanel />
    </AgentDetailPanelProvider>
  )
}
