import { ActItemList } from './act-item-list'
import { AgentList } from './agent-list'
import { SandboxInfoPanelProps } from './types'
import SandboxReportList from './report-list'
import { createDict } from '@/utils'
import { createStore } from 'hox'
import { useResettable } from '@/hooks'

export const SandboxInfoPanelTabs = createDict({
  AgentList: { value: 'agent-list', label: '智能体', component: AgentList },
  ActItem: { value: 'act-item', label: '交互物品', component: ActItemList },
  ReportList: {
    value: 'report-list',
    label: '报告列表',
    component: SandboxReportList,
  },
})

export const [useSandboxInfoPanelStore, SandboxInfoPanelProvider] = createStore(
  (props: SandboxInfoPanelProps) => {
    const {
      data: state,
      setData: setState,
      reset: resetState,
    } = useResettable({
      activeKey: SandboxInfoPanelTabs.AgentList,
    })
    return {
      state,
      setState,
      ...props,
    }
  }
)
