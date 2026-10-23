import type { RouteObject } from 'react-router-dom'
import App from '@/App'

export const routes: RouteObject[] = [
  {
    path: '/',
    element: <App />,
    children: [
      {
        index: true,
        lazy: async () => ({
          Component: (await import('@/pages/Landing/Landing')).default,
        }),
      },
    ],
  },
  {
    path: '/signin',
    lazy: async () => ({
      Component: (await import('@/pages/Signin/Signin')).default,
    }),
  },
  {
    path: '/signup/registered-email',
    lazy: async () => ({
      Component: (await import('@/pages/Signup/RegisteredEmail/RegisteredEmail')).default,
    }),
  },
  {
    path: '/signup/external-email',
    lazy: async () => ({
      Component: (await import('@/pages/Signup/ExternalEmail/ExternalEmail')).default,
    }),
  },
]

export default routes
