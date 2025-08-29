import { JsonEditor, JsonEditorProps } from '@/components/JsonEditor'
import { MonacoEditor, MonacoEditorProps } from '@/components/MonacoEditor'
import { ReactNode, useMemo } from 'react'

import { IconText } from '@/components/icon-text'
import _ from 'lodash'
import { useResettable } from '@/hooks'

export type EditableEditorProps = Partial<{
  title: ReactNode
  canEdit: boolean
  rawValue: any
  onEdit: () => void
  onCancel: () => void
  onSave: (data: any) => void | Promise<void>
  editorProps: MonacoEditorProps
  isJson: boolean
}>

export const EditableEditor = ({
  title,
  rawValue,
  onSave,
  canEdit,
  editorProps,
  isJson,
  onCancel,
  onEdit,
}: EditableEditorProps) => {
  const {
    data: { edit, data },
    setData: setState,
    reset: resetState,
  } = useResettable({
    edit: false,
    data: null,
  })

  const handleCancel = () => {
    resetState()
    onCancel?.()
  }
  const handleEdit = () => {
    setState((d) => {
      d.edit = true
      d.data = _.cloneDeep(rawValue)
    })
    onEdit?.()
  }

  const handleSave = async () => {
    await onSave?.(data)
    handleCancel()
  }

  const monacoEditorProps = useMemo<MonacoEditorProps>(() => {
    return _.merge(
      {
        leftExtra: <div className="text-sm font-bold">{title}</div>,
        // theme: 'light',
        options: {
          readOnly: !edit,
        },
        rightExtra: canEdit ? (
          edit ? (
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
        ) : null,
      },
      editorProps
    )
  }, [canEdit, edit, handleSave, handleCancel, handleEdit, title, editorProps])
  return isJson ? (
    <JsonEditor
      value={rawValue}
      onChange={(value) => {
        setState((d) => {
          d.data = value
        })
      }}
      {...(monacoEditorProps as unknown as JsonEditorProps)}
    />
  ) : (
    <MonacoEditor
      value={edit ? data : rawValue}
      onChange={(value) => {
        setState((d) => {
          d.data = value
        })
      }}
      {...monacoEditorProps}
    />
  )
}
