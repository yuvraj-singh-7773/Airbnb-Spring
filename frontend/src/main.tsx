import React, { useEffect, useMemo, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ArrowRight, ArrowUpRight, CalendarDays, Check, Heart, House, LayoutDashboard, Luggage,
  MapPin, Pencil, Plus, Sparkles, Users, X, Star, Waves, Landmark, Castle, Building2,
  Trees, Mountain, Wheat, Palmtree, Sun, LayoutGrid,
} from 'lucide-react'
import { Brand, HavenlyHeader, type Discovery, type Layout, type AccountView } from './HavenlyHeader'
import { SearchWidget, type SearchValues } from './SearchWidget'
import { DiscoveryCollections } from './DiscoveryCollections'
import santorini from './assets/santorini.webp'
import alpine from './assets/alpine.webp'
import pool from './assets/pool-villa.webp'
import garden from './assets/garden.webp'
import resort from './assets/resort.webp'
import interior from './assets/interior.webp'
import coastalHouse from './assets/coastal-house.webp'
import hotel from './assets/hotel.webp'
import villaView from './assets/villa-view.webp'
import lodge from './assets/lodge.webp'
import './styles.css'

type Listing = {
  id: number; name: string; location: string; description: string; pricePerNight: number
  category: string | null; imageKey: string | null; maxGuests: number | null
  rating?: number | null; badge?: string | null; petsAllowed?: boolean | null
}
type BookingStatus = 'PENDING' | 'CONFIRMED' | 'CANCELLED'
type Booking = {
  id: number; airbnbId: number; userId: number; totalPrice: number; idempotencyKey: string
  bookingStatus: BookingStatus; checkInDate: string; checkOutDate: string
}
type Trip = { booking: Booking; listing: Listing; preview: boolean; requested?: 'CONFIRMED' | 'CANCELLED' }
type View = 'explore' | 'saved' | 'trips' | 'host'
type HostFields = { name: string; location: string; description: string; pricePerNight: number; maxGuests: number; category: string; imageKey: string }

const photos: Record<string, string> = {
  coast: santorini, cabin: alpine, desert: garden, santorini, 'pool-villa': pool, garden,
  resort, interior, 'coastal-house': coastalHouse, hotel, 'villa-view': villaView, lodge, alpine,
}
const demoListings: Listing[] = [
  { id: 1, name: 'Oia Cliffside Terrace', location: 'Santorini, Greece', description: 'A whitewashed terrace overlooking the Aegean.', pricePerNight: 420, category: 'Coastal', imageKey: 'santorini', maxGuests: 4, rating: 4.96, badge: 'Guest Favorite' },
  { id: 2, name: 'Azure Courtyard Villa', location: 'Paphos, Cyprus', description: 'A light-filled pool villa with shaded outdoor dining.', pricePerNight: 238, category: 'Coastal', imageKey: 'pool-villa', maxGuests: 6, rating: 4.91, badge: 'Architectural', petsAllowed: true },
  { id: 3, name: 'Casa do Farol', location: 'Algarve, Portugal', description: 'A contemporary coastal hideaway with a sun terrace.', pricePerNight: 186, category: 'Coastal', imageKey: 'coastal-house', maxGuests: 4, rating: 4.89, badge: 'Guest Favorite', petsAllowed: true },
  { id: 4, name: 'Aegean Garden House', location: 'Paros, Greece', description: 'A secluded residence with a pool and breezy courtyard.', pricePerNight: 212, category: 'Coastal', imageKey: 'garden', maxGuests: 4, rating: 4.93, badge: 'Guest Favorite' },
  { id: 5, name: 'Atlas Courtyard Riad', location: 'Marrakesh, Morocco', description: 'An intimate courtyard retreat with a shaded lounge.', pricePerNight: 128, category: 'Historic Riads', imageKey: 'interior', maxGuests: 4, rating: 4.88, badge: 'Guest Favorite' },
  { id: 6, name: 'Pinewater Lodge', location: 'Tyrol, Austria', description: 'A timber lodge beside still water.', pricePerNight: 164, category: 'Cabins', imageKey: 'alpine', maxGuests: 4, rating: 4.94, badge: 'Guest Favorite', petsAllowed: true },
  { id: 7, name: 'Form House', location: 'Kyoto, Japan', description: 'A minimal design residence with natural textures.', pricePerNight: 195, category: 'Design Icons', imageKey: 'villa-view', maxGuests: 2, rating: 4.95, badge: 'Architectural' },
  { id: 8, name: 'Island Palm Residence', location: 'Langkawi, Malaysia', description: 'A tropical retreat with a pool and open-air spaces.', pricePerNight: 149, category: 'Islands', imageKey: 'resort', maxGuests: 4, rating: 4.92, badge: 'Architectural' },
]
const categories = [
  { name: 'Coastal', icon: Waves }, { name: 'Design Icons', icon: Landmark }, { name: 'Historic Riads', icon: Castle },
  { name: 'Villas', icon: Building2 }, { name: 'Cabins', icon: Trees }, { name: 'Cave Homes', icon: Mountain },
  { name: 'Countryside', icon: Wheat }, { name: 'Islands', icon: Palmtree }, { name: 'All stays', icon: LayoutGrid },
  { name: 'Desert', icon: Sun },
]
const emptySearch: SearchValues = { location: '', checkIn: '', checkOut: '', guests: '2', pets: '0' }
const money = (n: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n)
const localDate = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
const dateLabel = (date: string) => date ? new Date(date + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : ''
const nightsBetween = (a: string, b: string) => a && b ? Math.max(0, Math.round((Date.parse(b) - Date.parse(a)) / 86400000)) : 0
const photoFor = (listing: Listing) => photos[listing.imageKey || ''] || santorini
function readStored<T>(key: string, fallback: T): T {
  try {
    const previousKey = key.replace(/^havenly-/, 'roamora-')
    const oldestKey = key.replace(/^havenly-/, 'stayfield-')
    return JSON.parse(localStorage.getItem(key) || localStorage.getItem(previousKey) || localStorage.getItem(oldestKey) || 'null') ?? fallback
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
    category: listing?.category || 'Coastal', imageKey: listing?.imageKey || 'santorini',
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
    <div className="dialog-photo host-photo" style={{ backgroundImage: `url("${photos[fields.imageKey] || santorini}")` }}>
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
        {[['Coastal', 'santorini'], ['Design Icons', 'villa-view'], ['Historic Riads', 'interior'], ['Villas', 'pool-villa'], ['Cabins', 'alpine'], ['Cave Homes', 'interior'], ['Countryside', 'lodge'], ['Islands', 'resort'], ['Desert', 'desert']].map(([category, key]) =>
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
function StayCard({ listing, saved, onSave, onView, eager }: { listing: Listing; saved: boolean; onSave: () => void; onView: () => void; eager: boolean }) {
  return <article className="stay-card">
    <div className="card-image">
      <button className="image-link" onClick={onView} aria-label={`View ${listing.name}`}><img src={photoFor(listing)} alt="" loading={eager ? "eager" : "lazy"} decoding="async" /></button>
      {listing.badge && <span className="photo-tag">{listing.badge}</span>}
      <button className={`heart-button ${saved ? 'is-saved' : ''}`} onClick={onSave}
        aria-label={saved ? `Remove ${listing.name} from saved` : `Save ${listing.name}`} aria-pressed={saved}>
        <Heart size={19} fill={saved ? 'currentColor' : 'none'} /></button>
    </div>
    <div className="card-content">
      <div className="card-title-row"><h3><button onClick={onView}>{listing.name}</button></h3>
        {listing.rating != null && <span className="rating" title="Illustrative demo rating"><Star size={14} fill="currentColor" /> {listing.rating.toFixed(2)}</span>}</div>
      <div className="location"><MapPin size={14} /> {listing.location}</div>
      <div className="card-bottom"><div><strong>{money(listing.pricePerNight)}</strong><span> / night</span></div>
        <button className="text-button" onClick={onView} aria-label={`View ${listing.name} details`}><ArrowUpRight size={17} /></button></div>
    </div>
  </article>
}
function App() {
  const [previewCatalog, setPreviewCatalog] = useState<Listing[]>(() => readStored('havenly-preview-catalog', demoListings))
  const [listings, setListings] = useState<Listing[]>(previewCatalog)
  const [hostEnabled, setHostEnabled] = useState(false)
  const [guestId, setGuestId] = useState<number | null>(null)
  const [hostListings, setHostListings] = useState<Listing[]>([])
  const [hostInfo, setHostInfo] = useState(false)
  const [hostEditor, setHostEditor] = useState<Listing | 'new' | null>(null)
  const [mode, setMode] = useState<'loading' | 'live' | 'preview'>('loading')
  const [view, setView] = useState<View>('explore')
  const [discovery, setDiscovery] = useState<Discovery>('explore')
  const [layout, setLayout] = useState<Layout>(() => readStored('havenly-layout', 'C'))
  const [category, setCategory] = useState('Coastal')
  const [form, setForm] = useState<SearchValues>(emptySearch)
  const [applied, setApplied] = useState<SearchValues>(emptySearch)
  const [saved, setSaved] = useState<number[]>(() => readStored('havenly-saved', []))
  const [trips, setTrips] = useState<Trip[]>(() => readStored('havenly-trips', []))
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
  useEffect(() => { localStorage.setItem('havenly-layout', JSON.stringify(layout)) }, [layout])
  useEffect(() => { localStorage.setItem('havenly-preview-catalog', JSON.stringify(previewCatalog)) }, [previewCatalog])
  useEffect(() => { localStorage.setItem('havenly-saved', JSON.stringify(saved)) }, [saved])
  useEffect(() => { localStorage.setItem('havenly-trips', JSON.stringify(trips)) }, [trips])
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
    setView(next); setDiscovery('explore'); setCategory('Coastal'); window.scrollTo({ top: 0, behavior: 'smooth' })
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
        if (Number(form.pets) > 0) params.set('pets', 'true')
        const data = await api<Listing[]>('/listings?' + params)
        if (sequence !== searchSequence.current) return
        setListings(data)
      }
      setApplied({ ...form }); setView('explore'); setDiscovery('explore'); setCategory('All stays')
      window.setTimeout(() => document.getElementById('collection')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50)
    } catch (err) { setNotice(err instanceof Error ? err.message : 'Search failed.') }
    finally { if (sequence === searchSequence.current) setSearching(false) }
  }
  async function resetSearch() {
    setForm(emptySearch); setApplied(emptySearch); setCategory('Coastal')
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
    let result = [...listings].sort((a, b) => Number(b.rating != null) - Number(a.rating != null))
    if (view === 'saved') {
      // Saved IDs may have been filtered out by a search. The full catalog is refreshed when leaving search.
      result = result.filter(l => saved.includes(l.id))
    }
    if (mode === 'preview' && view === 'explore') {
      const q = applied.location.trim().toLowerCase()
      result = result.filter(l => (!q || l.location.toLowerCase().includes(q)) && (l.maxGuests ?? Infinity) >= Number(applied.guests) && (Number(applied.pets) === 0 || l.petsAllowed === true))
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
  function discover(next: Discovery) {
    if (next === 'explore' || next === 'unique') {
      void resetSearch()
      setView('explore'); setDiscovery(next); setCategory(next === 'unique' ? 'Design Icons' : 'Coastal')
    } else { setView('explore'); setDiscovery(next) }
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  function account(next: AccountView) {
    if (next === 'saved') void openSaved()
    else if (next === 'host') { if (hostEnabled) void openHost(); else setHostInfo(true) }
    else navigate('trips')
  }
  function chooseCollection(next: string) {
    void resetSearch(); setView('explore'); setDiscovery('explore'); setCategory(next)
    window.setTimeout(() => document.getElementById('collection')?.scrollIntoView({ behavior: 'smooth' }), 50)
  }
  return <div className={`havenly-app layout-${layout.toLowerCase()}`}>
    <HavenlyHeader discovery={view === 'explore' ? discovery : null} layout={layout} onLayout={setLayout} onDiscover={discover} onAccount={account}
      hostEnabled={hostEnabled} savedCount={saved.length} pendingCount={trips.filter(t => t.requested).length} />
    <main className="page-shell">
      {import.meta.env.VITE_EPHEMERAL_DEMO === 'true' && mode === 'loading' && <p className="demo-disclaimer" role="status">Connecting to the booking service…</p>}
      {view === 'explore' && discovery === 'explore' && <section className="hero">
        <div className="hero-copy">
          <div className="hero-kicker"><span /> THE HAVENLY COLLECTION</div>
          <h1>Discover stays<br />{" "}worth the trip<span className="accent-period">.</span></h1>
          <p>Curated boutique homes, architect-designed villas, and hidden retreats across the globe.</p>
        </div>
        <div className="hero-photo"><img src={santorini} alt="Whitewashed terraces overlooking the Aegean Sea in Santorini" fetchPriority="high" />
          <span className="hero-caption"><MapPin size={15} /> Santorini, Greece</span></div>
        <SearchWidget form={form} setForm={setForm} onSearch={search} searching={searching} today={localDate()} />
      </section>}
      {view === 'explore' && (discovery === 'experiences' || discovery === 'collections') &&
        <DiscoveryCollections kind={discovery} onChoose={chooseCollection} />}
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
      </section> : view === 'explore' && (discovery === 'experiences' || discovery === 'collections') ? null : view !== 'trips' ? <section id="collection" className={`collection ${view === 'saved' ? 'secondary-view' : ''}`}>
        <div className="section-top">
          <div><div className="eyebrow"><span className="eyebrow-line" /> {view === 'saved' ? 'YOUR COLLECTION' : discovery === 'unique' ? 'DESIGN-LED STAYS' : 'THE HAVENLY EDIT'}</div>
            <h2>{view === 'saved' ? 'Saved stays' : discovery === 'unique' ? 'Unique homes' : 'Explore stays'}</h2>
            <p>{view === 'saved' ? 'Your favorite places, all in one spot.' : 'Handpicked places with a little extra character.'}</p></div>
        </div>
        <div className="category-list" aria-label="Filter by stay type">
          {categories.map(({ name, icon: Icon }) => <button key={name} aria-pressed={category === name}
            className={category === name ? 'selected' : ''} onClick={() => setCategory(name)}><Icon size={18} /> {name}</button>)}
        </div>
        {(applied.location || applied.checkIn || applied.guests !== '2' || applied.pets !== '0') && view === 'explore' && <div className="filter-summary">
          <span>Showing search results{applied.location ? ` for “${applied.location}”` : ''}{applied.checkIn ? ` · ${dateLabel(applied.checkIn)} – ${dateLabel(applied.checkOut)}` : ''} · {applied.guests} guest(s){Number(applied.pets) > 0 ? ` · ${applied.pets} pet(s)` : ''}</span>
          <button onClick={resetSearch}>Clear search <X size={14} /></button></div>}
        {visible.length ? <div className="card-grid">{visible.map((listing, index) => <StayCard key={listing.id} listing={listing} eager={index < 4}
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
      <footer><Brand /><span className="demo-label">Fictional demo stays · Illustrative photography and ratings</span><span className="connection"><i className={mode === 'live' ? 'live' : ''} />{mode === 'live' ? 'Connected to booking API' : mode === 'loading' ? 'Connecting…' : 'Interactive preview · local demo'}</span></footer>
    </main>
    {hostInfo && <Dialog label="Become a host" onClose={() => setHostInfo(false)}>
      <div className="dialog-content"><div className="eyebrow">HAVENLY HOSTS</div><h2>Become a host</h2>
        <p className="dialog-description">Havenly’s host studio lets local demo hosts create and edit stays. Listing management is currently disabled on the public demo.</p>
        <button className="primary" onClick={() => setHostInfo(false)}>Close</button></div>
    </Dialog>}
    {hostEditor && <HostEditor listing={hostEditor === 'new' ? null : hostEditor} onClose={() => setHostEditor(null)} onSave={saveHost} />}
    {selected && <BookingDialog listing={selected} search={applied} guestId={guestId} preview={mode !== 'live'} onClose={() => setSelected(null)} onBook={onBook} />}
    {notice && <div className="toast" role="status">{notice}<button onClick={() => setNotice('')} aria-label="Dismiss message"><X size={16} /></button></div>}
  </div>
}

createRoot(document.getElementById('root')!).render(<React.StrictMode><App /></React.StrictMode>)
