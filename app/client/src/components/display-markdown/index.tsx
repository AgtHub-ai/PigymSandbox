import Markdown, { Components } from 'react-markdown'

import { Divider } from 'antd'
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter'
import { dark } from 'react-syntax-highlighter/dist/esm/styles/prism'
import { memo } from 'react'
import remarkGfm from 'remark-gfm'

export type DisplayMarkdownProps = Partial<{
  content: string
  components: Components
}>

export const DisplayMarkdown = memo(
  ({ content, components }: DisplayMarkdownProps) => {
    return (
      <Markdown
        remarkPlugins={[remarkGfm]} // 支持表格、任务列表等扩展语法
        components={{
          p: ({ children }) => <p className="leading-6 mb-2">{children}</p>,
          h1: ({ children }) => (
            <h1 className="text-2xl font-medium mb-3">{children}</h1>
          ),
          h2: ({ children }) => (
            <h2 className="text-xl font-medium mb-3">{children}</h2>
          ),
          h3: ({ children }) => (
            <h3 className="text-lg font-medium mb-3">{children}</h3>
          ),
          h4: ({ children }) => (
            <h4 className="text-md font-medium mb-3">{children}</h4>
          ),
          h5: ({ children }) => (
            <h5 className="text-sm font-medium mb-3">{children}</h5>
          ),
          h6: ({ children }) => (
            <h6 className="text-xs font-medium mb-3">{children}</h6>
          ),
          hr: () => {
            return <Divider orientationMargin={20} />
          },
          ol: ({ children }) => (
            <ol className="pl-3 list-decimal">{children}</ol>
          ),
          ul: ({ children }) => <ul className="pl-4 list-disc">{children}</ul>,
          li: ({ children }) => <li className="mb-1 ">{children}</li>,
          code(props) {
            const { children, className, node, ...rest } = props
            const match = /language-(\w+)/.exec(className || '')
            return match ? (
              <SyntaxHighlighter
                {...rest}
                PreTag="div"
                children={String(children).replace(/\n$/, '')}
                language={match[1]}
                style={dark}
              />
            ) : (
              <code {...rest} className={className}>
                {children}
              </code>
            )
          },
          ...components,
        }}
      >
        {content}
      </Markdown>
    )
  }
)
