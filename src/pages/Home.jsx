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
import { useSeo } from '../hooks/useSeo.js'
import { listBestsellers, listNewArrivals, peekBestsellers, peekNewArrivals } from '../services/catalog.js'

export default function Home() {
  useSeo({})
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
