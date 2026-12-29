import { useEffect, useState } from 'react'
import { useLocation } from 'react-router'
import { store } from '../../config/store.js'
import { getContact } from '../../services/settings.js'

const digits = (value) => String(value ?? '').replace(/\D/g, '')

export function buildWhatsAppUrl(phone, message) {
  const clean = digits(phone)
  if (!clean) return ''
  const withCountry = clean.length === 10 ? `91${clean}` : clean
  return `https://wa.me/${withCountry}?text=${encodeURIComponent(message)}`
}

const slugLabel = (pathname) => {
  const match = pathname.match(/^\/product\/([^/?#]+)/)
  if (!match) return ''
  return match[1]
    .split('-')
    .filter(Boolean)
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(' ')
}

export default function WhatsAppButton() {
  const { pathname } = useLocation()
  const [phone, setPhone] = useState(store.contact.whatsapp)

  useEffect(() => {
    let cancelled = false
    getContact()
      .then((c) => {
        if (!cancelled && c?.whatsapp) setPhone(c.whatsapp)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])

  const productName = slugLabel(pathname)
  const message = productName
    ? `Hi Wrapbloom, I have a question about the "${productName}" gift hamper.`
    : 'Hi Wrapbloom, I have a question about a gift hamper.'
  const href = buildWhatsAppUrl(phone, message)
  if (!href) return null

  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      aria-label="Chat on WhatsApp"
      title="Chat with Wrapbloom on WhatsApp"
      className="fixed right-4 bottom-4 z-40 grid size-13 place-items-center rounded-full bg-[#18864b] text-white shadow-[0_14px_28px_-10px_rgb(22_29_63/0.45)] transition-transform hover:scale-105 hover:bg-[#147240] focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-blue sm:right-6 sm:bottom-6 sm:size-14"
    >
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M21 11.5a8.5 8.5 0 0 1-12.5 7.5L3 20.5l1.6-5.2A8.5 8.5 0 1 1 21 11.5Z" />
        <path d="M9.5 8.8c.2-.4.5-.4.7-.4h.5c.2 0 .4.1.5.4l.7 1.7c.1.2 0 .4-.1.6l-.5.5c.6 1 1.4 1.8 2.4 2.4l.5-.5c.2-.1.4-.2.6-.1l1.7.7c.3.1.4.3.4.5v.5c0 .3-.2.6-.5.8-.7.4-1.7.4-3-.1-1.9-.7-3.8-2.6-4.5-4.5-.5-1.3-.5-2.3-.1-3Z" />
      </svg>
    </a>
  )
}
