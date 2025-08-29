import { MonacoEditor, MonacoEditorProps } from './MonacoEditor'
import { useEffect, useRef } from 'react'

import _ from 'lodash'
import { editor } from 'monaco-editor'
import { useImmer } from 'use-immer'
import { useResettable } from '@/hooks'

export type JsonEditorProps = Partial<{
  value: Record<string, any>
  onChange: (value: Record<string, any>) => void
  onError: (error: any) => void
}> &
  Omit<MonacoEditorProps, 'value' | 'onChange'>

export const JsonEditor = ({
  value,
  onError,
  onChange,
  ...props
}: JsonEditorProps) => {
  const [innerValue, setInnerValue] = useImmer<string>(null)
  const editing = useRef(false)
  const editorRef = useRef<editor.IStandaloneCodeEditor>(null)
  const handleChange = (val: string) => {
    try {
      const data = JSON.parse(val)
      setInnerValue(val)
      onChange?.(data)
    } catch (error) {
      onError?.(error)
    }
  }
  useEffect(() => {
    const newValue = JSON.stringify(value, null, 2)
    if (!editing.current) {
      setInnerValue(newValue)
    }
  }, [value])
  const handleMount = (editor: editor.IStandaloneCodeEditor) => {
    editor.onDidFocusEditorText(() => {
      editing.current = true
    })
    editor.onDidBlurEditorText(() => {
      editing.current = false
    })
    editorRef.current = editor
  }
  return (
    <MonacoEditor
      value={innerValue}
      onChange={handleChange}
      language="json"
      onMount={handleMount}
      options={{}}
      {..._.omit(props, 'value', 'onChange')}
    />
  )
}
