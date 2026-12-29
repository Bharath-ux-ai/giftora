import { useCallback, useEffect, useState } from 'react'
import { store } from '../../config/store.js'
import { useToast } from '../../context/ToastContext.jsx'
import { useForm } from '../../hooks/useForm.js'
import { deleteAddress, listAddresses, saveAddress, setDefaultAddress } from '../../services/auth.js'
import Button from '../ui/Button.jsx'
import Field from '../ui/Field.jsx'
import LoadError from '../ui/LoadError.jsx'
import Notice from '../ui/Notice.jsx'

const blank = (name = '', phone = '') => ({
  label: 'Home',
  recipientName: name,
  phone,
  line1: '',
  line2: '',
  city: '',
  state: store.deliveryStates[0],
  pinCode: '',
  isDefault: false,
})

const schema = {
  label: 'label',
  recipientName: 'name',
  phone: 'mobile',
  line1: 'address',
  city: 'city',
  state: 'state',
  pinCode: 'pin',
}

function AddressForm({ initial, userId, onSaved, onCancel }) {
  const notify = useToast()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const { values, setValue, field, formRef, handleSubmit } = useForm(initial, schema)

  const submit = handleSubmit(async (formValues) => {
    setSaving(true)
    setError('')
    try {
      const saved = await saveAddress(userId, formValues)
      notify(initial.id ? 'Address updated' : 'Address saved')
      onSaved(saved)
    } catch (e) {
      setError(e.message || 'Could not save address')
    } finally {
      setSaving(false)
    }
  })

  return (
    <form ref={formRef} noValidate onSubmit={submit} className="panel mt-6 space-y-5 p-6">
      <h3 className="text-xl">{initial.id ? 'Edit address' : 'Add a new address'}</h3>
      {error && <Notice role="alert" title="Could not save address">{error}</Notice>}
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Address label" placeholder="Home, Office" {...field('label')} />
        <Field label="Recipient name" autoComplete="name" {...field('recipientName')} />
        <Field label="Mobile number" type="tel" inputMode="tel" autoComplete="tel-national" {...field('phone')} />
        <Field label="PIN code" inputMode="numeric" maxLength={6} autoComplete="postal-code" {...field('pinCode')} />
        <Field label="Address line 1" as="textarea" rows={2} hint="House number, street and area" className="sm:col-span-2" {...field('line1')} />
        <Field label="Landmark or apartment" optional className="sm:col-span-2" {...field('line2')} />
        <Field label="City or town" autoComplete="address-level2" {...field('city')} />
        <Field label="State" as="select" autoComplete="address-level1" {...field('state')}>
          {store.deliveryStates.map((s) => <option key={s}>{s}</option>)}
        </Field>
      </div>
      <label className="flex items-center gap-3 text-[0.9375rem]">
        <input
          type="checkbox"
          checked={values.isDefault}
          onChange={(e) => setValue('isDefault', e.target.checked)}
          className="size-4 accent-charcoal"
        />
        Make this my default delivery address
      </label>
      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save address'}</Button>
        <Button variant="outline" onClick={onCancel} disabled={saving}>Cancel</Button>
      </div>
    </form>
  )
}

export default function AddressBook({ userId, defaultName, defaultPhone }) {
  const notify = useToast()
  const [addresses, setAddresses] = useState([])
  const [status, setStatus] = useState('loading')
  const [editing, setEditing] = useState(null)
  const [busyId, setBusyId] = useState(null)

  const load = useCallback(async () => {
    setStatus('loading')
    try {
      setAddresses(await listAddresses(userId))
      setStatus('ready')
    } catch {
      setStatus('error')
    }
  }, [userId])

  useEffect(() => {
    load()
  }, [load])

  const makeDefault = async (id) => {
    setBusyId(id)
    try {
      await setDefaultAddress(id)
      await load()
      notify('Default address updated')
    } catch (e) {
      notify(e.message || 'Could not update default address')
    } finally {
      setBusyId(null)
    }
  }

  const remove = async (id) => {
    setBusyId(id)
    try {
      await deleteAddress(userId, id)
      setAddresses((list) => list.filter((a) => a.id !== id))
      notify('Address removed')
    } catch (e) {
      notify(e.message || 'Could not remove address')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <section aria-labelledby="addresses-title" className="border-t border-line pt-12">
      <div className="flex flex-wrap items-baseline justify-between gap-4">
        <div>
          <h2 id="addresses-title" className="text-heading">Saved addresses</h2>
          <p className="mt-1 text-muted">Addresses in Karnataka &amp; Tamil Nadu for quicker checkout.</p>
        </div>
        {!editing && (
          <Button variant="outline" onClick={() => setEditing({ ...blank(defaultName, defaultPhone), isDefault: addresses.length === 0 })}>
            Add address
          </Button>
        )}
      </div>

      {editing && (
        <AddressForm
          key={editing.id ?? 'new'}
          initial={editing}
          userId={userId}
          onSaved={() => { setEditing(null); load() }}
          onCancel={() => setEditing(null)}
        />
      )}

      {status === 'loading' && <div className="mt-6 h-32 animate-pulse bg-line" />}
      {status === 'error' && <div className="mt-6"><LoadError onRetry={load} /></div>}
      {status === 'ready' && addresses.length === 0 && !editing && (
        <p className="mt-6 text-muted">No addresses saved yet.</p>
      )}
      {status === 'ready' && addresses.length > 0 && (
        <ul className="mt-6 grid gap-5 sm:grid-cols-2">
          {addresses.map((addr) => (
            <li key={addr.id} className="panel flex flex-col justify-between p-5">
              <div>
                <div className="flex items-center justify-between gap-3">
                  <p className="font-medium">{addr.label}</p>
                  {addr.isDefault && (
                    <span className="pill px-2.5 py-0.5 text-xs font-semibold text-blue">
                      Default
                    </span>
                  )}
                </div>
                <p className="mt-2">{addr.recipientName}</p>
                <p className="text-[0.9375rem] text-muted">{addr.line1}{addr.line2 && `, ${addr.line2}`}</p>
                <p className="text-[0.9375rem] text-muted">{addr.city}, {addr.state} — {addr.pinCode}</p>
                <p className="mt-1 text-[0.9375rem] text-muted">+91 {addr.phone}</p>
              </div>
              <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 border-t border-line pt-3 text-[0.9375rem]">
                <button type="button" onClick={() => setEditing(addr)} disabled={busyId === addr.id} className="link">Edit</button>
                {!addr.isDefault && (
                  <button type="button" onClick={() => makeDefault(addr.id)} disabled={busyId === addr.id} className="link">
                    Set default
                  </button>
                )}
                <button type="button" onClick={() => remove(addr.id)} disabled={busyId === addr.id} className="link text-danger">
                  Remove
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
