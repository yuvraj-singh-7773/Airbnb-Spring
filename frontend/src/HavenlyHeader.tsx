import { useEffect, useRef, useState } from 'react'
import { Bell, Globe2, LayoutDashboard, Luggage, Heart, UserRound, X } from 'lucide-react'

export type Discovery = 'explore' | 'unique' | 'experiences' | 'collections'
export type Layout = 'A' | 'C'
export type AccountView = 'saved' | 'trips' | 'host'

export function Brand() {
  return <span className="brand"><img className="brand-mark" src={`${import.meta.env.BASE_URL}havenly-mark.svg`} alt="" />
    <span className="brand-type"><strong>Havenly</strong><small>BOUTIQUE STAYS</small></span></span>
}

const links: { id: Discovery; label: string }[] = [
  { id: 'explore', label: 'Explore Stays' }, { id: 'unique', label: 'Unique Homes' },
  { id: 'experiences', label: 'Experiences' }, { id: 'collections', label: 'Curated Collections' },
]

export function HavenlyHeader({ discovery, layout, onLayout, onDiscover, onAccount, hostEnabled, savedCount, pendingCount }: {
  discovery: Discovery | null; layout: Layout; onLayout: (layout: Layout) => void
  onDiscover: (section: Discovery) => void; onAccount: (view: AccountView) => void
  hostEnabled: boolean; savedCount: number; pendingCount: number
}) {
  const [menu, setMenu] = useState<'region' | 'notifications' | 'profile' | null>(null)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    function outside(e: PointerEvent) { if (!ref.current?.contains(e.target as Node)) setMenu(null) }
    function escape(e: KeyboardEvent) { if (e.key === 'Escape') setMenu(null) }
    document.addEventListener('pointerdown', outside); document.addEventListener('keydown', escape)
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', escape) }
  }, [])
  function toggle(next: NonNullable<typeof menu>) { setMenu(menu === next ? null : next) }
  function account(next: AccountView) { setMenu(null); onAccount(next) }
  return <header className="topbar">
    <div className="nav-inner">
      <button className="brand-button" onClick={() => onDiscover('explore')} aria-label="Havenly home"><Brand /></button>
      <nav className="main-nav" aria-label="Main navigation">
        {links.map(link => <button key={link.id} className={discovery === link.id ? 'active' : ''} aria-current={discovery === link.id ? 'page' : undefined}
          onClick={() => onDiscover(link.id)}>{link.label}</button>)}
      </nav>
      <div className="preview-bar"><span>Design Preview:</span><div className="layout-switch" aria-label="Choose layout">
      <button className={layout === 'A' ? 'selected' : ''} aria-pressed={layout === 'A'} onClick={() => onLayout('A')}>A · Boutique</button>
      <button className={layout === 'C' ? 'selected' : ''} aria-pressed={layout === 'C'} onClick={() => onLayout('C')}>C · Explorer</button>
    </div></div>
      <div className="header-actions" ref={ref}>
        <button className="host-link" onClick={() => account('host')}>Become a host</button>
        <button className="icon-button" aria-label="Region and language" aria-expanded={menu === 'region'} onClick={() => toggle('region')}><Globe2 size={19} /></button>
        <button className="icon-button notification-button" aria-label="Notifications" aria-expanded={menu === 'notifications'} onClick={() => toggle('notifications')}>
          <Bell size={19} />{pendingCount > 0 && <i />}</button>
        <button className="profile-button" aria-label="Open guest profile" aria-expanded={menu === 'profile'} onClick={() => toggle('profile')}>
          <UserRound size={20} /><i /></button>
        {menu && <div className="header-popover" role="region" aria-label={menu}>
          <button className="popover-close" aria-label="Close menu" onClick={() => setMenu(null)}><X size={15} /></button>
          {menu === 'region' && <><strong>Region & language</strong><p>English · USD</p><small>Prices are displayed in US dollars.</small></>}
          {menu === 'notifications' && <><strong>Notifications</strong><p>{pendingCount ? `${pendingCount} booking update${pendingCount === 1 ? '' : 's'} pending.` : 'You have no pending booking updates.'}</p>
            <button className="menu-item" onClick={() => account('trips')}><Luggage size={16} /> View my trips</button></>}
          {menu === 'profile' && <><strong>Guest space</strong><p>Your stays on this device.</p>
            <button className="menu-item" onClick={() => account('saved')}><Heart size={16} /> Saved stays {savedCount > 0 && `(${savedCount})`}</button>
            <button className="menu-item" onClick={() => account('trips')}><Luggage size={16} /> My trips</button>
            <button className="menu-item" onClick={() => account('host')}><LayoutDashboard size={16} /> {hostEnabled ? 'Host studio' : 'Become a host'}</button></>}
        </div>}
      </div>
    </div>

  </header>
}
