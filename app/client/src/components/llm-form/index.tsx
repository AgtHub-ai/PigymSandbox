import { FormRenderProps, FormRenderer } from '../form-render'
import { memo, useEffect } from 'react'

import { CheckLLMButton } from '@/pages/sandbox-live/CheckLLMButton'
import { Form } from 'antd'
import { Group } from '../group'
import { IconText } from '../icon-text'
import { JsonEditor } from '../JsonEditor'
import { LLMConfig } from '@/types/domains/sandbox.domain'
import _ from 'lodash'
import { cn } from '@/lib/css'
import { useResettable } from '@/hooks'

export type LLMFormProps = Partial<{
  data: LLMConfig
  canEdit: boolean
  onSave: (data: LLMConfig) => Promise<void>
}>

export const LLMForm = memo(
  ({ canEdit = true, data, onSave, ...props }: LLMFormProps) => {
    const {
      data: state,
      setData: setState,
      reset: resetState,
    } = useResettable({
      visible: true,
      editable: false,
      loading: false,
      value: null,
    })
    const [form] = Form.useForm()
    const handleCancel = () => {
      resetState()
      // onCancel?.()
    }
    const handleEdit = () => {
      setState((d) => {
        d.editable = true
        d.visible = true
        d.value = _.cloneDeep(data)
      })
      // onEdit?.()
    }

    const handleSave = async () => {
      await onSave?.(state.value)
      handleCancel()
    }
    useEffect(() => {
      setState((d) => {
        d.value = _.cloneDeep(data)
      })
    }, [data])
    return (
      <Group
        title="LLM 配置"
        className="border border-light rounded-md p-2"
        contentClassName="!p-0"
        headerExtra={
          <div className="flex gap-2 text-xs">
            {canEdit ? (
              state.editable ? (
                <>
                  <IconText
                    type="primary"
                    iconType="save-outlined"
                    onClick={handleSave}
                  ></IconText>
                  <IconText
                    type="danger"
                    iconType="close-outlined"
                    onClick={handleCancel}
                  ></IconText>
                </>
              ) : (
                <IconText
                  onClick={handleEdit}
                  type="primary"
                  iconType="edit-outlined"
                ></IconText>
              )
            ) : null}
            {state.visible ? (
              <IconText
                onClick={() => {
                  setState((d) => {
                    d.visible = false
                  })
                }}
                type="primary"
              >
                收起
              </IconText>
            ) : (
              <IconText
                type="primary"
                onClick={() => {
                  setState((d) => {
                    d.visible = true
                  })
                }}
              >
                展开
              </IconText>
            )}
          </div>
        }
      >
        <div
          style={{
            display: state.visible ? 'block' : 'none',
          }}
          className="mt-4"
        >
          <CheckLLMButton
            buttonProps={{
              size: 'small',
            }}
            data={() => {
              return state.value || data
            }}
          />
          <FormRenderer
            {...props}
            form={form}
            value={state.value}
            onChange={(value) => {
              setState((d) => {
                d.value = value
              })
            }}
            formProps={{
              layout: 'vertical',
            }}
            items={[
              {
                label: 'ApiKey',
                name: 'api_key',
                comp: 'input',
                disabled: !state.editable,
                rules: [{ required: true }],
              },
              {
                label: 'BaseUrl',
                name: 'base_url',
                comp: 'input',
                disabled: !state.editable,
                rules: [{ required: true }],
              },
              {
                label: '模型名称',
                name: 'model_name',
                comp: 'input',
                disabled: !state.editable,
                rules: [{ required: true }],
              },

              {
                label: '模型参数',
                name: 'model_kwargs',
                disabled: !state.editable,
                // comp: 'textarea',
                rules: [{ required: true }],
                comp: JsonEditor,
                props: {
                  options: {
                    readOnly: !state.editable,
                  },
                  height: 200,
                },
              },
            ]}
          />
        </div>
      </Group>
    )
  }
)
