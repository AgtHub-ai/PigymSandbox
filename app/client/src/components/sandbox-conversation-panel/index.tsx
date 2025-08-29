import { Empty, Tabs } from 'antd'
import {
  SandboxConversationPanelProvider,
  useSandboxConversationPanelStore,
} from './store'

import { MessageItem } from './MessageItem'
import { SandboxConversationPanelProps } from './type'
import _ from 'lodash'

const InternalSandboxConversationPanel = () => {
  const { conversations, tabs, activeConversation, state, setState } =
    useSandboxConversationPanelStore()
  return (
    <div className="h-full  w-full overflow-hidden">
      {_.isEmpty(conversations) ? (
        <Empty description="暂无会话" className="py-4" />
      ) : (
        <div className="w-full h-full y-scroll relative flex flex-col">
          <div className="w-full bg-white sticky px-4 top-0 z-10">
            <Tabs
              items={tabs}
              onChange={(e) => {
                setState((d) => {
                  d.activeConversationId = e
                })
              }}
              activeKey={state?.activeConversationId}
            />
          </div>
          <div className="w-full px-4 flex flex-col gap-4">
            {activeConversation?.messages?.map((item) => {
              return <MessageItem message={item} key={item.id} />
            })}
          </div>
        </div>
      )}
    </div>
  )
}

const SandboxConversationPanel = (props: SandboxConversationPanelProps) => {
  return (
    <SandboxConversationPanelProvider {...props}>
      <InternalSandboxConversationPanel />
    </SandboxConversationPanelProvider>
  )
}
export default SandboxConversationPanel
