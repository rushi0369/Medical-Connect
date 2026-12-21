import { Camera, Images, UploadCloud, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp']

interface FileUploaderProps {
  label: string
  files: File[]
  onChange: (files: File[]) => void
  maxFiles?: number
  maxSizeMb?: number
}

/**
 * Lets people add photos from the camera or gallery, preview them and remove them.
 * It only selects files. The form using it is responsible for uploading them.
 */
export function FileUploader({ label, files, onChange, maxFiles = 10, maxSizeMb = 8 }: FileUploaderProps) {
  const [error, setError] = useState<string | null>(null)
  const [previews, setPreviews] = useState<{ file: File; url: string }[]>([])
  const cameraInput = useRef<HTMLInputElement>(null)
  const galleryInput = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const created = files.map((file) => ({ file, url: URL.createObjectURL(file) }))
    // Preview URLs are held by the browser, so they must be created and released here.
    // oxlint-disable-next-line react/set-state-in-effect
    setPreviews(created)
    return () => created.forEach(({ url }) => URL.revokeObjectURL(url))
  }, [files])

  function addFiles(selected: FileList | null) {
    if (!selected) return

    const incoming = Array.from(selected)
    const problems: string[] = []
    const accepted = incoming.filter((file) => {
      if (!ACCEPTED_TYPES.includes(file.type)) {
        problems.push(`${file.name} is not a JPG, PNG or WEBP image.`)
        return false
      }
      if (file.size > maxSizeMb * 1024 * 1024) {
        problems.push(`${file.name} is larger than ${maxSizeMb} MB.`)
        return false
      }
      return true
    })

    const room = maxFiles - files.length
    if (accepted.length > room) problems.push(`You can add up to ${maxFiles} photos.`)

    setError(problems[0] ?? null)
    if (accepted.length > 0 && room > 0) onChange([...files, ...accepted.slice(0, room)])

    if (cameraInput.current) cameraInput.current.value = ''
    if (galleryInput.current) galleryInput.current.value = ''
  }

  return (
    <div>
      <p className="sr-only">{label}</p>
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border-strong bg-background/60 px-4 py-6 text-center transition-colors hover:border-primary/60">
        <span className="flex size-10 items-center justify-center rounded-full bg-primary-subtle text-primary-dark">
          <UploadCloud className="size-5" aria-hidden="true" />
        </span>
        <p className="mt-2.5 text-xs font-medium text-text-secondary">
          Upload clear photos of your prescription or medicine strips
        </p>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
          <label className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-[10px] border border-border-strong bg-surface px-4 font-heading text-xs font-semibold text-text shadow-xs transition-colors hover:border-primary-dark/40 hover:bg-primary-subtle/50 has-focus-visible:outline-2 has-focus-visible:outline-primary">
            <Camera className="size-4 text-primary-dark" aria-hidden="true" />
            Take Photo
            <input
              ref={cameraInput}
              type="file"
              accept={ACCEPTED_TYPES.join(',')}
              capture="environment"
              className="sr-only"
              onChange={(event) => addFiles(event.target.files)}
            />
          </label>
          <label className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-[10px] border border-border-strong bg-surface px-4 font-heading text-xs font-semibold text-text shadow-xs transition-colors hover:border-primary-dark/40 hover:bg-primary-subtle/50 has-focus-visible:outline-2 has-focus-visible:outline-primary">
            <Images className="size-4 text-primary-dark" aria-hidden="true" />
            Browse Gallery
            <input
              ref={galleryInput}
              type="file"
              accept={ACCEPTED_TYPES.join(',')}
              multiple
              className="sr-only"
              onChange={(event) => addFiles(event.target.files)}
            />
          </label>
        </div>

        <p className="mt-3 text-[11px] text-text-muted tabular-nums">
          JPG, PNG, or WEBP up to {maxSizeMb} MB each • {files.length} of {maxFiles} added
        </p>
      </div>

      {error && (
        <p role="alert" className="mt-2 text-xs font-medium text-danger-text">
          {error}
        </p>
      )}

      {previews.length > 0 && (
        <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
          {previews.map(({ file, url }, index) => (
            <li key={url} className="group relative overflow-hidden rounded-xl border border-border bg-surface shadow-xs">
              <img src={url} alt={`Preview of ${file.name}`} className="aspect-square w-full object-cover" />
              <button
                type="button"
                onClick={() => onChange(files.filter((_, position) => position !== index))}
                aria-label={`Remove ${file.name}`}
                className="absolute top-1.5 right-1.5 flex size-8 items-center justify-center rounded-full bg-primary-dark/85 text-white shadow-card transition-colors hover:bg-danger"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
