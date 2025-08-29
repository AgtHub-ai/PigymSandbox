import { Alert, Flex, Pagination, PaginationProps, Space, Table } from 'antd'

import { IconText } from '../icon-text'
import _ from 'lodash'
import { cn } from '@/lib/css'
import styles from './style.module.scss'
import { useDataTableStore } from './store'

export const MainTable = () => {
  const {
    selectedRowKeys,
    openView,
    handleChange,
    emptyAllSelect,
    mainTableProps,
    state,
    paginationProps,
    hasViewer,
  } = useDataTableStore()

  return (
    <Flex gap={10} vertical className="bg-white rounded-md shadow-sm">
      {!_.isEmpty(selectedRowKeys) && hasViewer && (
        <Alert
          message={<>已选{_.size(selectedRowKeys)}条数据</>}
          type="info"
          action={
            <Space>
              <IconText
                type="primary"
                onClick={() => openView()}
                iconType="eye-outlined"
              >
                查看已选
              </IconText>
              <IconText
                onClick={() => emptyAllSelect()}
                type="danger"
                iconType="delete-outlined"
              >
                清空数据
              </IconText>
            </Space>
          }
        />
      )}
      <Table
        className={cn(styles.table, mainTableProps.className)}
        onChange={handleChange}
        {..._.omit(mainTableProps, 'className')}
      />
      {paginationProps ? (
        <div className="flex text-default items-center justify-between p-4">
          <div className="text-sm text-light">
            {(paginationProps as PaginationProps).showTotal?.(
              state.total,
              [0, 0]
            )}
          </div>
          <Pagination
            className="!text-default"
            {..._.omit(paginationProps as PaginationProps, 'showTotal')}
          />
        </div>
      ) : null}
    </Flex>
  )
}
