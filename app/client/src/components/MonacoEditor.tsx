import { Button, Spin } from 'antd'
import Editor, { EditorProps } from '@monaco-editor/react'

import { BaseFloat } from './base-float'
import { IconText } from './icon-text'
import { ReactNode } from 'react'
import { copy } from '@/utils'
import { useFloat } from '@/hooks'
import { useImmer } from 'use-immer'

export type MonacoEditorProps = Partial<{
  toolbar: boolean
  floatTitle: ReactNode
  leftExtra: ReactNode
  rightExtra: ReactNode
}> &
  EditorProps

export const MonacoEditor = ({
  toolbar = true,
  floatTitle = '编辑代码',
  height = 300,
  rightExtra,
  leftExtra,
  theme = 'light',
  ...props
}: MonacoEditorProps) => {
  const { open, close, floatData } = useFloat({})
  const [collapsed, setCollapsed] = useImmer(false)
  const editorProps: EditorProps = {
    theme,
    loading: <Spin />,
    ...props,
    options: {
      ...props.options,
      fontSize: 10,
      trimAutoWhitespace: false,
      minimap: {
        enabled: false,
      },
    },
  }
  return (
    <div className="flex flex-col  border border-light rounded-md overflow-hidden">
      <BaseFloat
        title={floatTitle}
        width="80%"
        visible={floatData.visible}
        fixedHeight
        onClose={close}
      >
        <Editor height="100%" {...editorProps} />
      </BaseFloat>
      {toolbar && (
        <div className="flex gap-2 text-xs py-2 px-3 justify-between items-center">
          <div className="flex gap-2 items-center">{leftExtra}</div>
          <div className="flex gap-2 items-center">
            {rightExtra}
            <IconText type="primary" onClick={() => copy(props.value)}>
              复制
            </IconText>
            <IconText type="primary" onClick={() => setCollapsed(!collapsed)}>
              {collapsed ? '展开' : '收起'}
            </IconText>
            <IconText type="primary" onClick={() => open({})}>
              放大
            </IconText>
          </div>
        </div>
      )}
      <div
        style={{
          display: collapsed ? 'none' : 'block',
        }}
      >
        <Editor height={height} {...editorProps} />
      </div>
    </div>
  )
}
