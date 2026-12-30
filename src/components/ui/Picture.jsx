import { imageUrl, isDirectUrl } from '../../lib/image.js'

/**
 * Responsive local image or direct storage URL.
 * Local `name` is a path in /public/images without width or extension.
 * Pass `priority` for the main above-the-fold LCP photo, or `eager` for the first visible strip.
 */
export default function Picture({
  name,
  alt,
  title,
  sizes,
  widths = [480, 960],
  ratio = [4, 5],
  priority = false,
  eager = false,
  placeholder = true,
  ariaHidden = false,
  className = '',
}) {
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
      title={title ?? (alt || undefined)}
      aria-hidden={ariaHidden || undefined}
      loading={priority || eager ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : undefined}
      decoding="async"
      className={`${placeholder ? 'bg-line ' : ''}object-cover ${className}`}
    />
  )
}
