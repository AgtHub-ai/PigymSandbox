import { useEffect, useState } from 'react'

import { ActivityPanel } from './ActivityPanel'
import { AgentDetailPanelProps } from './types'
import { BaseInfoPanel } from './BaseInfoPanel'
import { ConversationPanel } from './ConversationPanel'
import { createDict } from '@/utils'
import { createStore } from 'hox'
import { useImmer } from 'use-immer'
import { useSandboxInfoPanelStore } from '../../store'

export const AgentThinkType = createDict({
  Action: { label: '动作', value: 'action' },
  Thought: { label: '思考', value: 'thought' },
  Memory: { label: '记忆', value: 'memory' },
  Chang: { label: '变化', value: 'chang' },
  Feedback: { label: '反馈', value: 'feedback' },
  Observation: { label: '观察', value: 'observation' },
})
export const TabItems = createDict({
  BaseInfo: {
    label: '基础信息',
    value: 'base-info',
    component: BaseInfoPanel,
  },
  Activity: {
    label: '活动',
    value: 'activity',
    component: ActivityPanel,
  },
  Conversation: {
    label: '对话',
    value: 'conversation',
    component: ConversationPanel,
  },
})
export const [useAgentDetailPanelStore, AgentDetailPanelProvider] = createStore(
  (props: AgentDetailPanelProps) => {
    const { state, setState, ...infoProps } = useSandboxInfoPanelStore()
    const [activeKey, setActiveKey] = useImmer(TabItems.BaseInfo)
    useEffect(() => {
      setActiveKey(TabItems.BaseInfo)
    }, [props.agent.agent_id])
    return {
      activeKey,
      setActiveKey,
      ...infoProps,
      ...props,
    }
  }
)
