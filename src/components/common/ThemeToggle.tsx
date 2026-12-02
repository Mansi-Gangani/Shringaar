import { Monitor, Moon, Sun } from 'lucide-react'
import { updatePreferences } from '@/services/profile.service'
import { useUserId } from '@/store/auth.store'
import { useTheme } from '@/store/theme.store'
import type { ThemeMode } from '@/types'
import { cn } from '@/utils/cn'
import { toast } from 'sonner'
import { useQueryClient } from '@tanstack/react-query'

const OPTIONS: [ThemeMode, typeof Sun, string][] = [['light', Sun, 'Light'], ['dark', Moon, 'Dark'], ['system', Monitor, 'System']]

export function ThemeToggle({ className }: { className?: string }) {
  const { theme, setTheme } = useTheme()
  const uid = useUserId()
  const client = useQueryClient()
  const choose = (t: ThemeMode) => {
    setTheme(t)
    if (!uid) return
    updatePreferences(uid, { theme: t })
      .then(() => client.invalidateQueries({ queryKey: [uid, 'preferences'] }))
      .catch(() => toast.error('Theme applied on this device, but it could not be saved to your account.'))
  }
  return (
    <div role="group" aria-label="Theme" className={cn('inline-flex rounded-xl border border-border bg-input p-1', className)}>
      {OPTIONS.map(([value, Icon, label]) => (
        <button key={value} type="button" aria-pressed={theme === value} aria-label={`${label} theme`} title={`${label} theme`} onClick={() => choose(value)}
          className={cn('grid size-8 place-items-center rounded-lg', theme === value ? 'bg-card shadow-sm' : 'text-muted hover:text-fg')}>
          <Icon className="size-4" aria-hidden />
        </button>
      ))}
    </div>
  )
}
