import { useCart } from '../../context/CartContext.jsx'
import NoteCard from '../gift/NoteCard.jsx'
import Reveal from '../ui/Reveal.jsx'
import NoteFields from '../gift/NoteFields.jsx'

export default function NoteSection() {
  const { note, setNote } = useCart()
  return (
    <section aria-labelledby="note-title" className="bg-sky">
      <div className="page grid items-center gap-12 py-16 lg:grid-cols-2 lg:gap-20 lg:py-24">
        <Reveal className="max-w-xl">
          <h2 id="note-title" className="text-title">Start with the note</h2>
          <p className="mt-3 mb-8 text-lg text-muted">Write it now. It stays with your cart while you choose the hamper.</p>
          <NoteFields note={note} onChange={setNote} />
        </Reveal>
        <Reveal delay={90}><NoteCard note={note} /></Reveal>
      </div>
    </section>
  )
}
