import { BaseFloat, BaseFloatProps } from '../base-float'
import { FormItemSchema, FormRenderProps, FormRenderer } from '../form-render'
import { UseFlatFormOptions, useFloatForm } from '@/hooks'
import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react'

import { FloatWidgetApi } from '@/types/component-types'
import ReactDom from 'react-dom/client'
import { maybeFun } from '@/utils'
import { message } from 'antd'

type Items = (FormItemSchema | FormItemSchema[])[]
type FloatProps = Omit<BaseFloatProps, 'visible' | 'onClose' | 'onConfirm'>
export type FloatFormProps = Partial<{
  successTip?: string
  onSuccess: (res: any) => void
  onClose: () => void
  onOpen: (...args: any) => void
  floatProps: FloatProps | ((value: Record<string, any>) => FloatProps)
  items: Items | ((value: Record<string, any>) => Items)
}> &
  Omit<FormRenderProps, 'value' | 'onChange' | 'form' | 'items'> &
  Pick<UseFlatFormOptions, 'initialValue' | 'service'>

export type FloatFormApi = FloatWidgetApi & {
  getValue: () => Record<string, any>
  resetData: () => void
  setFormData: (
    data: Record<string, any> | ((data: Record<string, any>) => void)
  ) => void
}

const InternalFloatForm = forwardRef<FloatFormApi, FloatFormProps>(
  (
    {
      items,
      floatProps,
      service,
      initialValue,
      onClose,
      successTip = '操作成功',
      onSuccess,
      onOpen,
      ...props
    },
    ref
  ) => {
    const {
      form,
      formData,
      floatData,
      setFormData,
      openFloat,
      closeFloat,
      resetFormData,
      submit,
    } = useFloatForm({
      initialValue,
      service,
      onSubmit(res) {
        if (successTip) {
          message.success(successTip || '操作成功')
        }
        onSuccess?.(res)
      },
      onOpen(e) {
        form.resetFields()
        onOpen?.(e)
      },

      onClose: () => {
        form.resetFields()
        onClose?.()
      },
    })

    useImperativeHandle(
      ref,
      () => {
        return {
          open: openFloat,
          close: closeFloat,
          resetData: resetFormData,
          getValue: () => formData,
          setFormData,
        }
      },
      [openFloat, closeFloat, resetFormData, formData, setFormData]
    )

    return (
      <BaseFloat
        visible={floatData.visible}
        onClose={closeFloat}
        onConfirm={submit}
        {...maybeFun(floatProps, formData)}
      >
        <FormRenderer
          value={formData}
          onChange={(e) => setFormData(e)}
          form={form}
          items={typeof items === 'function' ? items(formData) : items}
          {...props}
        />
      </BaseFloat>
    )
  }
)

export const FloatForm = InternalFloatForm as typeof InternalFloatForm & {
  quickGetFormData: (
    title: string,
    items: Items,
    props?: Partial<FloatFormProps>
  ) => Promise<Record<string, any> | null>
}

FloatForm.quickGetFormData = (
  title: string,
  items: Items,
  props?: Partial<FloatFormProps>
) => {
  const el = document.createElement('div')
  document.body.appendChild(el)
  el.classList.add('base-float-form')
  const root = ReactDom.createRoot(el)

  const Comp = ({
    onConfirm,
    onClose,
  }: {
    onConfirm: (data: Record<string, any>) => void
    onClose: () => void
  }) => {
    const ref = useRef<FloatFormApi>(null)
    const onSuccess = async () => {
      const value = ref.current.getValue()
      onConfirm(value)
    }
    useEffect(() => {
      ref.current.open()
    }, [])
    return (
      <FloatForm
        floatProps={{ title }}
        ref={ref}
        onSuccess={onSuccess}
        onClose={onClose}
        service={async () => {}}
        items={items}
        initialValue={{}}
        {...props}
      ></FloatForm>
    )
  }

  return new Promise<Record<string, any> | null>((resolve, reject) => {
    root.render(
      <Comp
        onClose={() => {
          resolve(null)
        }}
        onConfirm={(data) => {
          resolve(data)
          setTimeout(() => {
            root.unmount()
            document.body.removeChild(el)
          }, 200)
        }}
      />
    )
  })
}
