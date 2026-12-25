import React, { useEffect, useMemo, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ArrowRight, ArrowUpRight, CalendarDays, Check, Compass, Heart,
  House, LayoutDashboard, MapPin, Pencil, Plus, Search, Sparkles, Luggage, Sun, Trees, Users, Waves, X,
} from 'lucide-react'
import hero from './assets/hero.webp'
import coast from './assets/coast.webp'
import cabin from './assets/cabin.webp'
import desert from './assets/desert.webp'
import './styles.css'

type Listing = {
  id: number; name: string; location: string; description: string; pricePerNight: number
  category: string | null; imageKey: string | null; maxGuests: number | null
}
type BookingStatus = 'PENDING' | 'CONFIRMED' | 'CANCELLED'
type Booking = {
  id: number; airbnbId: number; userId: number; totalPrice: number; idempotencyKey: string
  bookingStatus: BookingStatus; checkInDate: string; checkOutDate: string
}
type Trip = { booking: Booking; listing: Listing; preview: boolean; requested?: 'CONFIRMED' | 'CANCELLED' }
type SearchValues = { location: string; checkIn: string; checkOut: string; guests: string }
type View = 'explore' | 'saved' | 'trips' | 'host'
type HostFields = { name: string; location: string; description: string; pricePerNight: number; maxGuests: number; category: string; imageKey: string }

const photos: Record<string, string> = { coast, cabin, desert }
const heroSlides = [
  { image: hero, location: 'Amalfi Coast, Italy', title: 'Mediterranean escape' },
  { image: cabin, location: 'Mount Hood, Oregon', title: 'Forest hideaway' },
  { image: desert, location: 'Joshua Tree, California', title: 'Desert retreat' },
]
const demoListings: Listing[] = [
  { id: 1, name: 'Villa Bellavista', location: 'Amalfi Coast, Italy', description: 'A sun-drenched coastal villa with a private infinity pool and sweeping Mediterranean views.', pricePerNight: 285, category: 'Coastal', imageKey: 'coast', maxGuests: 6 },
  { id: 2, name: 'Hemlock A-Frame', location: 'Mount Hood, Oregon', description: 'A secluded cedar cabin tucked into the pines, with a glowing fireplace and forest views.', pricePerNight: 195, category: 'Cabins', imageKey: 'cabin', maxGuests: 4 },
  { id: 3, name: 'Desert Sol House', location: 'Joshua Tree, California', description: 'A peaceful desert hideaway with sculptural architecture and a private plunge pool.', pricePerNight: 245, category: 'Desert', imageKey: 'desert', maxGuests: 4 },
]
const categories = [
  { name: 'All stays', icon: Compass }, { name: 'Coastal', icon: Waves },
  { name: 'Cabins', icon: Trees }, { name: 'Desert', icon: Sun },
]
const emptySearch: SearchValues = { location: '', checkIn: '', checkOut: '', guests: '1' }
const money = (n: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n)
const localDate = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
const dateLabel = (date: string) => date ? new Date(date + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : ''
const nightsBetween = (a: string, b: string) => a && b ? Math.max(0, Math.round((Date.parse(b) - Date.parse(a)) / 86400000)) : 0
const photoFor = (listing: Listing) => photos[listing.imageKey || ''] || hero
function readStored<T>(key: string, fallback: T): T {
  try {
    const previousKey = key.replace(/^roamora-/, 'stayfield-')
    return JSON.parse(localStorage.getItem(key) || localStorage.getItem(previousKey) || 'null') ?? fallback
  } catch { return fallback }
}
async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch('/api/v1' + path, { ...init, headers: { 'Content-Type': 'application/json', ...init?.headers } })
  if (!response.ok) {
    const errors: Record<number, string> = { 400: 'Please check your dates and details.', 404: 'This booking or listing could not be found.', 409: 'These dates are no longer available or the booking has changed.' }
    throw new Error(errors[response.status] || 'The server could not complete the request. Please try again.')
  }
  return response.json() as Promise<T>
}
function Brand() {
  return <span className="brand"><span className="brand-mark" aria-hidden="true">
    <img src={`${import.meta.env.BASE_URL}roamora-mark.svg`} alt="" />
  </span><span>Roamora<span className="brand-dot">.</span></span></span>
}
function Dialog({ children, onClose, label }: { children: React.ReactNode; onClose: () => void; label: string }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { const el = ref.current; el?.showModal(); return () => { el?.close() } }, [])
  return <dialog ref={ref} className="stay-dialog" aria-label={label} onCancel={onClose}
    onClick={e => { if (e.target === e.currentTarget) onClose() }}>
    <div className="dialog-inner">{children}</div>
  </dialog>
}
function HostEditor({ listing, onClose, onSave }: {
  listing: Listing | null; onClose: () => void; onSave: (fields: HostFields) => Promise<void>
}) {
  const [fields, setFields] = useState<HostFields>({
    name: listing?.name || '', location: listing?.location || '', description: listing?.description || '',
    pricePerNight: listing?.pricePerNight || 200, maxGuests: listing?.maxGuests || 4,
    category: listing?.category || 'Coastal', imageKey: listing?.imageKey || 'coast',
  })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setError('')
    try { await onSave(fields) } catch (err) { setError(err instanceof Error ? err.message : 'Could not save listing.') }
    finally { setBusy(false) }
  }
  function selectCover(category: string, imageKey: string) { setFields({ ...fields, category, imageKey }) }
  return <Dialog onClose={onClose} label="Host listing editor">
    <div className="dialog-photo host-photo" style={{ backgroundImage: `url("${photos[fields.imageKey] || hero}")` }}>
      <button className="close-button" onClick={onClose} aria-label="Close host editor"><X size={19} /></button>
      <span className="photo-tag"><House size={14} /> Cover preview</span>
    </div>
    <form className="dialog-content host-form" onSubmit={submit}>
      <div className="eyebrow"><span className="eyebrow-line" /> HOST STUDIO</div>
      <h2>{listing ? 'Edit stay' : 'Add a stay'}</h2>
      <label>Stay name<input required maxLength={100} value={fields.name} onChange={e => setFields({ ...fields, name: e.target.value })} placeholder="e.g. Lakeside House" /></label>
      <label>Location<input required maxLength={150} value={fields.location} onChange={e => setFields({ ...fields, location: e.target.value })} placeholder="City, region" /></label>
      <label>Description<textarea required maxLength={1000} value={fields.description} onChange={e => setFields({ ...fields, description: e.target.value })} rows={2} /></label>
      <div className="date-grid">
        <label>Price per night ($)<input required type="number" min={1} max={1000000} value={fields.pricePerNight} onChange={e => setFields({ ...fields, pricePerNight: Number(e.target.value) })} /></label>
        <label>Max guests<input required type="number" min={1} max={100} value={fields.maxGuests} onChange={e => setFields({ ...fields, maxGuests: Number(e.target.value) })} /></label>
      </div>
      <div className="cover-options" aria-label="Cover style">
        {[['Coastal', 'coast'], ['Cabins', 'cabin'], ['Desert', 'desert']].map(([category, key]) =>
          <button type="button" key={key} className={fields.imageKey === key ? 'cover-selected' : ''} onClick={() => selectCover(category, key)}>{category}</button>)}
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="primary wide" disabled={busy}>{busy ? 'Saving…' : 'Save stay'} <ArrowRight size={17} /></button>
    </form>
  </Dialog>
}
function BookingDialog({ listing, search, preview, guestId, onClose, onBook }: {
  listing: Listing; search: SearchValues; preview: boolean; guestId: number | null; onClose: () => void; onBook: (trip: Trip) => void
}) {
  const [checkIn, setCheckIn] = useState(search.checkIn)
  const [checkOut, setCheckOut] = useState(search.checkOut)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const nights = nightsBetween(checkIn, checkOut)
  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!guestId) { setError('Start the backend with the demo profile to book a stay.'); return }
    if (!checkIn || !checkOut || checkIn < localDate() || nights < 1) { setError('Choose a valid future check-in and check-out.'); return }
    setBusy(true); setError('')
    try {
      const booking: Booking = preview ? {
        id: Date.now(), airbnbId: listing.id, userId: guestId, totalPrice: nights * listing.pricePerNight,
        idempotencyKey: crypto.randomUUID(), bookingStatus: 'PENDING', checkInDate: checkIn, checkOutDate: checkOut,
      } : await api<Booking>('/bookings', { method: 'POST', body: JSON.stringify({
        airbnbId: listing.id, userId: guestId, checkInDate: checkIn, checkOutDate: checkOut,
      }) })
      onBook({ booking, listing, preview })
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not create booking.') }
    finally { setBusy(false) }
  }
  return <Dialog onClose={onClose} label="Booking details">
    <div className="dialog-photo" style={{ backgroundImage: `url("${photoFor(listing)}")` }}>
      <button className="close-button" onClick={onClose} aria-label="Close booking dialog"><X size={19} /></button>
      <span className="photo-tag"><MapPin size={14} /> {listing.location}</span>
    </div>
    <form className="dialog-content" onSubmit={submit}>
      <div className="eyebrow"><Sparkles size={14} /> {listing.category || 'Curated stay'}</div>
      <h2>{listing.name}</h2><p className="dialog-description">{listing.description}</p>
      <div className="date-grid">
        <label>Check in<input type="date" min={localDate()} required value={checkIn} onChange={e => setCheckIn(e.target.value)} /></label>
        <label>Check out<input type="date" min={checkIn || localDate()} required value={checkOut} onChange={e => setCheckOut(e.target.value)} /></label>
      </div>
      <div className="total-line"><span>{nights ? `${money(listing.pricePerNight)} × ${nights} night${nights === 1 ? '' : 's'}` : `${money(listing.pricePerNight)} per night`}</span><strong>{nights ? money(nights * listing.pricePerNight) : '—'}</strong></div>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="primary wide" disabled={busy || !guestId}>{busy ? 'Creating booking…' : preview ? 'Create preview booking' : 'Create booking'} <ArrowRight size={18} /></button>
      <p className="fine-print">{preview ? 'Preview bookings are stored on this device.' : guestId ? `Demo guest ID ${guestId} · Confirm or cancel from My trips.` : 'Enable the demo profile to create a booking.'}</p>
    </form>
  </Dialog>
}
function StayCard({ listing, saved, onSave, onView }: { listing: Listing; saved: boolean; onSave: () => void; onView: () => void }) {
  return <article className="stay-card">
    <div className="card-image">
      <img src={photoFor(listing)} alt={`${listing.name} property`} />
      <span className="photo-tag">{listing.category || 'Curated stay'}</span>
      <button className={`heart-button ${saved ? 'is-saved' : ''}`} onClick={onSave} aria-label={saved ? `Remove ${listing.name} from saved` : `Save ${listing.name}`} aria-pressed={saved}><Heart size={19} fill={saved ? 'currentColor' : 'none'} /></button>
    </div>
    <div className="card-content">
      <div className="location"><MapPin size={15} /> {listing.location}</div>
      <h3>{listing.name}</h3>
      <p className="card-description">{listing.description}</p>
      {listing.maxGuests && <div className="card-meta"><Users size={15} /> Up to {listing.maxGuests} guests</div>}
      <div className="card-bottom"><div><strong>{money(listing.pricePerNight)}</strong><span> / night</span></div>
        <button className="text-button" onClick={onView}>View stay <ArrowUpRight size={16} /></button></div>
    </div>
  </article>
}
function App() {
  const [previewCatalog, setPreviewCatalog] = useState<Listing[]>(() => readStored('roamora-preview-catalog', demoListings))
  const [listings, setListings] = useState<Listing[]>(previewCatalog)
  const [hostEnabled, setHostEnabled] = useState(false)
  const [guestId, setGuestId] = useState<number | null>(null)
  const [hostListings, setHostListings] = useState<Listing[]>([])
  const [hostEditor, setHostEditor] = useState<Listing | 'new' | null>(null)
  const [mode, setMode] = useState<'loading' | 'live' | 'preview'>('loading')
  const [view, setView] = useState<View>('explore')
  const [heroSlide, setHeroSlide] = useState(0)
  const [category, setCategory] = useState('All stays')
  const [form, setForm] = useState<SearchValues>(emptySearch)
  const [applied, setApplied] = useState<SearchValues>(emptySearch)
  const [saved, setSaved] = useState<number[]>(() => readStored('roamora-saved', []))
  const [trips, setTrips] = useState<Trip[]>(() => readStored('roamora-trips', []))
  const [selected, setSelected] = useState<Listing | null>(null)
  const [notice, setNotice] = useState('')
  const [searching, setSearching] = useState(false)
  const [busyTrip, setBusyTrip] = useState<number | null>(null)
  const searchSequence = useRef(0)
  useEffect(() => {
    let active = true
    if (import.meta.env.VITE_PREVIEW_ONLY === 'true') {
      setMode('preview'); setHostEnabled(true); setGuestId(1)
      return () => { active = false }
    }
    const requireApi = import.meta.env.VITE_REQUIRE_API === 'true'
    api<Listing[]>('/listings', { signal: AbortSignal.timeout(requireApi ? 360000 : 4000) }).then(data => {
      if (active) {
        setListings(data); setMode('live')
        api<{ id: number }>('/demo/guest').then(guest => { if (active) setGuestId(guest.id) }).catch(() => {})
        api<Listing[]>('/host/listings').then(host => {
          if (active) { setHostEnabled(true); setHostListings(host) }
        }).catch(() => {})
      }
    }).catch(() => {
      if (active && requireApi) { setMode('loading'); setNotice('The demo server is unavailable. Please refresh to retry.') }
      else if (active) { setMode('preview'); setHostEnabled(true); setGuestId(1) }
    })
    return () => { active = false }
  }, [])
  useEffect(() => { localStorage.setItem('roamora-preview-catalog', JSON.stringify(previewCatalog)) }, [previewCatalog])
  useEffect(() => { localStorage.setItem('roamora-saved', JSON.stringify(saved)) }, [saved])
  useEffect(() => { localStorage.setItem('roamora-trips', JSON.stringify(trips)) }, [trips])
  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(''), 4500)
    return () => window.clearTimeout(timer)
  }, [notice])
  useEffect(() => {
    const pending = trips.filter(t => !t.preview && t.requested)
    if (!pending.length) return
    let active = true
    const refresh = async () => {
      const updates = await Promise.all(pending.map(async trip => {
        try {
          const booking = await api<Booking>(`/bookings/${trip.booking.id}`, { headers: { 'X-Booking-Key': trip.booking.idempotencyKey } })
          return { ...trip, booking, requested: booking.bookingStatus === 'PENDING' ? trip.requested : undefined }
        } catch { return trip }
      }))
      if (active) setTrips(current => current.map(t => updates.find(u => u.booking.id === t.booking.id && !u.preview && t.requested === u.requested)
        || updates.find(u => u.booking.id === t.booking.id && !t.preview && t.requested && u.booking.bookingStatus !== 'PENDING') || t))
    }
    const timer = window.setInterval(refresh, 1500)
    return () => { active = false; window.clearInterval(timer) }
  }, [trips])
  function navigate(next: View) {
    if (next === 'explore' && view !== 'explore') void resetSearch()
    setView(next); setCategory('All stays'); window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  function toggleSaved(id: number) {
    setSaved(old => old.includes(id) ? old.filter(x => x !== id) : [...old, id])
  }
  async function search(e: React.FormEvent) {
    e.preventDefault()
    if (Boolean(form.checkIn) !== Boolean(form.checkOut) || (form.checkIn && (form.checkIn < localDate() || form.checkOut <= form.checkIn))) {
      setNotice('Choose both dates, with check-out after check-in.'); return
    }
    const sequence = ++searchSequence.current
    setSearching(true)
    try {
      if (mode === 'live') {
        const params = new URLSearchParams()
        if (form.location.trim()) params.set('location', form.location.trim())
        if (form.checkIn) { params.set('checkIn', form.checkIn); params.set('checkOut', form.checkOut) }
        params.set('guests', form.guests)
        const data = await api<Listing[]>('/listings?' + params)
        if (sequence !== searchSequence.current) return
        setListings(data)
      }
      setApplied({ ...form }); setView('explore'); setCategory('All stays')
      window.setTimeout(() => document.getElementById('collection')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50)
    } catch (err) { setNotice(err instanceof Error ? err.message : 'Search failed.') }
    finally { if (sequence === searchSequence.current) setSearching(false) }
  }
  async function resetSearch() {
    setForm(emptySearch); setApplied(emptySearch); setCategory('All stays')
    if (mode === 'live') {
      try { setListings(await api<Listing[]>('/listings')) } catch { setNotice('Could not refresh listings.') }
    } else setListings(previewCatalog)
  }
  function onBook(trip: Trip) {
    setTrips(old => [trip, ...old]); setSelected(null); navigate('trips')
    setNotice(trip.preview ? 'Preview booking created.' : 'Booking created. Confirm it from My trips.')
  }
  async function changeTrip(trip: Trip, status: 'CONFIRMED' | 'CANCELLED') {
    setBusyTrip(trip.booking.id)
    try {
      if (trip.preview) {
        setTrips(old => old.map(t => t === trip ? { ...t, booking: { ...t.booking, bookingStatus: status } } : t))
        setNotice(`Preview booking ${status.toLowerCase()}.`)
      } else {
        const booking = await api<Booking>('/bookings', { method: 'PUT', body: JSON.stringify({
          id: trip.booking.id, idempotencyKey: trip.booking.idempotencyKey, bookingStatus: status,
        }) })
        setTrips(old => old.map(t => t === trip ? { ...t, booking, requested: status } : t))
        setNotice('Request submitted. The saga will update your trip shortly.')
      }
    } catch (err) { setNotice(err instanceof Error ? err.message : 'Could not update booking.') }
    finally { setBusyTrip(null) }
  }
  async function openHost() {
    if (mode === 'live') {
      try { setHostListings(await api<Listing[]>('/host/listings')) }
      catch { setNotice('Could not load the host catalog.'); return }
    } else setHostListings(previewCatalog)
    navigate('host')
  }
  async function saveHost(fields: HostFields) {
    const editing = hostEditor !== 'new' && hostEditor !== null ? hostEditor : null
    let updated: Listing
    if (mode === 'live') {
      updated = await api<Listing>('/host/listings' + (editing ? `/${editing.id}` : ''), {
        method: editing ? 'PUT' : 'POST', body: JSON.stringify(fields),
      })
    } else updated = { ...fields, id: editing?.id || Date.now() }
    const replace = (items: Listing[]) => editing
      ? items.map(item => item.id === editing.id ? updated : item) : [...items, updated]
    setHostListings(replace)
    setListings(replace)
    if (mode === 'preview') setPreviewCatalog(replace)
    setHostEditor(null); setNotice(editing ? 'Stay updated.' : 'New stay added to the collection.')
  }
  const visible = useMemo(() => {
    let result = listings
    if (view === 'saved') {
      // Saved IDs may have been filtered out by a search. The full catalog is refreshed when leaving search.
      result = result.filter(l => saved.includes(l.id))
    }
    if (mode === 'preview' && view === 'explore') {
      const q = applied.location.trim().toLowerCase()
      result = result.filter(l => (!q || l.location.toLowerCase().includes(q)) && (l.maxGuests ?? Infinity) >= Number(applied.guests))
      if (applied.checkIn) result = result.filter(l => !trips.some(t => t.preview && t.listing.id === l.id && t.booking.bookingStatus !== 'CANCELLED'
        && t.booking.checkInDate < applied.checkOut && t.booking.checkOutDate > applied.checkIn))
    }
    if (category !== 'All stays') result = result.filter(l => l.category === category)
    return result
  }, [listings, view, saved, category, mode, applied, trips])
  async function openSaved() {
    if (mode === 'live') {
      try { setListings(await api<Listing[]>('/listings')) } catch { setNotice('Could not refresh saved stays.') }
    } else setListings(previewCatalog)
    navigate('saved')
  }
  return <>
    <header className="topbar">
      <div className="nav-inner">
        <button className="brand-button" onClick={() => navigate('explore')} aria-label="Roamora home"><Brand /></button>
        <nav aria-label="Main navigation">
          <button aria-label="Explore" className={view === 'explore' ? 'active' : ''} onClick={() => navigate('explore')}><Compass size={17} /> <span>Explore</span></button>
          <button aria-label="Saved" className={view === 'saved' ? 'active' : ''} onClick={openSaved}><Heart size={17} /> <span>Saved</span>{saved.length > 0 && <b className="nav-count">{saved.length}</b>}</button>
          <button aria-label="My trips" className={view === 'trips' ? 'active' : ''} onClick={() => navigate('trips')}><Luggage size={17} /> <span>My trips</span></button>
          {hostEnabled && <button aria-label="Host studio" className={view === 'host' ? 'active' : ''} onClick={openHost}><LayoutDashboard size={17} /> <span>Host studio</span></button>}
        </nav>
        <div className="guest-pill"><span className="guest-avatar"><Users size={15} /></span><span>{mode === 'preview' ? 'Preview mode' : 'Guest space'}</span></div>
      </div>
    </header>
    <main className="page-shell">
      {import.meta.env.VITE_EPHEMERAL_DEMO === 'true' && <p className="demo-disclaimer" role="note">
        Public demo · Bookings are temporary and may disappear when the free server sleeps or restarts.
        {mode === 'loading' && ' Connecting to the server can take several minutes.'}
      </p>}
      {view === 'explore' && <section className="hero">
        <div className="hero-background" style={{ backgroundImage: `linear-gradient(90deg, rgba(16, 39, 35, .82) 0%, rgba(20, 43, 38, .50) 39%, rgba(20, 43, 38, .05) 76%), url("${heroSlides[heroSlide].image}")` }} />
        <div className="hero-copy">
          <div className="hero-kicker"><Sparkles size={14} /> THE ROAMORA COLLECTION</div>
          <h1>Stay somewhere <em>extraordinary.</em></h1>
          <p>Discover design-led homes for your next escape.</p>
        </div>
        <div className="hero-feature">
          <div className="feature-pin"><MapPin size={17} /></div>
          <div className="feature-copy"><span>{heroSlides[heroSlide].title}</span><strong>{heroSlides[heroSlide].location}</strong></div>
          <div className="slide-controls" aria-label="Featured destinations">
            {heroSlides.map((slide, index) => <button key={slide.title} className={index === heroSlide ? 'current' : ''}
              aria-label={`Show ${slide.title}`} aria-pressed={index === heroSlide} onClick={() => setHeroSlide(index)} />)}
          </div>
        </div>
        <form className="search-panel" onSubmit={search}>
          <label className="search-field destination"><span className="field-icon"><MapPin size={19} /></span><span><b>Destination</b>
            <input placeholder="City or region" value={form.location} onChange={e => setForm({ ...form, location: e.target.value })} /></span></label>
          <label className="search-field"><span className="field-icon"><CalendarDays size={19} /></span><span><b>Check in</b>
            <input aria-label="Check in" type="date" min={localDate()} value={form.checkIn} onChange={e => setForm({ ...form, checkIn: e.target.value })} /></span></label>
          <label className="search-field"><span className="field-icon"><CalendarDays size={19} /></span><span><b>Check out</b>
            <input aria-label="Check out" type="date" min={form.checkIn || localDate()} value={form.checkOut} onChange={e => setForm({ ...form, checkOut: e.target.value })} /></span></label>
          <label className="search-field guest-field"><span className="field-icon"><Users size={19} /></span><span><b>Guests</b>
            <select value={form.guests} onChange={e => setForm({ ...form, guests: e.target.value })}>{Array.from({ length: 12 }, (_, i) => <option key={i} value={i + 1}>{i + 1} guest{i ? 's' : ''}</option>)}</select></span></label>
          <button className="primary search-button" disabled={searching}><Search size={18} /> {searching ? 'Searching' : 'Search'}</button>
        </form>
      </section>}
      {view === 'host' ? <section className="collection secondary-view">
        <div className="section-top"><div><div className="eyebrow"><span className="eyebrow-line" /> DEMO HOST WORKSPACE</div>
          <h2>Host studio</h2><p>Manage the stays in your collection.</p></div>
          <button className="primary" onClick={() => setHostEditor('new')}><Plus size={18} /> Add a stay</button>
        </div>
        <div className="trip-list">{hostListings.map(listing => <article className="trip-card" key={listing.id}>
          <img src={photoFor(listing)} alt="" /><div className="trip-info">
            <span className="status status-confirmed">LISTED</span><h3>{listing.name}</h3>
            <p><MapPin size={15} /> {listing.location}</p><strong>{money(listing.pricePerNight)} / night</strong>
          </div><button className="outline" onClick={() => setHostEditor(listing)}><Pencil size={16} /> Edit stay</button>
        </article>)}</div>
      </section> : view !== 'trips' ? <section id="collection" className={`collection ${view === 'saved' ? 'secondary-view' : ''}`}>
        <div className="section-top">
          <div><div className="eyebrow"><span className="eyebrow-line" /> {view === 'saved' ? 'YOUR COLLECTION' : 'THE ROAMORA EDIT'}</div>
            <h2>{view === 'saved' ? 'Saved stays' : 'Explore stays'}</h2>
            <p>{view === 'saved' ? 'Your favorite places, all in one spot.' : 'Handpicked places with a little extra character.'}</p></div>
          <div className="category-list" aria-label="Filter by stay type">
            {categories.map(({ name, icon: Icon }) => <button key={name} className={category === name ? 'selected' : ''} onClick={() => setCategory(name)}><Icon size={16} /> {name}</button>)}
          </div>
        </div>
        {(applied.location || applied.checkIn || applied.guests !== '1') && view === 'explore' && <div className="filter-summary">
          <span>Showing search results{applied.location ? ` for “${applied.location}”` : ''}{applied.checkIn ? ` · ${dateLabel(applied.checkIn)} – ${dateLabel(applied.checkOut)}` : ''} · {applied.guests} guest(s)</span>
          <button onClick={resetSearch}>Clear search <X size={14} /></button></div>}
        {visible.length ? <div className="card-grid">{visible.map(listing => <StayCard key={listing.id} listing={listing}
          saved={saved.includes(listing.id)} onSave={() => toggleSaved(listing.id)} onView={() => setSelected(listing)} />)}</div>
          : <div className="empty-state"><House size={28} /><h3>{view === 'saved' ? 'No saved stays yet' : 'No stays found'}</h3>
            <p>{view === 'saved' ? 'Save a stay using the heart on its card.' : 'Try another destination, date range or category.'}</p>
            <button className="text-button" onClick={() => { void resetSearch(); navigate('explore') }}>Explore all stays <ArrowRight size={16} /></button></div>}
      </section> : <section className="collection secondary-view">
        <div className="eyebrow"><span className="eyebrow-line" /> YOUR TRAVEL SPACE</div>
        <h2>My trips</h2><p className="section-description">Manage the bookings created on this device.</p>
        {trips.length ? <div className="trip-list">{trips.map(trip => <article className="trip-card" key={`${trip.preview}-${trip.booking.id}`}>
          <img src={photoFor(trip.listing)} alt="" /><div className="trip-info"><span className={`status status-${trip.booking.bookingStatus.toLowerCase()}`}>{trip.requested ? 'Updating…' : trip.booking.bookingStatus}</span>
            <h3>{trip.listing.name}</h3><p><MapPin size={15} /> {trip.listing.location}</p><p><CalendarDays size={15} /> {dateLabel(trip.booking.checkInDate)} – {dateLabel(trip.booking.checkOutDate)}</p>
            <strong>{money(trip.booking.totalPrice)}</strong></div>
          {trip.booking.bookingStatus === 'PENDING' && <div className="trip-actions">
            <button className="primary" disabled={busyTrip === trip.booking.id || !!trip.requested} onClick={() => void changeTrip(trip, 'CONFIRMED')}><Check size={16} /> Confirm</button>
            <button className="outline" disabled={busyTrip === trip.booking.id || !!trip.requested} onClick={() => void changeTrip(trip, 'CANCELLED')}>Cancel</button></div>}
        </article>)}</div> : <div className="empty-state"><Luggage size={28} /><h3>Your travel journal starts here</h3><p>Book a stay and it will appear in My trips.</p><button className="text-button" onClick={() => navigate('explore')}>Explore stays <ArrowRight size={16} /></button></div>}
      </section>}
      <footer><Brand /><span className="connection"><i className={mode === 'live' ? 'live' : ''} />{mode === 'live' ? 'Connected to booking API' : mode === 'loading' ? 'Connecting…' : 'Interactive preview · local demo'}</span></footer>
    </main>
    {hostEditor && <HostEditor listing={hostEditor === 'new' ? null : hostEditor} onClose={() => setHostEditor(null)} onSave={saveHost} />}
    {selected && <BookingDialog listing={selected} search={applied} guestId={guestId} preview={mode !== 'live'} onClose={() => setSelected(null)} onBook={onBook} />}
    {notice && <div className="toast" role="status">{notice}<button onClick={() => setNotice('')} aria-label="Dismiss message"><X size={16} /></button></div>}
  </>
}

createRoot(document.getElementById('root')!).render(<React.StrictMode><App /></React.StrictMode>)
