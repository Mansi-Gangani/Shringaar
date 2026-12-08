import { CalendarDays, ChartColumn, House, Images, Palette, Settings, Shirt, Sparkles, SquarePen, UserRound } from 'lucide-react'
export const NAV = [
  { to: '/app', label: 'Home', icon: House },
  { to: '/app/wardrobe', label: 'Wardrobe', icon: Shirt },
  { to: '/app/studio', label: 'Studio', icon: SquarePen },
  { to: '/app/planner', label: 'Planner', icon: CalendarDays },
  { to: '/app/outfits', label: 'Saved Outfits', short: 'Outfits', icon: Images },
  { to: '/app/recommendations', label: 'Smart Suggestions', icon: Sparkles },
  { to: '/app/colours', label: 'Colour Analysis', short: 'Colours', icon: Palette },
  { to: '/app/statistics', label: 'Statistics', icon: ChartColumn },
  { to: '/app/settings', label: 'Settings', icon: Settings },
  { to: '/app/profile', label: 'Profile', icon: UserRound },
]
export const PRIMARY = NAV.slice(0, 5)
