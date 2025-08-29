import { BaseFloat } from '../base-float'
import { Table } from 'antd'
import { useDataTableStore } from './store'

export const ViewTable = () => {
  const { viewTableProps, closeView, state } = useDataTableStore()

  return (
    <BaseFloat
      visible={state.viewVisible}
      hasFooter={false}
      title="查看已选数据"
      width={'80vw'}
      onClose={() => closeView()}
    >
      <Table {...viewTableProps} />
    </BaseFloat>
  )
}
