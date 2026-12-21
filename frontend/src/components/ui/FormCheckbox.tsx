import { useId, type ComponentPropsWithRef } from 'react'

type FormCheckboxProps = { label: string } & Omit<ComponentPropsWithRef<'input'>, 'type'>

export function FormCheckbox({ label, ...inputProps }: FormCheckboxProps) {
  const id = useId()

  return (
    <div className="flex min-h-11 items-center gap-2.5">
      <input id={id} type="checkbox" className="size-4.5 rounded accent-primary" {...inputProps} />
      <label htmlFor={id} className="text-[13px] font-medium text-text">
        {label}
      </label>
    </div>
  )
}
