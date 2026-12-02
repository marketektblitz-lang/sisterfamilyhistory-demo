import { useState } from 'react'
import { Link, useParams, useSearchParams, Navigate } from 'react-router-dom'
import { ArrowRight, Check, CheckCircle2, Clock, Dna, HeartHandshake, MapPin, Phone, Mail, Quote, ScanLine, Search, Sprout, Landmark } from 'lucide-react'
import { useStore, update } from '../lib/store'
import { BIZ, BLOG, EXPERTISE, LINES, TESTIMONIALS } from '../lib/content'
import type { Pkg } from '../lib/types'
import { unitLabel, logActivity } from '../lib/calc'
import { money, money2 } from '../lib/util'
import { Field } from '../components/ui'
import { addInquiry } from '../lib/actions'
import { TreeArt } from './Tree'
import FamilyStory, { FaqList } from './FamilyStory'
import { GoogleReviewsSection } from '../components/Reviews'
import { HOW_STEPS } from '../lib/demo'

const ICONS = [Search, HeartHandshake, Sprout, ScanLine, Landmark]
const priceText = (p: Pkg) => p.unit === 'flat' ? money(p.price) : `${p.price < 10 ? money2(p.price) : money(p.price)} ${unitLabel(p.unit).replace('per ', '/ ')}`

function PkgCard({ p }: { p: Pkg }) {
  return (
    <div className={`flex flex-col rounded-2xl border bg-white p-5 ${p.featured ? 'border-brand ring-2 ring-brand/30' : 'border-line'}`}>
      {p.featured && <span className="mb-2 w-fit rounded-full bg-brand px-2.5 py-0.5 text-xs font-bold text-ink">Most popular</span>}
      <h3 className="font-serif text-lg font-semibold">{p.name}</h3>
      <div className="mt-1 font-serif text-2xl font-semibold text-brand-dk">{priceText(p)}</div>
      <p className="mt-2 text-sm text-slate2">{p.desc}</p>
      {p.includes.length > 0 && <ul className="mt-3 space-y-1.5 text-sm">{p.includes.map(i => <li key={i} className="flex gap-2"><Check size={15} className="mt-0.5 shrink-0 text-brand-dk" />{i}</li>)}</ul>}
      <Link to={`/contact?topic=quote&pkg=${p.id}`} className={`btn mt-auto ${p.featured ? 'btn-primary' : 'btn-ghost'} mt-5`}>Request a quote</Link>
    </div>
  )
}


function bizCards(s: ReturnType<typeof useStore>) {
  const b = s.settings.business
  return [
    [Phone, b.phone, b.hours, 'tel:' + b.phone.replace(/\D/g, '')],
    [MapPin, 'United States of America', b.address, b.mapUrl],
    [Mail, b.email, 'Contact me every time!', '/contact'],
  ] as const
}

export function Home() {
  const s = useStore()
  const from = (slug: string) => Math.min(...s.settings.catalog.filter(p => p.line === slug && p.active && p.unit !== 'hour' && p.unit !== 'item').map(p => p.price))
  return (
    <div>
      <section className="border-b border-line bg-gradient-to-b from-brand-lt/60 to-white">
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-12 md:grid-cols-2 md:py-20">
          <div>
            <div className="mb-3 inline-block rounded-full bg-brand-lt px-3 py-1 text-sm font-semibold text-brand-dk">I am Alice Coltharp Dean</div>
            <h1 className="font-serif text-4xl font-semibold leading-tight sm:text-5xl">Rooted in Family, Guided by Compassion</h1>
            <p className="mt-4 max-w-xl text-lg text-slate2">At Sister Family History, we combine professional genealogical research with compassionate mediation services to help you uncover your roots and DNA while strengthening family bonds. We help you get started or research for you.</p>
            <div className="mt-6 flex flex-wrap gap-3"><Link to="/contact?topic=quote" className="btn btn-primary px-6 py-3 text-base">Get a quote <ArrowRight size={16} /></Link><Link to="/services" className="btn btn-ghost px-6 py-3 text-base">See services</Link></div>
            <p className="mt-4 text-sm text-slate2">Already have names and dates? <Link className="font-semibold text-brand-dk underline" to="/intake/new">Fill in the family history questionnaire</Link>. Every question is optional.</p>
          </div>
          <TreeArt className="mx-auto w-full max-w-md" />
        </div>
      </section>
      <section className="mx-auto max-w-6xl px-4 py-14">
        <h2 className="font-serif text-3xl font-semibold">Our Services</h2>
        <p className="mt-2 max-w-2xl text-slate2">We offer a range of services designed to make your family history journey seamless and enriching.</p>
        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {LINES.slice(0, 3).map((l, i) => { const I = ICONS[i]; return (
            <Link key={l.slug} to={`/services/${l.slug}`} className="group rounded-2xl border border-line bg-white p-6 transition hover:border-brand hover:shadow-md">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-lt text-brand-dk"><I size={22} /></span>
              <h3 className="mt-4 font-serif text-xl font-semibold">{l.name}</h3><p className="mt-2 text-sm text-slate2">{l.short}</p>
              <div className="mt-4 flex items-center justify-between text-sm font-semibold"><span>From {money(from(l.slug))}</span><span className="flex items-center gap-1 text-brand-dk group-hover:gap-2">Details <ArrowRight size={14} /></span></div>
            </Link>) })}
        </div>
      </section>
      <section className="bg-mist">
        <div className="mx-auto max-w-6xl px-4 py-14">
          <h2 className="font-serif text-3xl font-semibold">Our Expertise</h2><p className="mt-2 text-slate2">Discover why families trust us with their heritage. Here are key aspects of our expertise:</p>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{EXPERTISE.map(([t, sub, body], i) => { const I = ICONS[i]; return (
            <div key={t} className="rounded-xl bg-white p-5"><I size={20} className="text-brand-dk" /><div className="mt-2 font-serif text-lg font-semibold">{t}</div><div className="text-sm font-semibold text-brand-dk">{sub}</div><p className="mt-1 text-sm text-slate2">{body}</p></div>) })}</div>
        </div>
      </section>
      <section className="mx-auto max-w-6xl px-4 py-14">
        <h2 className="font-serif text-3xl font-semibold">How it works</h2>
        <p className="mt-2 max-w-2xl text-slate2">A clear path from the first conversation to a documented report. You can start with a booking, a message, or the questionnaire—whichever feels easiest.</p>
        <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">{HOW_STEPS.map((s, i) => (
          <li key={s.t} className="rounded-xl border border-line p-5"><span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand font-bold text-ink">{i + 1}</span><div className="mt-3 font-serif text-lg font-semibold">{s.t}</div><p className="mt-1 text-sm text-slate2">{s.b}</p></li>))}</ol>
        <div className="mt-6 flex flex-wrap gap-2"><Link to="/book" className="btn btn-primary">Book a consultation</Link><Link to="/intake/new" className="btn btn-ghost">Fill in the questionnaire</Link></div>
      </section>
      <section className="bg-mist"><div className="mx-auto max-w-6xl px-4 py-14">
        <h2 className="font-serif text-3xl font-semibold">Testimonials</h2><p className="mt-2 text-slate2">Real stories from families who’ve discovered their roots and strengthened their bonds through our services.</p>
        <div className="mt-8 grid gap-4 md:grid-cols-3">{TESTIMONIALS.slice(0, 3).map(([q, n]) => <figure key={n} className="rounded-xl bg-white p-5"><Quote size={20} className="text-brand" /><blockquote className="mt-2 text-sm">“{q}”</blockquote><figcaption className="mt-3 text-sm font-semibold">{n}</figcaption></figure>)}</div>
      </div></section>
      <GoogleReviewsSection />
      <FamilyStory />
      <section className="mx-auto max-w-6xl px-4 py-14">
        <h2 className="font-serif text-3xl font-semibold">Questions families often ask</h2>
        <p className="mt-2 mb-6 max-w-2xl text-slate2">Short answers to the practical questions. If yours is not here, send a message or book a consultation.</p>
        <FaqList />
      </section>
      <section className="mx-auto max-w-6xl px-4 py-14"><div className="rounded-2xl bg-brand-lt p-8 text-center sm:p-12">
        <h2 className="font-serif text-3xl font-semibold">Ready to discover your family’s story?</h2><p className="mx-auto mt-2 max-w-xl text-slate2">Book a consultation or send a message and take the first step toward uncovering your family’s legacy.</p>
        <div className="mt-5 flex flex-wrap justify-center gap-3"><Link to="/book" className="btn btn-primary px-6 py-3 text-base">Book a consultation</Link><Link to="/contact" className="btn btn-ghost px-6 py-3 text-base">Contact Us</Link></div></div></section>
    </div>
  )
}

const PageHead = ({ title, sub }: { title: string; sub?: string }) => <section className="border-b border-line bg-brand-lt/50"><div className="mx-auto max-w-6xl px-4 py-12"><h1 className="font-serif text-4xl font-semibold">{title}</h1>{sub && <p className="mt-2 max-w-2xl text-lg text-slate2">{sub}</p>}</div></section>

export function Services() {
  const s = useStore()
  return (
    <div><PageHead title="Services" sub="We guide families through their ancestral journey, creating connections that span generations." />
      <div className="mx-auto max-w-6xl space-y-14 px-4 py-12">
        {LINES.map(l => <section key={l.slug} id={l.slug}><div className="mb-4 flex flex-wrap items-end justify-between gap-2"><div><h2 className="font-serif text-2xl font-semibold">{l.name}</h2><p className="mt-1 max-w-2xl text-slate2">{l.short}</p></div><Link className="text-sm font-semibold text-brand-dk underline" to={`/services/${l.slug}`}>Learn more</Link></div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{s.settings.catalog.filter(p => p.line === l.slug && p.active).map(p => <PkgCard key={p.id} p={p} />)}</div></section>)}
        <section className="rounded-2xl bg-mist p-6 sm:p-8"><h2 className="font-serif text-2xl font-semibold">How pricing works</h2>
          <div className="mt-4 grid gap-5 text-sm md:grid-cols-3">
            <div><b>Flat-fee projects</b><p className="mt-1 text-slate2">Well-defined work such as a documented family tree has one fixed fee, so you know the cost before we start.</p></div>
            <div><b>Hours and retainers</b><p className="mt-1 text-slate2">Open-ended research is billed by the hour against a retainer paid up front. You approve the hours, and I tell you before we reach them.</p></div>
            <div><b>Expenses</b><p className="mt-1 text-slate2">Record copies, postage and travel are billed at cost and approved in advance. Prices shown are starting rates; every project begins with a conversation.</p></div></div></section>
      </div></div>
  )
}
export function ServiceDetail() {
  const { slug } = useParams(); const s = useStore(); const l = LINES.find(x => x.slug === slug)
  if (!l) return <Navigate to="/services" replace />
  return (
    <div><PageHead title={l.name} sub={l.short} />
      <div className="mx-auto max-w-6xl px-4 py-12">
        <div className="grid gap-8 md:grid-cols-3"><div className="md:col-span-2"><h2 className="font-serif text-2xl font-semibold">{l.tag}</h2><p className="mt-3 text-slate2">{l.long}</p></div>
          <div className="rounded-xl bg-brand-lt p-5 text-sm"><b>Not sure where to begin?</b><p className="mt-1">Book a consultation and I will help you choose the right project.</p><Link to="/contact?topic=quote" className="btn btn-primary mt-3 w-full">Get a quote</Link></div></div>
        <h2 className="mb-4 mt-10 font-serif text-2xl font-semibold">Packages and prices</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{s.settings.catalog.filter(p => p.line === l.slug && p.active).map(p => <PkgCard key={p.id} p={p} />)}</div>
        <div className="mt-10 flex flex-wrap gap-2">{LINES.filter(x => x.slug !== l.slug).map(x => <Link key={x.slug} to={`/services/${x.slug}`} className="btn btn-ghost btn-sm">{x.name}</Link>)}</div>
      </div></div>
  )
}
export function About() {
  return (
    <div><PageHead title="About" sub="Rooted in Family Values" />
      <div className="mx-auto max-w-6xl space-y-12 px-4 py-12">
        <div className="grid items-center gap-8 md:grid-cols-5"><div className="space-y-4 md:col-span-3"><p>At Sister Family History, our work begins with a deep respect for the bonds of family. We know that every story matters and that exploring these stories creates stronger ties and mutual understanding.</p><p className="text-slate2">Our team combines professionalism with empathy, ensuring your family’s journey into its past is as meaningful as it is accurate. We’re passionate about helping families uncover their histories while fostering resilience and connection.</p><p className="font-serif text-xl font-semibold text-brand-dk">Lets help you discover your family's story.</p><Link to="/contact" className="btn btn-primary">{BIZ.email}</Link></div>
          <div className="flex justify-center md:col-span-2"><img src="./logo.png" alt="Sister Family History logo" className="w-56 rounded-full border border-line p-2" /></div></div>
        <div className="grid gap-8 md:grid-cols-2"><div className="rounded-xl border border-line p-6"><h2 className="font-serif text-2xl font-semibold">Guided by Expertise</h2><p className="mt-3 text-slate2">We understand the personal nature of genealogy and approach each project with sensitivity. Whether uncovering surprising connections or addressing complex family dynamics, we’re here to help you navigate these discoveries.</p><p className="mt-3 text-slate2">Through thorough research and compassionate mediation, we bridge the gap between past and present, fostering unity across generations.</p></div>
          <div className="rounded-xl border border-line p-6"><h2 className="font-serif text-2xl font-semibold">Our Expertise</h2><p className="mt-3 text-slate2">At Sister Family History, we bring together decades of experience in genealogical research and family mediation. Our approach follows the Genealogy Standards set by the Board for Certification of Genealogists, ensuring that every discovery is documented and verified.</p>
            <ul className="mt-3 grid gap-1.5 text-sm sm:grid-cols-2">{['Successful Family Tree Reconstructions', 'Document Authentication', 'Client Satisfaction', 'Successful Mediation Cases'].map(x => <li key={x} className="flex gap-2"><Check size={15} className="mt-0.5 text-brand-dk" />{x}</li>)}</ul></div></div>
        <div><h2 className="font-serif text-3xl font-semibold">Testimonials</h2><p className="mt-2 text-slate2">Real stories from families who’ve discovered their roots and strengthened their bonds through our services.</p>
          <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">{TESTIMONIALS.map(([q, n]) => <figure key={n} className="rounded-xl bg-mist p-5"><blockquote className="text-sm">“{q}”</blockquote><figcaption className="mt-3 text-sm font-semibold">{n}</figcaption></figure>)}</div></div>
      </div></div>
  )
}
export function Blog() {
  return (
    <div><PageHead title="Family Blog" sub="Sharing insights, discoveries, and guidance from our genealogical research journey." />
      <div className="mx-auto grid max-w-6xl gap-5 px-4 py-12 md:grid-cols-3">{BLOG.map(b => <Link key={b.id} to={`/blog/${b.id}`} className="rounded-xl border border-line p-5 transition hover:border-brand hover:shadow-md"><div className="text-xs text-slate2">{b.date} · {b.read} read</div><h2 className="mt-1 font-serif text-xl font-semibold">{b.title}</h2><p className="mt-2 line-clamp-3 text-sm text-slate2">{b.body[0]}</p><span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-brand-dk">Read more <ArrowRight size={14} /></span></Link>)}</div></div>
  )
}
export function BlogPost() {
  const { id } = useParams(); const b = BLOG.find(x => x.id === id)
  if (!b) return <Navigate to="/blog" replace />
  return <div><PageHead title={b.title} sub={`${b.date} · ${b.read} read`} /><article className="mx-auto max-w-2xl space-y-4 px-4 py-12">{b.body.map((p, i) => <p key={i}>{p}</p>)}<div className="rounded-xl bg-brand-lt p-5"><b>Ready to start your own family history?</b><div className="mt-3 flex flex-wrap gap-2"><Link className="btn btn-primary" to="/contact">Contact me</Link><Link className="btn btn-ghost" to="/blog">More posts</Link></div></div></article></div>
}
const TOPICS = ['Get a quote', 'Genealogy research', 'Family tree support', 'Family history mediation / DNA surprise', 'Photo and document preservation', 'On-site record retrieval', 'Send a testimonial', 'Something else']
export function Contact() {
  const [sp] = useSearchParams(); const s = useStore()
  const pkg = s.settings.catalog.find(p => p.id === sp.get('pkg'))
  const [f, setF] = useState({ name: '', email: '', phone: '', topic: sp.get('topic') === 'quote' ? 'Get a quote' : TOPICS[1], message: pkg ? `I would like a quote for: ${pkg.name}.` : '' })
  const [res, setRes] = useState<{ intakeId: string } | null>(null)
  const [err, setErr] = useState('')
  const submit = (e: React.FormEvent) => { e.preventDefault(); setErr(''); if (!f.name.trim()) { setErr('Please enter your name.'); return } if (!f.email.trim()) { setErr('Please enter your email.'); return } let r = { intakeId: '' }; update(q => { const x = addInquiry(q, { name: f.name.trim(), email: f.email.trim(), phone: f.phone.trim(), message: f.message || '(no message)', topic: f.topic, source: 'Website contact form', line: pkg?.line }); r = { intakeId: x.intakeId }
    if (/testimonial/i.test(f.topic)) { const l = q.leads[0]; l.stage = 'Lost'; l.title = 'Testimonial from website'; logActivity(q, 'contact', x.contactId, 'Testimonial received: ' + f.message.slice(0, 100), 'note', 'Website') } }); setRes(r) }
  return (
    <div><PageHead title="Contact" sub="Ready to explore your family’s past? Whether you’re starting your genealogical journey, need research assistance, or seeking mediation support, we’re here to help." />
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 md:grid-cols-5">
        <div className="space-y-4 md:col-span-2">
          {bizCards(s).map(([I, a, b, href]: any) => <div key={String(a)} className="flex gap-3 rounded-xl border border-line p-4"><I size={20} className="mt-0.5 shrink-0 text-brand-dk" /><div><div className="font-semibold">{href && String(href).startsWith('http') ? <a href={href} target="_blank" rel="noreferrer" className="hover:underline">{a}</a> : href && String(href).startsWith('tel:') ? <a href={href} className="hover:underline">{a}</a> : a}</div><div className="text-sm text-slate2">{b}</div>{href && String(href).startsWith('http') && <a href={href} target="_blank" rel="noreferrer" className="mt-1 inline-block text-sm font-semibold text-brand-dk underline">View on Google Maps</a>}</div></div>)}
          <Link to="/book" className="btn btn-primary w-full">Book a consultation</Link>
          <div className="rounded-xl bg-brand-lt p-4 text-sm"><b>Already know a few names and dates?</b><p className="mt-1">The family history questionnaire lets you share what you know, upload photos and documents, and skip anything you don’t.</p><Link to="/intake/new" className="mt-2 inline-block font-semibold text-brand-dk underline">Start the questionnaire</Link></div>
        </div>
        <div className="md:col-span-3">
          {res ? (
            <div className="card p-8 text-center"><CheckCircle2 className="mx-auto text-emerald-600" size={48} /><h2 className="mt-3 font-serif text-2xl font-semibold">Message received. Thank you!</h2><p className="mt-2 text-sm text-slate2">Alice will reply within two business days. While you wait, you can share what you already know. It helps me prepare your quote.</p>
              <div className="mt-5 flex flex-wrap justify-center gap-2"><Link to={`/intake/${res.intakeId}`} className="btn btn-primary">Share what I know</Link><button className="btn btn-ghost" onClick={() => { setRes(null); setF({ ...f, message: '' }) }}>Send another message</button></div></div>
          ) : (
            <form onSubmit={submit} className="card space-y-4 p-5 sm:p-6"><h2 className="font-serif text-2xl font-semibold">Message Us</h2>
              <div className="grid gap-4 sm:grid-cols-2"><Field label="Name"><input required className="inp" value={f.name} onChange={e => setF({ ...f, name: e.target.value })} />{err && <span className="mt-1 block text-xs text-red-600">{err}</span>}</Field><Field label="Email"><input required type="email" className="inp" value={f.email} onChange={e => setF({ ...f, email: e.target.value })} /></Field>
                <Field label="Phone (optional)"><input type="tel" className="inp" value={f.phone} onChange={e => setF({ ...f, phone: e.target.value })} /></Field><Field label="What can I help with?"><select className="inp" value={f.topic} onChange={e => setF({ ...f, topic: e.target.value })}>{TOPICS.map(t => <option key={t}>{t}</option>)}</select></Field></div>
              <Field label="Comment or message"><textarea rows={5} className="inp" value={f.message} onChange={e => setF({ ...f, message: e.target.value })} placeholder="Who are you curious about? What would you like to learn?" /></Field>
              <button className="btn btn-primary w-full py-3 text-base">Send Message</button><p className="text-center text-xs text-slate2">Your message goes straight to Alice’s client list. Demo only: no email is sent.</p></form>)}
        </div>
      </div></div>
  )
}
export function Privacy() {
  return <div><PageHead title="Privacy policy" /><div className="mx-auto max-w-2xl space-y-4 px-4 py-12 text-sm text-slate2"><p>Your family information is confidential. It is used only to carry out the research you request and is never sold or shared. Details about living people are handled with particular care, and sensitive discoveries are discussed with you before they are written down.</p><p>Documents and photos you upload are stored securely and visible only to you and Alice. You can ask for your information to be deleted at any time.</p><p>This is a demonstration. In this demo, everything you enter is stored in your own browser only.</p><Link to="/contact" className="btn btn-primary">Contact me</Link></div></div>
}
void Dna; void Clock

export function FaqPage() {
  return <div><PageHead title="Questions families often ask" sub="Short answers to the practical questions. If yours is not here, send a message or book a consultation." /><div className="mx-auto max-w-3xl px-4 py-12"><FaqList /><div className="mt-8 flex flex-wrap gap-2"><Link to="/book" className="btn btn-primary">Book a consultation</Link><Link to="/contact" className="btn btn-ghost">Send a message</Link></div></div></div>
}
