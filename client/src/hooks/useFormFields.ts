import { useState } from 'react'

type Errors<V> = Partial<Record<keyof V, string>>

export const useFormFields = <V extends { [K in keyof V]: string }>(initial: V, validate: (values: V) => Errors<V>) => {
  const [values, setValues] = useState(initial)
  const [errors, setErrors] = useState<Errors<V>>({})
  const [touched, setTouched] = useState<Partial<Record<keyof V, boolean>>>({})

  const field = (key: keyof V) => ({
    value: values[key],
    onChange: (event: { target: { value: string } }) => {
      const next = { ...values, [key]: event.target.value }
      setValues(next)
      if (touched[key]) setErrors((prev) => ({ ...prev, [key]: validate(next)[key] }))
    },
    onBlur: () => {
      setTouched((prev) => ({ ...prev, [key]: true }))
      setErrors((prev) => ({ ...prev, [key]: validate(values)[key] }))
    },
  })

  const errorOf = (key: keyof V) => (touched[key] ? errors[key] : undefined)

  const showErrors = (found: Errors<V>) => {
    setErrors(found)
    setTouched(Object.fromEntries(Object.keys(initial).map((key) => [key, true])) as Record<keyof V, boolean>)
  }

  const validateAll = () => {
    const found = validate(values)
    showErrors(found)
    return Object.keys(found) as (keyof V)[]
  }

  return { values, field, errorOf, showErrors, validateAll }
}
