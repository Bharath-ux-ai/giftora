import { store } from '../../config/store.js'
import Field from '../ui/Field.jsx'

export default function NoteFields({ note, onChange }) {
  const bind = (key) => ({ value: note[key], onChange: (e) => onChange({ [key]: e.target.value }) })
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <Field label="To" optional maxLength={40} {...bind('to')} />
      <Field label="From" optional maxLength={40} {...bind('from')} />
      <Field label="Message" optional as="textarea" rows={3} maxLength={store.noteMaxLength} hint={`${store.noteMaxLength - note.message.length} characters left`} className="sm:col-span-2" {...bind('message')} />
    </div>
  )
}
