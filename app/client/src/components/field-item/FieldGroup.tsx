import { PropsWithChildren, memo } from 'react'

import { FieldGroupContext } from './context'
import { FieldGroupProps } from './interface'

export const FieldGroup = memo<PropsWithChildren<FieldGroupProps>>(
  ({ children, component = true, ...props }) => {
    const renderContent = component
      ? () => {
          return children
        }
      : () => {
          return <div {...props.componentProps}>{children}</div>
        }

    return (
      <FieldGroupContext.Provider value={props}>
        {renderContent()}
      </FieldGroupContext.Provider>
    )
  }
)
