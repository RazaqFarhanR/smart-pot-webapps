type Choice<T extends string> = { value: T; label: string }

export function SegmentedChoice<T extends string>({ label, value, options, onChange }: {
  label: string
  value: T
  options: readonly Choice<T>[]
  onChange: (value: T) => void
}) {
  return <div role="group" aria-label={label}
    className="grid w-full max-w-sm grid-cols-2 gap-1 rounded-xl border bg-muted/60 p-1">
    {options.map(option => <button key={option.value} type="button"
      aria-pressed={value === option.value} onClick={() => onChange(option.value)}
      className="min-h-10 cursor-pointer rounded-lg border border-transparent px-3 py-2 text-center text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-pressed:border-border aria-pressed:bg-card aria-pressed:text-foreground aria-pressed:shadow-xs">
      {option.label}
    </button>)}
  </div>
}
