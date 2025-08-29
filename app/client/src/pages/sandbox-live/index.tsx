import { SandboxLiveProvider, useSandboxLiveStore } from './store'
import { memo, useMemo, useRef } from 'react'

import { ActItemFloatForm } from './ActItemFloatForm'
import { AgentFloatForm } from './AgentFloatForm'
import SandboxConversationPanel from '@/components/sandbox-conversation-panel'
import { SandboxInfoPanel } from '@/components/sandbox-info-panel'
import { SandboxRunStatus } from '@/dicts/sandbox-run-status.dict'
import _ from 'lodash'

const InternalSandboxLive = memo(() => {
  const {
    agents,

    rootRef,
    addAgentFloatForm,
    handleAgentClick,
    handleDeleteAgent,

    handleDisableGameKeyboard,
    state,
    actItemFloatFormRef,
    activityMap,
    actItems,
    handleDeleteActItem,
    sandbox,
  } = useSandboxLiveStore()

  const handleOpenAddAgent = () => {
    handleDisableGameKeyboard(true)
    addAgentFloatForm.current?.open()
  }
  const size = 400
  return (
    <div className="flex h-full">
      <AgentFloatForm />
      <ActItemFloatForm />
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
      <div
        className=" h-full"
        style={{ width: `calc(100% - ${size}px)` }}
        ref={rootRef}
      ></div>
      <div
        style={{
          width: size,
        }}
        className=" shrink-0 border-l  border-light h-full"
      >
        <SandboxInfoPanel
          loading={state.isInitialized === false}
          actItemColorMap={state.actItemColorMap}
          onAddAgent={handleOpenAddAgent}
          agents={agents}
          sandbox={sandbox}
          canDelete={!state.whetherRun}
          activityMap={activityMap}
          canEdit={!state.whetherRun}
          enablePolling={SandboxRunStatus.isRunning(state.sandboxStatus)}
          isRunning={SandboxRunStatus.isRunning(state.sandboxStatus)}
          fov={state.whetherRun}
          onAgentDelete={handleDeleteAgent}
          addDisabled={state.whetherRun}
          activeAgentId={state.selectedAgentId}
          onActItemDelete={handleDeleteActItem}
          onActItemEdit={(data) => {
            actItemFloatFormRef.current?.open({
              ...data,
              region: _.head(data.region),
            })
          }}
          onAgentClick={(a) => handleAgentClick(a.agent_id)}
          actItems={actItems}
        />
      </div>
    </div>
  )
})

const SandboxLive = () => {
  return (
    <SandboxLiveProvider>
      <InternalSandboxLive />
    </SandboxLiveProvider>
  )
}
export default SandboxLive
