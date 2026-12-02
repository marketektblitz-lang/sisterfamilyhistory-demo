import { useState } from 'react'
import { Star, ExternalLink } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useStore, update } from '../lib/store'
import { Modal, useToast } from './ui'
import { cx, fmtDate, isHttp } from '../lib/util'
import { logActivity } from '../lib/calc'

export function Stars({ n, size = 16 }: { n: number; size?: number }) {
  const v = Math.round(n)
  return (
    <span className="inline-flex text-brand" aria-label={`${n} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map(i => <Star key={i} size={size} fill={i <= v ? 'currentColor' : 'none'} className={i <= v ? '' : 'text-line'} />)}
    </span>
  )
}

export function useGoogleListing() {
  const s = useStore()
  const g = s.settings.google
  const live = !!(g.connected && isHttp(g.profileUrl))
  const writeUrl = g.placeId.startsWith('ChIJ') ? `https://search.google.com/local/writereview?placeid=${encodeURIComponent(g.placeId)}` : g.profileUrl
  return { g, live, profileUrl: g.profileUrl, writeUrl }
}

export function GoogleListingModal({ title, onClose }: { title: string; onClose: () => void }) {
  return (
    <Modal title={title} onClose={onClose} footer={<button className="btn btn-primary" onClick={onClose}>OK</button>}>
      <p className="text-sm">This link will open Sister Family History’s Google Business Profile once it is connected in Settings. A public Google listing was not attached to this demo, so sample reviews are shown instead.</p>
      <p className="mt-3 text-sm text-slate2">When Alice adds her Place ID and profile URL under Settings → Integrations, “See all on Google” and “Leave a review” will go to the live listing.</p>
      <Link to="/app/settings?tab=Integrations" className="mt-4 inline-block text-sm font-semibold text-brand-dk underline" onClick={onClose}>Open Integrations settings</Link>
    </Modal>
  )
}

export function GoogleReviewButtons({ className }: { className?: string }) {
  const { live, profileUrl, writeUrl } = useGoogleListing()
  const [why, setWhy] = useState<'see' | 'leave' | null>(null)
  return (
    <div className={cx('flex flex-wrap gap-2', className)}>
      {live ? (
        <>
          <a className="btn btn-primary" href={writeUrl} target="_blank" rel="noreferrer">Leave a review <ExternalLink size={14} /></a>
          <a className="btn btn-ghost" href={profileUrl} target="_blank" rel="noreferrer">See all on Google <ExternalLink size={14} /></a>
        </>
      ) : (
        <>
          <button className="btn btn-primary" onClick={() => setWhy('leave')}>Leave a review</button>
          <button className="btn btn-ghost" onClick={() => setWhy('see')}>See all on Google</button>
        </>
      )}
      {why === 'see' && <GoogleListingModal title="See all reviews on Google" onClose={() => setWhy(null)} />}
      {why === 'leave' && <GoogleListingModal title="Leave a Google review" onClose={() => setWhy(null)} />}
    </div>
  )
}

export function GoogleReviewsSection() {
  const s = useStore()
  const g = s.settings.google
  if (!g.showOnSite) return null
  const all = s.reviews
  const shown = all.filter(r => r.rating >= g.minStars).slice(0, g.showCount)
  const avg = all.length ? all.reduce((a, r) => a + r.rating, 0) / all.length : 0
  if (shown.length === 0) return null
  return (
    <section className="mx-auto max-w-6xl px-4 py-14">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-serif text-3xl font-semibold">Google reviews</h2>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Stars n={avg} size={20} />
            <span className="text-lg font-semibold">{avg.toFixed(1)}</span>
            <span className="text-slate2">{all.length} review{all.length === 1 ? '' : 's'}</span>
          </div>
          <p className="mt-1 text-sm text-slate2">Sample reviews for this demo. A live Google Business Profile has not been connected yet; these are clearly fictional and use first names only.</p>
        </div>
        <GoogleReviewButtons />
      </div>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map(r => (
          <figure key={r.id} className="flex flex-col rounded-xl border border-line bg-white p-5">
            <Stars n={r.rating} />
            <blockquote className="mt-3 flex-1 text-sm">“{r.text}”</blockquote>
            <figcaption className="mt-3 flex items-center justify-between text-sm">
              <span className="font-semibold">{r.author}</span>
              <span className="text-slate2">{fmtDate(r.date)}</span>
            </figcaption>
            {r.fictional && <span className="mt-2 text-[11px] uppercase tracking-wide text-slate2">Sample review · demo</span>}
          </figure>
        ))}
      </div>
    </section>
  )
}

export function RequestReview({ contactId, projectId, onClose }: { contactId: string; projectId?: string; onClose: () => void }) {
  const s = useStore(); const toast = useToast(); const { live, writeUrl } = useGoogleListing()
  const c = s.contacts.find(x => x.id === contactId)
  const name = c?.name.split(' ')[0] || 'there'
  const msg = `Hi ${name},\n\nThank you for trusting Sister Family History with your family’s story. If you would like to share how the work went, a short Google review is a great help to other families.\n\n${live ? writeUrl : '(The Google review link will be added once the business profile is connected.)'}\n\nWith thanks,\nAlice Coltharp Dean\nSister Family History`
  const copy = async () => { try { await navigator.clipboard.writeText(msg); update(q => { logActivity(q, 'contact', contactId, 'Review request message copied to send to the client.', 'note', q.settings.userName); if (projectId) logActivity(q, 'project', projectId, 'Review request prepared.', 'note', q.settings.userName) }); toast('Copied') } catch { toast('Couldn’t copy. Select the message and copy it yourself.') } }
  return (
    <Modal title="Request a Google review" onClose={onClose} footer={<><button className="btn btn-ghost" onClick={onClose}>Close</button><button className="btn btn-primary" onClick={() => { copy(); onClose() }}>Copy message</button></>}>
      <p className="mb-3 text-sm text-slate2">{live ? 'A live review link is included below.' : 'A real Google listing is not connected yet, so the message explains that the review link will be added once the profile is set up. You can still copy and send this note.'}</p>
      <textarea className="inp min-h-[220px] text-sm" readOnly value={msg} />
    </Modal>
  )
}
