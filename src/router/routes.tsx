import type { RouteObject } from 'react-router-dom'
import App from '@/App'
import RootDashboard from '@/dashboard/RootDashboard'
import GuestOnlyRoute from '@/auth/GuestOnlyRoute'

export const routes: RouteObject[] = [
  {
    path: '/dashboard/:role/:section?/:recordId?',
    element: <RootDashboard />,
  },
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
      {
        path: 'signin',
        element: <GuestOnlyRoute />,
        children: [
          {
            index: true,
            lazy: async () => ({
              Component: (await import('@/pages/Signin/Signin')).default,
            }),
          },
        ],
      },
      {
        path: 'signup/registered-email',
        lazy: async () => ({
          Component: (await import('@/pages/Signup/RegisteredEmail/RegisteredEmail')).default,
        }),
      },
      {
        path: 'signup/external-email',
        lazy: async () => ({
          Component: (await import('@/pages/Signup/ExternalEmail/ExternalEmail')).default,
        }),
      },
      {
        path: 'signup/status',
        lazy: async () => ({
          Component: (await import('@/pages/Signup/ExternalStatus/ExternalStatus')).default,
        }),
      },
    ],
  },
  {
    path: '/reset-password',
    lazy: async () => ({
      Component: (await import('@/pages/Signin/ResetPassword')).default,
    }),
  },
]

export default routes
