import { useState } from 'react'
import { imageUrl } from '../../lib/image.js'
import Picture from '../ui/Picture.jsx'

const prewarm = (name) => {
  if (!name || typeof Image === 'undefined') return
  const img = new Image()
  img.src = imageUrl(name, 960)
}

export default function ProductGallery({ images }) {
  const [index, setIndex] = useState(0)
  if (!images?.length) return <div aria-hidden="true" className="rounded-xl bg-line aspect-4/5 w-full" />
  const active = images[index] ?? images[0]
  return (
    <div className="flex flex-col gap-3 lg:grid lg:grid-cols-[5.5rem_1fr] lg:gap-5">
      <div className="lg:order-2">
        <Picture
          key={active.name}
          name={active.name}
          alt={active.alt}
          priority
          placeholder={index === 0}
          sizes="(min-width: 1024px) 45vw, 100vw"
          className="photo-in aspect-4/5 w-full rounded-xl"
        />
      </div>
      <ul className="flex gap-3 lg:order-1 lg:flex-col" aria-label="Product photos">
        {images.map((image, i) => (
          <li key={image.name} className="w-20 lg:w-full">
            <button
              type="button"
              onClick={() => setIndex(i)}
              onMouseEnter={() => prewarm(image.name)}
              onFocus={() => prewarm(image.name)}
              onTouchStart={() => prewarm(image.name)}
              aria-current={i === index}
              aria-label={`Show photo ${i + 1} of ${images.length}`}
              className={`block w-full rounded-lg border p-0.5 transition-colors ${i === index ? 'border-blue' : 'border-transparent hover:border-satin'}`}
            >
              <Picture name={image.name} alt={`${image.alt || 'Gift hamper'} thumbnail ${i + 1}`} widths={[480]} sizes="88px" className="aspect-4/5 w-full rounded-md" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
