import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import Layout from './pub/Layout'
import { Home, Services, ServiceDetail, About, Blog, BlogPost, Contact, Privacy, FaqPage } from './pub/pages'
import Book from './pub/Book'
import { IntakePage, QuoteView, Pay, Portal } from './pub/Client'
import { ToastHost } from './components/ui'
import AppLayout from './bo/AppLayout'
import Dashboard from './bo/Dashboard'
import Leads from './bo/Leads'
import Clients, { ClientDetail } from './bo/Clients'
import Quotes, { QuoteDetail } from './bo/Quotes'
import Projects from './bo/Projects'
import ProjectDetail from './bo/ProjectDetail'
import Forms, { FormDetail } from './bo/Forms'
import Invoices, { InvoiceDetail } from './bo/Invoices'
import Settings from './bo/Settings'
import Consultations from './bo/Consultations'
import ReportViewer from './bo/Report'

export default function App() {
  return (
    <ToastHost>
      <HashRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="services" element={<Services />} />
            <Route path="services/:slug" element={<ServiceDetail />} />
            <Route path="about" element={<About />} />
            <Route path="blog" element={<Blog />} />
            <Route path="blog/:id" element={<BlogPost />} />
            <Route path="contact" element={<Contact />} />
            <Route path="privacy" element={<Privacy />} />
            <Route path="book" element={<Book />} />
            <Route path="faq" element={<FaqPage />} />
          </Route>
          <Route path="login" element={<Navigate to="/app" replace />} />
          <Route path="intake/:id" element={<IntakePage />} />
          <Route path="q/:id" element={<QuoteView />} />
          <Route path="portal/:id" element={<Portal />} />
          <Route path="pay/:id" element={<Pay />} />
          <Route path="app" element={<AppLayout />}>
            <Route index element={<Dashboard />} />
            <Route path="leads" element={<Leads />} />
            <Route path="clients" element={<Clients />} />
            <Route path="clients/:id" element={<ClientDetail />} />
            <Route path="quotes" element={<Quotes />} />
            <Route path="quotes/:id" element={<QuoteDetail />} />
            <Route path="projects" element={<Projects />} />
            <Route path="projects/:id" element={<ProjectDetail />} />
            <Route path="forms" element={<Forms />} />
            <Route path="forms/:id" element={<FormDetail />} />
            <Route path="invoices" element={<Invoices />} />
            <Route path="invoices/:id" element={<InvoiceDetail />} />
            <Route path="settings" element={<Settings />} />
            <Route path="consultations" element={<Consultations />} />
            <Route path="reports/:id" element={<ReportViewer />} />
          </Route>
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </HashRouter>
    </ToastHost>
  )
}
