import type { DoctorSupply } from '@/types/doctorLedger.types'
import { QUADRANT_LAYOUT, orderTeeth, parseTeeth } from '../utils/toothChart'

/** Borders that together draw the plus sign, in QUADRANT_LAYOUT order */
const CELL_BORDERS = ['border-r border-b text-right', 'border-b text-left', 'border-r text-right', 'text-left']

/**
 * Tooth number of a supply entry, shown in the format the entry was created in.
 * Used by both the on-screen table and the printed ledger.
 */
export function ToothNumber({ supply }: { supply: DoctorSupply }) {
  const teeth = supply.tooth_format === 'quadrant' && supply.tooth_no ? parseTeeth(supply.tooth_no) : null

  if (!teeth) return <>{supply.tooth_no}</>

  return (
    <span className="inline-grid grid-cols-2 font-mono font-bold leading-tight whitespace-nowrap align-middle">
      {QUADRANT_LAYOUT.map((q, i) => (
        <span key={q} className={`min-w-6 min-h-4 px-1 border-current ${CELL_BORDERS[i]}`}>
          {orderTeeth(q, teeth[q])}
        </span>
      ))}
    </span>
  )
}
