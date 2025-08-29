import { Button } from 'antd'
import { FFIcon } from '../icon'
import { FormRenderer } from '../form-render'
import { useDataListStore } from './store'

export type DataListSearchAreaProps = Partial<{}>

export const DataListSearchArea = ({}: DataListSearchAreaProps) => {
  const {
    searchFormRef,
    props,
    state,
    handleSearchFormChange,
    searchForm,
    handleReset,
    handleSearch,
  } = useDataListStore()
  const { hasSearch, searchItems, searchFormProps } = props

  if (!hasSearch) {
    return null
  }
  return (
    <div className="flex z-10 justify-between sticky bg-white top-0 ">
      <FormRenderer
        ref={searchFormRef}
        onChange={handleSearchFormChange}
        form={searchForm}
        value={state.searchData}
        items={searchItems}
        {...searchFormProps}
      />

      <div className="flex gap-2">
        <Button
          type="primary"
          onClick={handleSearch}
          loading={state.loading}
          icon={<FFIcon type="search-outlined" />}
        >
          搜索
        </Button>
        <Button onClick={handleReset} icon={<FFIcon type="reload-outlined" />}>
          重置
        </Button>
      </div>
    </div>
  )
}
