import { useEffect, useRef, useState } from 'react'
import { CalendarDays, MapPin, Minus, Plus, Search, Users } from 'lucide-react'

export type SearchValues = { location: string; checkIn: string; checkOut: string; guests: string; pets: string }

export function SearchWidget({ form, setForm, onSearch, searching, today }: {
  form: SearchValues; setForm: (form: SearchValues) => void
  onSearch: (e: React.FormEvent) => void; searching: boolean; today: string
}) {
  const [panel, setPanel] = useState<'dates' | 'guests' | null>(null)
  const ref = useRef<HTMLFormElement>(null)
  useEffect(() => {
    function outside(e: PointerEvent) { if (!ref.current?.contains(e.target as Node)) setPanel(null) }
    function escape(e: KeyboardEvent) { if (e.key === 'Escape') setPanel(null) }
    document.addEventListener('pointerdown', outside); document.addEventListener('keydown', escape)
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', escape) }
  }, [])
  function dateText() {
    if (!form.checkIn || !form.checkOut) return 'Add dates'
    const fmt = (s: string) => new Date(s + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
    return `${fmt(form.checkIn)} – ${fmt(form.checkOut)}`
  }
  function count(key: 'guests' | 'pets', delta: number) {
    const min = key === 'guests' ? 1 : 0, max = key === 'guests' ? 12 : 5
    setForm({ ...form, [key]: String(Math.max(min, Math.min(max, Number(form[key]) + delta))) })
  }
  return <form className="search-panel" ref={ref} onSubmit={e => { setPanel(null); onSearch(e) }}>
    <label className="search-field destination"><MapPin size={19} /><span><b>Where</b>
      <input placeholder="Search destinations (e.g. Santorini, Greece)" value={form.location} onFocus={() => setPanel(null)}
        onChange={e => setForm({ ...form, location: e.target.value })} /></span></label>
    <div className="field-wrap"><button type="button" className="search-field" aria-expanded={panel === 'dates'} onClick={() => setPanel(panel === 'dates' ? null : 'dates')}>
      <CalendarDays size={19} /><span><b>Dates</b><small>{dateText()}</small></span></button>
      {panel === 'dates' && <div className="search-popover"><strong>Choose your dates</strong>
        <label>Check in<input type="date" min={today} value={form.checkIn} onChange={e => setForm({ ...form, checkIn: e.target.value, checkOut: form.checkOut > e.target.value ? form.checkOut : '' })} /></label>
        <label>Check out<input type="date" min={form.checkIn || today} value={form.checkOut} onChange={e => setForm({ ...form, checkOut: e.target.value })} /></label>
        <div className="popover-actions"><button type="button" onClick={() => setForm({ ...form, checkIn: '', checkOut: '' })}>Clear</button>
          <button type="button" onClick={() => setPanel(null)}>Done</button></div></div>}
    </div>
    <div className="field-wrap"><button type="button" className="search-field" aria-expanded={panel === 'guests'} onClick={() => setPanel(panel === 'guests' ? null : 'guests')}>
      <Users size={19} /><span><b>Guests</b><small>{form.guests} guest{form.guests === '1' ? '' : 's'}{Number(form.pets) > 0 ? `, ${form.pets} pet${form.pets === '1' ? '' : 's'}` : ''}</small></span></button>
      {panel === 'guests' && <div className="search-popover guest-popover"><strong>Travel party</strong>
        {(['guests', 'pets'] as const).map(key => <div className="counter-row" key={key}><span>{key === 'guests' ? 'Guests' : 'Pets'}</span>
          <div><button type="button" aria-label={`Remove ${key}`} disabled={Number(form[key]) <= (key === 'guests' ? 1 : 0)} onClick={() => count(key, -1)}><Minus size={14} /></button>
            <b>{form[key]}</b><button type="button" aria-label={`Add ${key}`} disabled={Number(form[key]) >= (key === 'guests' ? 12 : 5)} onClick={() => count(key, 1)}><Plus size={14} /></button></div></div>)}
        <div className="popover-actions"><button type="button" onClick={() => setPanel(null)}>Done</button></div></div>}
    </div>
    <button className="primary search-button" disabled={searching}><Search size={18} /> {searching ? 'Searching' : 'Search'}</button>
  </form>
}
