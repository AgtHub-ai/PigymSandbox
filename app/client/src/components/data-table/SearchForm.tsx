import { FormRenderer, FormRendererApi } from '../form-render'

import { Button } from 'antd'
import { FFIcon } from '../icon'
import _ from 'lodash'
import { cn } from '@/lib/css'
import { cva } from 'class-variance-authority'
import { useDataTableStore } from './store'

const searchButtonVariant = cva('flex  gap-3 pl-5 border-l border-light', {
  variants: {
    mode: {
      inline: 'mb-6',
      vertical: 'flex-col justify-center mb-6',
    },
  },
})

export const SearchForm = () => {
  const {
    form,
    finallySearchItems,
    state,
    searchFormPosition,
    searchFormProps,
    showSearchButton,
    searchButtonLayout,
    reset,
    handleSearchChange,
    search,
    searchFormRef,
    handleReset,
  } = useDataTableStore()

  return (
    <div className="flex justify-between">
      <FormRenderer
        form={form}
        value={state.searchData}
        ref={searchFormRef}
        onChange={handleSearchChange}
        formProps={{
          layout: 'inline',
        }}
        items={finallySearchItems}
        formItemClassName={cn(
          searchFormPosition === 'default' ? '!mb-6' : '',
          'last:!me-0 ',
          searchFormProps?.formItemClassName
        )}
        {..._.omit(
          searchFormProps,
          'items',
          'formItemClassName',
          'value',
          'onChange'
        )}
      />
      {showSearchButton && (
        <div className={searchButtonVariant({ mode: searchButtonLayout })}>
          <Button
            icon={<FFIcon type="search-outlined" />}
            type="primary"
            onClick={() => search()}
          >
            搜索
          </Button>
          <Button icon={<FFIcon type="reload" />} onClick={() => handleReset()}>
            重置
          </Button>
        </div>
      )}
    </div>
  )
}
