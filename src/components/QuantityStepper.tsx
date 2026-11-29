import { Minus, Plus } from 'lucide-react'

export default function QuantityStepper({
  value,
  onChange,
  label,
  unit,
  decimal = false,
  min = 0,
  max,
}: {
  value: number
  onChange: (value: number) => void
  label: string
  unit?: string
  decimal?: boolean
  min?: number
  max?: number
}) {
  const setValue = (next: number) => {
    if (Number.isFinite(next)) onChange(Math.min(max ?? Infinity, Math.max(min, Math.round(next * 1000) / 1000)))
  }

  return (
    <div className="quantity-stepper inline-flex shrink-0 items-center gap-1 rounded-[20px] bg-canvas p-1">
      <button
        type="button"
        aria-label={`Kurangi ${label}`}
        disabled={value <= min}
        onClick={() => setValue(value - 1)}
        className="grid size-11 place-items-center rounded-2xl border border-ink/8 bg-white text-ink/65 transition duration-200 hover:border-brand/30 hover:text-brand active:scale-[0.98] disabled:opacity-30"
      >
        <Minus className="size-4" />
      </button>
      <div className="flex items-baseline justify-center gap-0.5 px-0.5">
        <input
          type="number"
          inputMode={decimal || unit === 'kg' ? 'decimal' : 'numeric'}
          enterKeyHint="done"
          aria-label={label}
          min={min}
          max={max}
          step={decimal || unit === 'kg' ? '0.001' : '1'}
          value={value || ''}
          placeholder="0"
          onChange={(event) => setValue(Number(event.target.value))}
          className="h-11 w-11 bg-transparent text-center text-[15px] font-extrabold tabular-nums outline-none placeholder:text-ink/35"
        />
        {unit && <span className="text-[10px] font-semibold text-ink/45">{unit}</span>}
      </div>
      <button
        type="button"
        aria-label={`Tambah ${label}`}
        disabled={max != null && value >= max}
        onClick={() => setValue(value + 1)}
        className="grid size-11 place-items-center rounded-2xl bg-brand text-white transition duration-200 hover:bg-brand-dark active:scale-[0.98] disabled:opacity-30"
      >
        <Plus className="size-4" />
      </button>
    </div>
  )
}
