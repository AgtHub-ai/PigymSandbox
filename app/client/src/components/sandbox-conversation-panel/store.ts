import { useEffect, useMemo } from 'react'

import { SandboxConversationPanelProps } from './type'
import _ from 'lodash'
import { createStore } from 'hox'
import { useResettable } from '@/hooks'

export const [
  useSandboxConversationPanelStore,
  SandboxConversationPanelProvider,
] = createStore(({ sandbox, conversations }: SandboxConversationPanelProps) => {
  const agents = useMemo(() => {
    return sandbox?.state?.state?.characters?.agents
  }, [sandbox])
  const findAgent = (agentId: string) => {
    return _.find(agents, { agent_id: agentId })
  }
  const { data: state, setData: setState } = useResettable({
    activeConversationId: '',
  })
  useEffect(() => {
    const hasConversation = !!conversations?.length
    setState((d) => {
      if (!d.activeConversationId) {
        if (hasConversation) {
          d.activeConversationId = conversations[0].sessionId
        }
      } else {
        const match = _.find(conversations, {
          sessionId: d.activeConversationId,
        })
        if (!match) {
          d.activeConversationId = ''
        }
      }
    })
  }, [state.activeConversationId, conversations])
  const tabs = useMemo(() => {
    return _.map(conversations, (item) => {
      return {
        label: item.name,
        key: item.sessionId,
      }
    })
  }, [conversations])

  const activeConversation = useMemo(() => {
    return _.find(conversations, { sessionId: state.activeConversationId })
  }, [conversations, state.activeConversationId])

  return {
    setState,
    activeConversation,
    tabs,
    conversations,
    sandbox,
    findAgent,
    state,
  }
})
