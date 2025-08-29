import { Navigate, RouteObject, createHashRouter } from 'react-router'

import { ErrorHandler } from './components'
import { PassportLayout } from './layouts/Passport'
import { SandboxLayout } from './layouts/sandbox-layout'
import { lazy } from 'react'
import { recursionTree } from './utils'

const routes: RouteObject[] = [
  {
    path: '/passport',
    Component: PassportLayout,
    children: [
      {
        path: 'login',
        Component: lazy(() => import('@/pages/login')),
      },
      {
        path: 'register',
        Component: lazy(() => import('@/pages/register')),
      },
    ],
  },
  {
    path: '',
    element: <Navigate to="/profile" />,
  },
  {
    path: '/profile',
    index: true,
    Component: lazy(() => import('@/pages/profile-list')),
  },
  {
    path: '/profile/:profileId/sandbox',
    index: true,
    Component: lazy(() => import('@/pages/sandbox-list')),
  },
  {
    path: '/profile/:profileId/sandbox/:sandboxId',

    Component: SandboxLayout,
    children: [
      {
        path: 'live',
        Component: lazy(() => import('@/pages/sandbox-live')),
      },
      {
        path: 'replay',
        Component: lazy(() => import('@/pages/sandbox-replay')),
      },
    ],
  },
]
recursionTree(routes, {
  childrenKey: 'children',
  visit: (item) => {
    item.errorElement = <ErrorHandler />
  },
})

export const router = createHashRouter(routes)
