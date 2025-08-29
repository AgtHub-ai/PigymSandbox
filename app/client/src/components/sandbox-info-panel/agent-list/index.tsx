import { Button, Empty, Spin, Tooltip } from 'antd'
import { memo, useMemo } from 'react'
import { useSandboxStore, useSandboxUtils } from '@/store/sandbox.store'

import { AgentDetailPanel } from './agent-detail-panel'
import { FFIcon } from '@/components/icon'
import { cn } from '@/lib/css'
import styles from './style.module.scss'
import { useSandboxInfoPanelStore } from '../store'

export type AgentListProps = Partial<{}>

export const AgentList = memo(() => {
  const {
    loading,
    agents,

    addDisabled,
    activeAgentId,

    onAgentClick,

    onAddAgent,

    addable = true,
  } = useSandboxInfoPanelStore()
  const hasAgents = agents?.length > 0

  const addButton = useMemo(() => {
    if (!addable) {
      return null
    }
    return (
      <Button
        disabled={addDisabled}
        type="primary"
        ghost
        onClick={onAddAgent}
        icon={<FFIcon type="plus-outlined" />}
        shape="circle"
      ></Button>
    )
  }, [addDisabled, addable, onAddAgent])

  const activeAgent = useMemo(() => {
    return agents.find((agent) => agent.agent_id === activeAgentId)
  }, [agents, activeAgentId])

  const { formatAgentAvatar } = useSandboxUtils()

  return (
    <Spin spinning={loading} wrapperClassName={styles.wrap}>
      {!hasAgents ? (
        <Empty>{addButton}</Empty>
      ) : (
        <div className="flex   h-full items-stretch">
          <div className="w-[40px] shrink-0 y-scroll  flex justify-start items-center gap-2 flex-col border-r h0f border-light">
            <div className="w-full bg-white sticky top-0 flex justify-center">
              {addButton}
            </div>
            {agents.map((agent) => {
              return (
                <div
                  key={agent.agent_id}
                  className={cn(
                    'flex justify-center w-8 h-8 text-xs cursor-pointer gap-1 py-2 flex-col items-center rounded-full hover:bg-slate-200',
                    {
                      'bg-slate-200': activeAgentId === agent.agent_id,
                    }
                  )}
                  onClick={() => onAgentClick(agent)}
                >
                  <Tooltip title={agent.name} placement="left">
                    <img
                      src={formatAgentAvatar(agent.sprite_id)}
                      className="w-[20px] h-[20px] object-cover"
                    />
                  </Tooltip>
                </div>
              )
            })}
          </div>
          <div className="flex-1 overflow-hidden  pb-5 px-2">
            {activeAgent ? (
              <AgentDetailPanel agent={activeAgent} />
            ) : (
              <Empty
                description={
                  <div className="flex p-5 flex-col items-center gap-2">
                    <span className="text-xs">请选择一个智能体</span>
                  </div>
                }
              />
            )}
          </div>
        </div>
      )}
    </Spin>
  )
})
