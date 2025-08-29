import { ComponentType, ReactNode, useEffect, useMemo, useRef } from 'react'
import { Form, FormItemProps } from 'antd'

import { IconText } from './icon-text'

export type EditableWrapProps = Partial<{
  control: ComponentType
  controlProps: any
  formItemProps: FormItemProps
  value: any
  displayValue: ReactNode
  editable: boolean
  oldValue: any
  isInput: boolean
  dbClickEdit: boolean
  onEdit: () => void
  onChange: (value: any) => void
  onCancel: () => Promise<void> | void
  onConfirm: (value: any) => Promise<void> | void
}>

export const EditableWrap = ({
  control,
  controlProps,
  formItemProps,
  onEdit,
  dbClickEdit = false,
  value,
  editable = false,
  displayValue,
  isInput = true,
  onChange,
  onCancel,
  oldValue,
  onConfirm,
}: EditableWrapProps) => {
  const [form] = Form.useForm()
  const controlRef = useRef<any>(null)
  const Control = control
  const handleChange = (e: any) => {
    const val = isInput ? e.target.value : e
    form.setFieldValue('value', val)
    onChange?.(val)
  }

  const handleCancel = async () => {
    await onCancel?.()
    form.resetFields()
  }
  const confirming = useRef(false)
  const handleConfirm = async () => {
    if (confirming.current) {
      return
    }
    confirming.current = true
    try {
      await form.validateFields()
      if (oldValue !== value) {
        await onConfirm?.(value)
      }
      form.resetFields()
      await handleCancel()
    } catch (error) {
      throw error
    } finally {
      confirming.current = false
    }
  }
  const handleEdit = () => {
    onEdit?.()
    form.setFieldValue('value', value)
  }
  const actualControlProps = useMemo(() => {
    const res = {
      ...controlProps,
      value,
      onChange: handleChange,
    }
    if (isInput) {
      res.onBlur = async () => {
        console.log('失焦')
        await handleConfirm()
      }
      res.onKeyDown = async (e) => {
        if (e.key === 'Enter') {
          await handleConfirm()
        }
      }
    }
    return res
  }, [controlProps, isInput, value, handleChange, handleConfirm])
  useEffect(() => {
    if (editable) {
      if (isInput) {
        controlRef.current.focus()
      }
    }
  }, [editable, isInput])

  return (
    <Form form={form}>
      <Form.Item name="value" {...formItemProps}>
        <div className="flex gap-3 items-center">
          {editable ? (
            <Control ref={controlRef} {...actualControlProps}></Control>
          ) : (
            <div onDoubleClick={dbClickEdit ? handleEdit : undefined}>
              {displayValue || value}
            </div>
          )}
          <div className="flex gap-2">
            {!editable ? (
              <IconText
                type="primary"
                onClick={handleEdit}
                iconType="edit-outlined"
              ></IconText>
            ) : (
              <>
                <IconText
                  type="primary"
                  onClick={handleCancel}
                  iconType="close-outlined"
                ></IconText>
                <IconText
                  type="primary"
                  onClick={handleConfirm}
                  iconType="save-outlined"
                ></IconText>
              </>
            )}
          </div>
        </div>
      </Form.Item>
    </Form>
  )
}
