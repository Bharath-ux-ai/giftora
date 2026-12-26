import { useRef, useState } from 'react'
import { validate } from '../lib/validation.js'

/** Small form helper: values, errors on submit, and focus on the first field that needs fixing. */
export function useForm(initial, schema) {
  const [values, setValues] = useState(initial)
  const [errors, setErrors] = useState({})
  const formRef = useRef(null)

  const setValue = (name, value) => {
    setValues((v) => ({ ...v, [name]: value }))
    setErrors(({ [name]: _cleared, ...rest }) => rest)
  }

  const field = (name) => ({ name, value: values[name], error: errors[name], onChange: (e) => setValue(name, e.target.value) })

  const handleSubmit = (onValid) => (event) => {
    event.preventDefault()
    const found = validate(schema, values)
    setErrors(found)
    const first = Object.keys(found)[0]
    if (first) formRef.current?.elements[first]?.focus()
    else onValid(values)
  }

  return { values, setValue, field, formRef, handleSubmit }
}
