import { ChevronLeft, ChevronRight } from "lucide-react"
import { Button } from "@/components/ui/button"

type Props = { page: number; totalPages: number; disabled?: boolean; onChange: (page: number) => void }

export function Pagination({ page, totalPages, disabled = false, onChange }: Props) {
  return (
    <div className="flex items-center justify-end gap-2 text-sm">
      <Button variant="outline" size="icon" disabled={disabled || page <= 1}
        onClick={() => onChange(page - 1)} aria-label="Halaman sebelumnya">
        <ChevronLeft />
      </Button>
      <span className="min-w-12 text-center tabular-nums">{page} / {totalPages}</span>
      <Button variant="outline" size="icon" disabled={disabled || page >= totalPages}
        onClick={() => onChange(page + 1)} aria-label="Halaman berikutnya">
        <ChevronRight />
      </Button>
    </div>
  )
}
