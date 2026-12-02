import { LayoutDashboard, PersonStanding } from 'lucide-react'
import { Link } from 'react-router'
import { PageHeader } from '@/components/common/states'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'

const MODES = [
  { to: '/app/studio/flatlay', icon: LayoutDashboard, title: 'Flat-Lay Outfit Builder', text: 'Arrange your own clothing photos freely: drag, resize, rotate and layer them.' },
  { to: '/app/studio/mannequin', icon: PersonStanding, title: 'Virtual Mannequin Editor', text: 'Layer garment artwork on a neutral mannequin. Works with items that have a mannequin asset. Not a virtual try-on.' },
]
export const StudioHome = () => (
  <>
    <PageHeader title="Outfit Studio" description="Choose how you want to create." />
    <div className="grid gap-4 md:grid-cols-2">
      {MODES.map(({ to, icon: Icon, title, text }) => (
        <Card key={to} className="flex flex-col items-start sm:p-7">
          <Icon className="size-9 text-accent-text" aria-hidden />
          <h2 className="mt-4 text-xl font-semibold">{title}</h2>
          <p className="mt-2 mb-5 flex-1 text-sm text-muted">{text}</p>
          <Button asChild><Link to={to}>Open {title.includes('Flat') ? 'flat-lay builder' : 'mannequin editor'}</Link></Button>
        </Card>
      ))}
    </div>
  </>
)
