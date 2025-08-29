import { AgentActivityRecord } from '@/lib/sandbox-render-engine/types'
import { useResettable } from './use-resettable'

export const useSandboxStream = () => {
  const { data, setData, reset } = useResettable<
    Record<string, AgentActivityRecord[]>
  >({})
  const addActivity = (record: AgentActivityRecord) => {
    setData((d) => {
      if (!d[record.agentId]) {
        d[record.agentId] = []
      }
      d[record.agentId].push(record)
    })
  }
  const resetActivity = () => {
    reset()
  }
  const getAgentActivity = (agentId: string) => {
    return data[agentId]
  }
  return {
    data,
    addActivity,
    resetActivity,
    getAgentActivity,
  }
}
