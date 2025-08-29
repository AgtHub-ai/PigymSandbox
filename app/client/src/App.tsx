import React, { useMemo } from 'react'

import { ConfigProvider } from 'antd'
import { RouterProvider } from 'react-router'
import { loadAntdLocale } from './i18n'
import { router } from './router'
import { useAppConfigStore } from './store/app-config.store'

type ErrorBoundaryProps = {
  children: React.ReactNode
}
class ErrorBoundary extends React.Component<ErrorBoundaryProps> {
  constructor(props: ErrorBoundaryProps) {
    super(props)
    this.state = { hasError: false }
  }
  static getDerivedStateFromError(error) {
    console.log(error)
    return { hasError: true }
  }
  render() {
    return this.props.children
  }
}

function App() {
  const { language } = useAppConfigStore()
  const antLocale = useMemo(() => {
    return loadAntdLocale(language)
  }, [language])
  return (
    <ConfigProvider
      locale={antLocale}
      form={{
        validateMessages: {
          required: '请输入${label}',
        },
      }}
    >
      <RouterProvider router={router} />
    </ConfigProvider>
  )
}

export default App
