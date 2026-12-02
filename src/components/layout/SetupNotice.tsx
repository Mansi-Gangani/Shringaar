import { Link } from 'react-router'
import { Card } from '@/components/ui/card'
import { configProblem } from '@/services/supabase/config'

export const SetupNotice = () => (
  <Card role="alert" className="border-warning">
    <h2 className="font-semibold text-warning">Setup required</h2>
    <p className="mt-1 text-sm">{configProblem}</p>
    <p className="mt-2 text-sm text-muted">See README.md → “Supabase setup”. Accounts and wardrobe features are unavailable until then.</p>
    <Link to="/" className="mt-3 inline-block text-sm font-semibold text-accent-text underline">Back to the home page</Link>
  </Card>
)
