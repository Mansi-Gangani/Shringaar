import { Compass, TriangleAlert } from 'lucide-react'
import { Link } from 'react-router'
import { EmptyState } from '@/components/common/states'
import { Button } from '@/components/ui/button'

export const NotFound = () => (
  <div className="mx-auto max-w-xl p-4 py-16">
    <EmptyState icon={Compass} title="Page not found" message="The page you are looking for does not exist." action={<Button asChild><Link to="/">Go home</Link></Button>} />
  </div>
)
export const RouteError = () => (
  <div className="mx-auto max-w-xl p-4 py-16">
    <EmptyState icon={TriangleAlert} title="Something went wrong" message="This page could not be displayed. Reloading usually fixes it." action={<Button onClick={() => window.location.reload()}>Reload</Button>} />
  </div>
)
