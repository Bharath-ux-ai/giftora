import CategoryIndex from '../components/home/CategoryIndex.jsx'
import Corporate from '../components/home/Corporate.jsx'
import GiftFinder from '../components/home/GiftFinder.jsx'
import GiftIdeas from '../components/home/GiftIdeas.jsx'
import Hero from '../components/home/Hero.jsx'
import HomeFaq from '../components/home/HomeFaq.jsx'
import HowItWorks from '../components/home/HowItWorks.jsx'
import Newsletter from '../components/home/Newsletter.jsx'
import NoteSection from '../components/home/NoteSection.jsx'
import ProductRow from '../components/home/ProductRow.jsx'
import Story from '../components/home/Story.jsx'
import Testimonials from '../components/home/Testimonials.jsx'
import { brand } from '../config/brand.js'
import { store } from '../config/store.js'
import { useSeo } from '../hooks/useSeo.js'
import { listBestsellers, listNewArrivals, peekBestsellers, peekNewArrivals } from '../services/catalog.js'

function homeStructuredData() {
  const origin = typeof window !== 'undefined' ? window.location.origin : ''
  const url = (import.meta.env.VITE_SITE_URL || origin || 'https://giftora-rouge.vercel.app').replace(/\/$/, '')
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Store',
        name: brand.name,
        description: brand.description,
        url,
        logo: `${url}${brand.logo.src}`,
        image: `${url}/images/site/share.jpg`,
        telephone: `+91-${store.contact.whatsapp}`,
        priceRange: '₹₹',
        address: {
          '@type': 'PostalAddress',
          streetAddress: 'Aishwarya Nilaya, Gandhi Nagar Housing Board, KHB Colony, LIG 282, Near Water Boost Moak Road',
          addressLocality: 'Bellari',
          addressRegion: 'Karnataka',
          postalCode: '583101',
          addressCountry: 'IN',
        },
        areaServed: ['Bellari', 'Karnataka', 'Tamil Nadu'],
      },
      {
        '@type': 'WebSite',
        name: brand.name,
        url,
        potentialAction: {
          '@type': 'SearchAction',
          target: `${url}/search?q={search_term_string}`,
          'query-input': 'required name=search_term_string',
        },
      },
    ],
  }
}

export default function Home() {
  useSeo({ jsonLd: homeStructuredData() })
  return (
    <>
      <Hero />
      <CategoryIndex />
      <ProductRow title="Bestsellers" load={() => listBestsellers()} initial={() => peekBestsellers()} cacheKey="bestsellers" link={{ to: '/shop', label: 'Shop all gifts' }} />
      <HowItWorks />
      <GiftFinder />
      <ProductRow title="New arrivals" load={() => listNewArrivals()} initial={() => peekNewArrivals()} cacheKey="new" link={{ to: '/shop?sort=newest', label: 'See everything new' }} />
      <GiftIdeas />
      <NoteSection />
      <Story />
      <Corporate />
      <Testimonials />
      <HomeFaq />
      <Newsletter />
    </>
  )
}
