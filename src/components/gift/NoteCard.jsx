import { brand } from '../../config/brand.js'

/** The gift note as the recipient will read it: a white card with a fine rose border. Type scales with the card, not the screen. */
export default function NoteCard({ note, className = '' }) {
  const { to, from, message } = note
  const size = message.length > 130 ? 'text-base leading-snug @md:text-xl @md:leading-snug' : 'text-xl leading-snug @md:text-[1.75rem] @md:leading-snug'
  return (
    <div className={`@container mx-auto w-full max-w-xl ${className}`}>
      <div className="relative flex min-h-[66cqw] flex-col bg-paper p-7 font-hand text-charcoal shadow-[0_20px_40px_-24px_rgb(22_29_63/0.4)] @md:p-11">
        <div aria-hidden="true" className="pointer-events-none absolute inset-2.5 border border-satin @md:inset-3.5" />
        <p className="truncate text-xl leading-tight @md:text-3xl">Dear {to || '…'},</p>
        <p className={`my-3 flex-1 break-words whitespace-pre-line ${size} ${message ? '' : 'text-muted'}`}>
          {message || 'Your words will appear here.'}
        </p>
        <div className="flex items-end justify-between gap-4">
          <div className="min-w-0">
            <p lang="ta" className="font-tamil text-base text-pink @md:text-lg">அன்புடன்</p>
            <p className="min-h-7 truncate text-xl leading-tight @md:text-2xl">{from}</p>
          </div>
          <p aria-hidden="true" className="font-display text-sm tracking-[0.12em] text-blue">{brand.name}</p>
        </div>
      </div>
    </div>
  )
}
