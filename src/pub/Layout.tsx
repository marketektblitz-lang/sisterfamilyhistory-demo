import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { Menu, X, MapPin, Phone, Mail, Clock, CheckCircle2 } from 'lucide-react'
import { cx, isHttp, telHref } from '../lib/util'
import { update, useStore } from '../lib/store'
import { logActivity } from '../lib/calc'
import { useToast } from '../components/ui'
import { uid, today } from '../lib/util'

export const Logo = ({ light, size = 44 }: { light?: boolean; size?: number }) => (
  <span className="flex items-center gap-2.5">
    <span className={cx('flex shrink-0 items-center justify-center rounded-full', light && 'bg-white p-0.5')}><img src="./logo.png" alt="" width={size} height={size} style={{ width: size, height: size }} /></span>
    <span className={cx('font-serif text-lg font-semibold leading-tight', light && 'text-white')}>Sister Family History<span className={cx('block font-sans text-[11px] font-medium', light ? 'text-white/70' : 'text-slate2')}>Alice Coltharp Dean</span></span>
  </span>
)
const NAV = [['/', 'Home'], ['/services', 'Services'], ['/about', 'About'], ['/blog', 'Family Blog'], ['/book', 'Book'], ['/contact', 'Contact']] as const

function Newsletter() {
  const toast = useToast(); const [email, setEmail] = useState(''); const [done, setDone] = useState(false)
  const sub = (e: React.FormEvent) => { e.preventDefault(); if (!email.trim()) return
    update(s => { let c = s.contacts.find(x => x.email.toLowerCase() === email.toLowerCase()); if (!c) { c = { id: 'c' + uid(), name: email.split('@')[0], email, phone: '', city: '', relation: '', source: 'Newsletter', notes: '', createdAt: today() }; s.contacts.push(c) } c.newsletter = true; logActivity(s, 'contact', c.id, 'Subscribed to the newsletter from the website.', 'system', 'Website') })
    setDone(true); toast('Subscribed. Thank you!') }
  return done ? <p className="flex items-center gap-2 text-sm"><CheckCircle2 size={16} className="text-brand" />You’re subscribed. Thank you!</p> : (
    <form onSubmit={sub} className="flex gap-2"><input type="email" required aria-label="Email for newsletter" className="inp bg-white" placeholder="Your email" value={email} onChange={e => setEmail(e.target.value)} /><button className="btn btn-primary">Subscribe</button></form>
  )
}

export default function Layout() {
  const [open, setOpen] = useState(false); const loc = useLocation()
  useEffect(() => { setOpen(false); window.scrollTo(0, 0) }, [loc.pathname])
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <div className="bg-ink px-4 py-1.5 text-center text-xs text-white/80">Demo concept for Sister Family History, not the live website. <Link className="underline hover:text-white" to="/app">Open the back office</Link></div>
      <header className="sticky top-0 z-40 border-b border-line bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-[68px] max-w-6xl items-center justify-between px-4">
          <Link to="/" aria-label="Sister Family History home"><Logo /></Link>
          <nav className="hidden items-center gap-1 lg:flex" aria-label="Main">
            {NAV.map(([to, l]) => <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => cx('rounded-md px-3 py-2 text-sm font-semibold', isActive ? 'text-brand-dk' : 'text-ink hover:text-brand-dk')}>{l}</NavLink>)}
          </nav>
          <div className="hidden items-center gap-2 lg:flex"><Link to="/app" className="btn btn-ghost">Login</Link><Link to="/contact?topic=quote" className="btn btn-primary">Get a quote</Link></div>
          <button className="rounded p-2 lg:hidden" aria-label="Menu" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button>
        </div>
        {open && <div className="border-t border-line bg-white px-4 py-3 lg:hidden">
          {NAV.map(([to, l]) => <NavLink key={to} to={to} end={to === '/'} className="block rounded-md px-2 py-2.5 text-base font-semibold">{l}</NavLink>)}
          <div className="mt-2 flex gap-2"><Link to="/app" className="btn btn-ghost flex-1">Login</Link><Link to="/contact?topic=quote" className="btn btn-primary flex-1">Get a quote</Link></div>
        </div>}
      </header>
      <main className="flex-1"><Outlet /></main>
      <footer className="bg-ink text-white/80">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 md:grid-cols-4">
          <div className="md:col-span-2"><Logo light /><p className="mt-4 max-w-sm text-sm">Professional genealogical research and compassionate mediation to help you uncover your roots and DNA while strengthening family bonds.</p>
            <div className="mt-5 max-w-sm"><div className="mb-2 text-sm font-semibold text-white">Our Newsletter</div><p className="mb-2 text-xs">Monthly insights for family historians.</p><Newsletter /></div></div>
          <div className="text-sm"><div className="mb-3 font-semibold text-white">Explore</div><ul className="space-y-2">{[['/services', 'Services'], ['/about', 'About'], ['/blog', 'Family Blog'], ['/book', 'Book a consultation'], ['/faq', 'Questions'], ['/contact', 'Contact'], ['/intake/new', 'Family history questionnaire'], ['/privacy', 'Privacy policy']].map(([to, l]) => <li key={to}><Link className="hover:text-white" to={to}>{l}</Link></li>)}</ul></div>
          <FooterContact />
        </div>
        <div className="border-t border-white/10 py-4 text-center text-xs">© 2026 Sister Family History. All rights reserved. Demo concept.</div>
      </footer>
    </div>
  )
}

function FooterContact() {
  const b = useStore().settings.business
  return (
    <div className="space-y-3 text-sm"><div className="font-semibold text-white">Contact me</div>
      <p className="flex gap-2"><Phone size={16} className="mt-0.5 shrink-0 text-brand" /><a href={telHref(b.phone)} className="hover:text-white">{b.phone}</a></p>
      <p className="flex gap-2"><Clock size={16} className="mt-0.5 shrink-0 text-brand" />{b.hours}</p>
      <p className="flex gap-2"><MapPin size={16} className="mt-0.5 shrink-0 text-brand" />{isHttp(b.mapUrl) ? <a href={b.mapUrl} target="_blank" rel="noreferrer" className="hover:text-white">{b.address}</a> : b.address}</p>
      <p className="flex gap-2"><Mail size={16} className="mt-0.5 shrink-0 text-brand" /><Link to="/contact" className="break-all hover:text-white">{b.email}</Link></p>
    </div>
  )
}
