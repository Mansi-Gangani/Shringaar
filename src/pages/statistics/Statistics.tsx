import { ChartColumn, X } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { OutfitCard } from '@/components/common/OutfitCard'
import { EmptyState, ErrorState, PageHeader, PageLoader } from '@/components/common/states'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Confirm } from '@/components/ui/dialog'
import { useAction, useAllItems, useOutfits, useWearLogs } from '@/hooks/queries'
import { computeStatistics } from '@/services/analytics.service'
import { deleteWearLog } from '@/services/planner.service'
import { formatDate, todayISO } from '@/utils/date'

function Chart({ title, data, x, y, horizontal, fill }: { title: string; data: object[]; x: string; y: string; horizontal?: boolean; fill?: string[] }) {
  const tick = { fill: 'var(--fg-muted)', fontSize: 12 }
  const height = horizontal ? Math.max(180, data.length * 32 + 30) : 220
  return (
    <Card>
      <h2 className="mb-3 font-semibold">{title}</h2>
      {data.length === 0 ? <p className="text-sm text-muted">No data yet.</p> : (
        <>
          <div aria-hidden style={{ height }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data} layout={horizontal ? 'vertical' : 'horizontal'} margin={{ left: 0, right: 8 }}>
                <CartesianGrid stroke="var(--border)" vertical={!!horizontal} horizontal={!horizontal} />
                {horizontal ? <><XAxis type="number" allowDecimals={false} tick={tick} /><YAxis type="category" dataKey={x} width={88} tick={tick} /></>
                  : <><XAxis dataKey={x} tick={tick} /><YAxis allowDecimals={false} width={28} tick={tick} /></>}
                <Tooltip cursor={{ fill: 'var(--input)' }} contentStyle={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 12, color: 'var(--fg)' }} itemStyle={{ color: 'var(--fg)' }} />
                <Bar dataKey={y} name={y === 'wears' ? 'Wears' : 'Items'} fill="var(--accent)" radius={4} isAnimationActive={false}>
                  {fill?.map((c, i) => <Cell key={i} fill={c} stroke="var(--fg-muted)" />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <table className="sr-only"><caption>{title}</caption><tbody>{(data as Record<string, string | number>[]).map((d) => <tr key={String(d[x])}><th scope="row">{d[x]}</th><td>{d[y]}</td></tr>)}</tbody></table>
        </>
      )}
    </Card>
  )
}
const Ranked = ({ title, rows, empty }: { title: string; empty: string; rows: { id: string; to: string; label: string; value: ReactNode }[] }) => (
  <Card><h2 className="mb-2 font-semibold">{title}</h2>
    {rows.length === 0 ? <p className="text-sm text-muted">{empty}</p> : <ol className="divide-y divide-border">{rows.map((r) => <li key={r.id}><Link to={r.to} className="flex justify-between gap-3 py-2 text-sm hover:text-accent-text"><span className="truncate">{r.label}</span><span className="shrink-0 text-muted">{r.value}</span></Link></li>)}</ol>}
  </Card>
)
const times = (n: number) => `${n} wear${n === 1 ? '' : 's'}`

export function Statistics() {
  const items = useAllItems(), outfits = useOutfits(), logs = useWearLogs()
  const [shown, setShown] = useState(10)
  const unlog = useAction(deleteWearLog, { success: 'Wear record removed', refresh: ['wear', 'items'] })
  const header = <PageHeader title="Statistics" description="Calculated from your own records." />
  if (!items.data || !outfits.data || !logs.data) {
    const error = items.error ?? outfits.error ?? logs.error
    return <>{header}{error ? <ErrorState error={error} onRetry={() => { void items.refetch(); void outfits.refetch(); void logs.refetch() }} /> : <PageLoader />}</>
  }
  if (!items.data.length && !outfits.data.length && !logs.data.length) {
    return <>{header}<EmptyState icon={ChartColumn} title="No statistics yet" message="Add clothing and record what you wear to see insights." action={<Button asChild><Link to="/app/wardrobe/new">Add Clothing</Link></Button>} /></>
  }
  const s = computeStatistics(items.data, outfits.data, logs.data, todayISO())
  const totals: [string, number][] = [['Wardrobe items', s.totalItems], ['Outfits', s.totalOutfits], ['Favourite outfits', s.favorites.length], ['Recorded wears', s.totalWears], ['Repeated outfits', s.repeatedOutfits]]
  const itemRow = (i: (typeof s.mostWornItems)[number]) => ({ id: i.id, to: `/app/wardrobe/${i.id}`, label: i.name, value: times(i.times_worn) })
  const outfitRow = (r: (typeof s.mostWornOutfits)[number]) => ({ id: r.outfit.id, to: `/app/outfits/${r.outfit.id}`, label: r.outfit.title, value: times(r.wears) })
  return (
    <>
      {header}
      <dl className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-5">{totals.map(([l, v]) => <Card key={l}><dt className="text-xs text-muted">{l}</dt><dd className="mt-1 text-3xl font-bold" data-stat={l}>{v}</dd></Card>)}</dl>
      <div className="grid gap-4 lg:grid-cols-2">
        <Chart title="Weekly activity (this week)" data={s.weekly} x="day" y="wears" />
        <Chart title="Outfit usage (last 8 weeks)" data={s.usage} x="week" y="wears" />
        <Chart title="Category distribution" data={s.categories} x="name" y="count" horizontal />
        <Chart title="Colour distribution (primary)" data={s.colors} x="name" y="count" horizontal fill={s.colors.map((c) => c.hex)} />
        <Ranked title="Most worn clothing" empty="Nothing worn yet." rows={s.mostWornItems.map(itemRow)} />
        <Ranked title="Least worn clothing" empty="No items." rows={s.leastWornItems.map(itemRow)} />
        <Ranked title="Most worn outfits" empty="No outfit has been worn yet." rows={s.mostWornOutfits.map(outfitRow)} />
        <Ranked title="Rarely worn outfits (once or never)" empty="Every outfit has been worn more than once." rows={s.rarelyWornOutfits.map(outfitRow)} />
      </div>
      <Card className="mt-4"><h2 className="mb-2 font-semibold">Wear history</h2>
        {logs.data.length === 0 ? <p className="text-sm text-muted">Mark an outfit as worn to start your history.</p> : (
          <ul className="divide-y divide-border">{logs.data.slice(0, shown).map((l) => (
            <li key={l.id} className="flex items-center gap-3 py-1 text-sm"><span className="w-28 shrink-0 text-muted">{formatDate(l.worn_date)}</span>
              <span className="min-w-0 flex-1 truncate">{l.outfit_id ? <Link className="hover:underline" to={`/app/outfits/${l.outfit_id}`}>{l.outfit_title}</Link> : `${l.outfit_title} (deleted)`}</span>
              <Confirm title="Remove this wear record?" description="Wear counts will be adjusted." actionLabel="Remove" onConfirm={() => unlog.mutate(l.id)} trigger={<Button variant="ghost" size="icon" aria-label={`Remove wear record: ${l.outfit_title}, ${formatDate(l.worn_date)}`}><X /></Button>} /></li>
          ))}</ul>
        )}
        {logs.data.length > shown && <Button variant="outline" size="sm" className="mt-3" onClick={() => setShown(shown + 20)}>Show more</Button>}
      </Card>
      {s.favorites.length > 0 && <section className="mt-6"><h2 className="mb-3 text-lg font-semibold">Favourite outfits</h2><div className="grid grid-cols-2 gap-4 md:grid-cols-4">{s.favorites.map((o) => <OutfitCard key={o.id} outfit={o} />)}</div></section>}
    </>
  )
}
