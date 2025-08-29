import { SandboxReplayProvider, useSandboxReplayStore } from './store'

import { PlayControl } from './PlayControl'
import SandboxConversationPanel from '@/components/sandbox-conversation-panel'
import { SandboxInfoPanel } from '@/components/sandbox-info-panel'
import { memo } from 'react'

const InternalSandboxReplay = memo(() => {
  const {
    mainRef,
    agents,
    sandbox,
    handleAgentClick,
    handleTimeClick,
    state,
    activityMap,
    actItems,
  } = useSandboxReplayStore()
  const size = 400
  return (
    <div className="flex w-full h-full overflow-hidden">
      <div
        style={{
          width: size,
        }}
        className="shrink-0 border-r border-light h-full"
      >
        <SandboxConversationPanel
          sandbox={sandbox}
          conversations={state.conversations}
        />
      </div>
      <div className="flex-1 flex flex-col overflow-hidden">
        <div
          className=""
          style={{ width: 'calc(100% - 400px)' }}
          ref={mainRef}
        ></div>
        <div className="h-[100px] border-t shrink-0 border-light">
          <PlayControl />
        </div>
      </div>
      <div className="w-[400px] h-full">
        <SandboxInfoPanel
          agents={agents}
          fov={false}
          conversation={false}
          canDelete={false}
          canEdit={false}
          sandbox={sandbox}
          activityMap={activityMap}
          addable={false}
          onReportTimeClick={handleTimeClick}
          actItems={actItems}
          activeAgentId={state.selectedAgentId}
          actItemColorMap={state.actItemColorMap}
          loading={state.isInitialized === false}
          onAgentClick={(a) => handleAgentClick(a.agent_id)}
        />
      </div>
    </div>
  )
})

const SandboxReplay = () => {
  return (
    <SandboxReplayProvider>
      <InternalSandboxReplay />
    </SandboxReplayProvider>
  )
}
export default SandboxReplay
