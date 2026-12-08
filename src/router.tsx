import { lazy, type ComponentType } from 'react'
import { createBrowserRouter } from 'react-router'
import { AppLayout } from '@/components/layout/AppLayout'
import { AuthLayout } from '@/components/layout/AuthLayout'
import { GuestOnly, RequireAuth } from '@/components/layout/guards'
import { PublicLayout } from '@/components/layout/PublicLayout'
import { NotFound, RouteError } from '@/pages/public/Errors'

/** Code-splits a named export. */
function page<M>(load: () => Promise<M>, name: keyof M) {
  const C = lazy(async () => ({ default: (await load())[name] as ComponentType }))
  return <C />
}
const pub = () => import('@/pages/public/InfoPages')
const auth = () => import('@/pages/auth/AuthPages')

export const router = createBrowserRouter([
  {
    errorElement: <RouteError />,
    children: [
      { element: <PublicLayout />, children: [
        { path: '/', element: page(() => import('@/pages/public/Landing'), 'Landing') },
        { path: '/explore', element: page(() => import('@/pages/public/Explore'), 'Explore') },
        { path: '/about', element: page(pub, 'About') },
        { path: '/features', element: page(pub, 'Features') },
        { path: '/how-it-works', element: page(pub, 'HowItWorks') },
        { path: '/contact', element: page(pub, 'Contact') },
        { path: '/privacy', element: page(pub, 'Privacy') },
        { path: '/terms', element: page(pub, 'Terms') },
        { path: '*', element: <NotFound /> },
      ] },
      { element: <AuthLayout />, children: [
        { element: <GuestOnly />, children: [
          { path: '/login', element: page(auth, 'Login') },
          { path: '/register', element: page(auth, 'Register') },
          { path: '/forgot-password', element: page(auth, 'ForgotPassword') },
        ] },
        { path: '/reset-password', element: page(auth, 'ResetPassword') },
        { path: '/verify-email', element: page(auth, 'VerifyEmail') },
      ] },
      { path: '/app', element: <RequireAuth />, children: [
        { element: <AppLayout />, errorElement: <RouteError />, children: [
          { index: true, element: page(() => import('@/pages/dashboard/Dashboard'), 'Dashboard') },
          { path: 'wardrobe', element: page(() => import('@/pages/wardrobe/Wardrobe'), 'Wardrobe') },
          { path: 'wardrobe/new', element: page(() => import('@/pages/wardrobe/ItemEditor'), 'AddItem') },
          { path: 'wardrobe/:id', element: page(() => import('@/pages/wardrobe/ItemDetails'), 'ItemDetails') },
          { path: 'wardrobe/:id/edit', element: page(() => import('@/pages/wardrobe/ItemEditor'), 'EditItem') },
          { path: 'studio', element: page(() => import('@/pages/studio/StudioHome'), 'StudioHome') },
          { path: 'studio/mannequin', element: page(() => import('@/pages/studio/MannequinEditor'), 'MannequinPage') },
          { path: 'studio/flatlay', element: page(() => import('@/pages/studio/FlatlayEditor'), 'FlatlayPage') },
          { path: 'outfits', element: page(() => import('@/pages/outfits/SavedOutfits'), 'SavedOutfits') },
          { path: 'outfits/:id', element: page(() => import('@/pages/outfits/OutfitDetails'), 'OutfitDetails') },
          { path: 'outfits/:id/edit', element: page(() => import('@/pages/outfits/EditOutfit'), 'EditOutfit') },
          { path: 'planner', element: page(() => import('@/pages/planner/Planner'), 'Planner') },
          { path: 'recommendations', element: page(() => import('@/pages/recommendations/Recommendations'), 'Recommendations') },
          { path: 'colours', element: page(() => import('@/pages/colour/ColourAnalysis'), 'ColourAnalysis') },
          { path: 'statistics', element: page(() => import('@/pages/statistics/Statistics'), 'Statistics') },
          { path: 'profile', element: page(() => import('@/pages/profile/ProfilePage'), 'ProfilePage') },
          { path: 'settings', element: page(() => import('@/pages/profile/SettingsPage'), 'SettingsPage') },
          { path: '*', element: <NotFound /> },
        ] },
      ] },
    ],
  },
])
