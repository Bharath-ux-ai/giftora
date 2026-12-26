import { imageUrl, isDirectUrl } from '../../lib/image.js'

/**
 * Responsive local image or direct storage URL.
 * Local `name` is a path in /public/images without width or extension.
 * Pass `priority` for the one image that is visible first; all others load lazily.
 */
export default function Picture({ name, alt, sizes, widths = [480, 960], ratio = [4, 5], priority = false, placeholder = true, className = '' }) {
  if (!name) return <div aria-hidden="true" className={`bg-line ${className}`} />
  const src = (w) => imageUrl(name, w)
  const largest = widths.at(-1)
  return (
    <img
      src={src(largest)}
      srcSet={isDirectUrl(name) ? undefined : widths.map((w) => `${src(w)} ${w}w`).join(', ')}
      sizes={sizes}
      width={largest}
      height={Math.round((largest * ratio[1]) / ratio[0])}
      alt={alt}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : undefined}
      decoding="async"
      className={`${placeholder ? 'bg-line ' : ''}object-cover ${className}`}
    />
  )
}
