import { useState, useEffect } from 'react'
import { X } from 'lucide-react'
import type { DoctorSupply, ToothFormat } from '@/types/doctorLedger.types'
import {
  EMPTY_QUADRANTS,
  QUADRANT_LAYOUT,
  cleanTeethInput,
  orderTeeth,
  parseTeeth,
  serializeTeeth,
  type Quadrant,
  type QuadrantTeeth,
} from '../utils/toothChart'

const QUADRANT_LABELS: Record<Quadrant, string> = {
  1: 'Upper Right',
  2: 'Upper Left',
  3: 'Lower Left',
  4: 'Lower Right',
}

interface AddSupplyModalProps {
  isOpen: boolean
  onClose: () => void
  onSave: (supplyData: Omit<DoctorSupply, 'id' | 'lab_id' | 'doctor_id'>, supplyId?: string) => Promise<void>
  /** Logged-in lab's Studio Code, used for the field label (e.g. "RDS No.") */
  studioCode?: string
  /** Supply record being edited, if any */
  editingSupply?: DoctorSupply | null
  /** The doctor's current format, applied to new entries */
  toothFormat?: ToothFormat
}

export function AddSupplyModal({ isOpen, onClose, onSave, studioCode, editingSupply, toothFormat = 'number' }: AddSupplyModalProps) {
  const today = new Date().toISOString().split('T')[0]
  const [entryDate, setEntryDate] = useState(today)
  const [caseNo, setCaseNo] = useState('')
  const [doctorName, setDoctorName] = useState('')
  const [patientName, setPatientName] = useState('')
  const [workDescription, setWorkDescription] = useState('')
  const [toothNo, setToothNo] = useState('')
  const [quadrants, setQuadrants] = useState<QuadrantTeeth>(EMPTY_QUADRANTS)
  const [perUnitCharge, setPerUnitCharge] = useState('')
  const [unitCount, setUnitCount] = useState('1')
  const [deliveryDate, setDeliveryDate] = useState('')
  const [remarks, setRemarks] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errors, setErrors] = useState<{
    caseNo?: string
    toothNo?: string
    doctorName?: string
    patientName?: string
  }>({})

  // Pre-fill form when editing, or reset when adding
  useEffect(() => {
    if (!isOpen) return
    if (editingSupply) {
      setEntryDate(editingSupply.entry_date || today)
      setCaseNo(editingSupply.case_no || '')
      setDoctorName(editingSupply.doctor_name || '')
      setPatientName(editingSupply.patient_name || '')
      setWorkDescription(editingSupply.work_description || '')
      setToothNo(editingSupply.tooth_no || '')
      const saved = parseTeeth(editingSupply.tooth_no || '') ?? EMPTY_QUADRANTS
      setQuadrants({
        1: orderTeeth(1, saved[1]),
        2: orderTeeth(2, saved[2]),
        3: orderTeeth(3, saved[3]),
        4: orderTeeth(4, saved[4]),
      })
      setPerUnitCharge(editingSupply.per_unit_charge ? String(editingSupply.per_unit_charge) : '')
      setUnitCount(String(editingSupply.unit_count || 1))
      setDeliveryDate(editingSupply.delivery_date || '')
      setRemarks(editingSupply.remarks || '')
    } else {
      setEntryDate(today)
      setCaseNo('')
      setDoctorName('')
      setPatientName('')
      setWorkDescription('')
      setToothNo('')
      setQuadrants(EMPTY_QUADRANTS)
      setPerUnitCharge('')
      setUnitCount('1')
      setDeliveryDate('')
      setRemarks('')
    }
    setErrors({})
  }, [isOpen, editingSupply, today])

  if (!isOpen) return null

  // An existing entry keeps the format it was created in. A quadrant entry whose
  // saved value can't be placed on the chart falls back to the text box, so that
  // editing it never wipes the value.
  const entryFormat: ToothFormat = editingSupply ? editingSupply.tooth_format || 'number' : toothFormat
  const useChart = entryFormat === 'quadrant' && parseTeeth(editingSupply?.tooth_no || '') !== null

  // Client-side format validation only — no DB constraint. Legacy rows may
  // already hold non-conforming case_no / tooth_no / names; those stay
  // viewable, but any edit must bring the offending field into format.
  // Blank case_no / tooth_no is still allowed (fields remain optional);
  // the format check only runs when a value is present.
  const validate = () => {
    const nextErrors: typeof errors = {}

    const trimmedCaseNo = caseNo.trim()
    if (trimmedCaseNo && !/^[0-9]+$/.test(trimmedCaseNo)) {
      nextErrors.caseNo = 'Must contain digits only — no letters or other characters.'
    }

    const trimmedToothNo = toothNo.trim()
    if (!useChart && trimmedToothNo && !/^[0-9]{1,2}([.,][0-9]{1,2})*$/.test(trimmedToothNo)) {
      nextErrors.toothNo = 'Use 2-digit tooth numbers separated by "." or "," (e.g. 11, 12, 46).'
    }

    if (/[0-9]/.test(doctorName)) {
      nextErrors.doctorName = 'Doctor Name cannot contain digits.'
    }

    if (/[0-9]/.test(patientName)) {
      nextErrors.patientName = 'Patient Name cannot contain digits.'
    }

    setErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  // Auto-calculated Billing Amount = Per Unit Charge × Unit
  const computedBillingAmount =
    (parseFloat(perUnitCharge) || 0) * (parseInt(unitCount, 10) || 0)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validate()) return
    setIsSubmitting(true)
    try {
      await onSave({
        entry_date: entryDate || today,
        case_no: caseNo,
        doctor_name: doctorName,
        patient_name: patientName,
        work_description: workDescription,
        tooth_no: useChart ? serializeTeeth(quadrants) : toothNo,
        tooth_format: entryFormat,
        per_unit_charge: parseFloat(perUnitCharge) || 0,
        unit_count: unitCount ? parseInt(unitCount, 10) : 1,
        billing_amount: computedBillingAmount,
        delivery_date: deliveryDate || null,
        remarks,
      }, editingSupply?.id)
      // Reset form
      setEntryDate(today)
      setCaseNo('')
      setDoctorName('')
      setPatientName('')
      setWorkDescription('')
      setToothNo('')
      setQuadrants(EMPTY_QUADRANTS)
      setPerUnitCharge('')
      setUnitCount('1')
      setDeliveryDate('')
      setRemarks('')
      setErrors({})
      onClose()
    } catch (err) {
      console.error('Failed to save supply entry:', err)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-lg shadow-xl border border-slate-300 w-full max-w-lg max-h-full overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 bg-slate-50">
          <h3 className="text-lg font-bold text-slate-800">
            {editingSupply ? 'Edit Supply Entry' : 'Add Supply Entry'}
          </h3>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 transition-colors"
            type="button"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="p-5 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                Date
              </label>
              <input
                type="date"
                value={entryDate}
                onChange={(e) => setEntryDate(e.target.value)}
                className="w-full px-3 py-1.5 border border-slate-300 rounded text-sm text-slate-900 focus:outline-none focus:border-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                {studioCode?.trim() ? `${studioCode.trim().toUpperCase()} No.` : 'Case Number'}
              </label>
              <input
                type="text"
                value={caseNo}
                onChange={(e) => setCaseNo(e.target.value)}
                placeholder={studioCode?.trim() ? `${studioCode.trim().toUpperCase()} No.` : 'Case Number'}
                className={`w-full px-3 py-1.5 border rounded text-sm text-slate-900 focus:outline-none focus:border-blue-600 ${errors.caseNo ? 'border-red-500' : 'border-slate-300'}`}
              />
              {errors.caseNo && <p className="text-xs text-red-600 mt-1">{errors.caseNo}</p>}
            </div>
          </div>

          <div className="grid grid-cols-1">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                Doctor Name
              </label>
              <input
                type="text"
                value={doctorName}
                onChange={(e) => setDoctorName(e.target.value)}
                placeholder="Doctor Name (optional)"
                className={`w-full px-3 py-1.5 border rounded text-sm text-slate-900 focus:outline-none focus:border-blue-600 ${errors.doctorName ? 'border-red-500' : 'border-slate-300'}`}
              />
              {errors.doctorName && <p className="text-xs text-red-600 mt-1">{errors.doctorName}</p>}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                Patient Name
              </label>
              <input
                type="text"
                value={patientName}
                onChange={(e) => setPatientName(e.target.value)}
                placeholder="Patient Name"
                className={`w-full px-3 py-1.5 border rounded text-sm text-slate-900 focus:outline-none focus:border-blue-600 ${errors.patientName ? 'border-red-500' : 'border-slate-300'}`}
              />
              {errors.patientName && <p className="text-xs text-red-600 mt-1">{errors.patientName}</p>}
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                Work
              </label>
              <input
                type="text"
                value={workDescription}
                onChange={(e) => setWorkDescription(e.target.value)}
                placeholder="ZIRCONIA / PFM / CROWN"
                className="w-full px-3 py-1.5 border border-slate-300 rounded text-sm text-slate-900 focus:outline-none focus:border-blue-600"
              />
            </div>
          </div>

          {useChart && (
            <fieldset>
              <legend className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                Tooth Number <span className="normal-case font-normal text-slate-500">(1 to 8, no comma needed)</span>
              </legend>
              <div className="grid grid-cols-2">
                {QUADRANT_LAYOUT.map((q) => {
                  const isLeft = q === 1 || q === 4
                  const isTop = q === 1 || q === 2
                  return (
                    <label
                      key={q}
                      className={`block border-slate-800 py-1.5 ${isLeft ? 'border-r-2 pr-3 text-right' : 'pl-3'} ${isTop ? 'border-b-2' : ''}`}
                    >
                      <span className="block text-[10px] uppercase text-slate-500">{QUADRANT_LABELS[q]}</span>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={quadrants[q]}
                        onChange={(e) => setQuadrants((prev) => ({ ...prev, [q]: cleanTeethInput(e.target.value) }))}
                        onBlur={() => setQuadrants((prev) => ({ ...prev, [q]: orderTeeth(q, prev[q]) }))}
                        className={`w-full px-3 py-1.5 border border-slate-300 rounded text-sm font-mono tracking-widest text-slate-900 focus:outline-none focus:border-blue-600 ${isLeft ? 'text-right' : ''}`}
                      />
                    </label>
                  )
                })}
              </div>
            </fieldset>
          )}

          <div className={`grid grid-cols-2 gap-3 ${useChart ? 'md:grid-cols-3' : 'md:grid-cols-4'}`}>
            {!useChart && <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                Tooth Number
              </label>
              <input
                type="text"
                value={toothNo}
                onChange={(e) => setToothNo(e.target.value)}
                placeholder="11, 12, 46"
                className={`w-full px-3 py-1.5 border rounded text-sm text-slate-900 focus:outline-none focus:border-blue-600 ${errors.toothNo ? 'border-red-500' : 'border-slate-300'}`}
              />
              {errors.toothNo && <p className="text-xs text-red-600 mt-1">{errors.toothNo}</p>}
            </div>}
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                Per Unit Charge (₹)
              </label>
              <input
                type="number"
                step="any"
                min="0"
                value={perUnitCharge}
                onChange={(e) => setPerUnitCharge(e.target.value)}
                placeholder="0.00"
                className="w-full px-3 py-1.5 border border-slate-300 rounded text-sm text-slate-900 focus:outline-none focus:border-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                Unit
              </label>
              <input
                type="number"
                min="1"
                value={unitCount}
                onChange={(e) => setUnitCount(e.target.value)}
                className="w-full px-3 py-1.5 border border-slate-300 rounded text-sm text-slate-900 focus:outline-none focus:border-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                Billing Amount (₹)
              </label>
              <input
                type="number"
                step="any"
                value={computedBillingAmount || ''}
                readOnly
                placeholder="0.00"
                className="w-full px-3 py-1.5 border border-slate-300 rounded text-sm text-slate-900 bg-slate-100 focus:outline-none cursor-default"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                Delivery Date
              </label>
              <input
                type="date"
                value={deliveryDate}
                onChange={(e) => setDeliveryDate(e.target.value)}
                className="w-full px-3 py-1.5 border border-slate-300 rounded text-sm text-slate-900 focus:outline-none focus:border-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                Remarks
              </label>
              <input
                type="text"
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder="Optional notes"
                className="w-full px-3 py-1.5 border border-slate-300 rounded text-sm text-slate-900 focus:outline-none focus:border-blue-600"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded border border-slate-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded shadow-sm disabled:opacity-50"
            >
              {isSubmitting ? 'Saving...' : editingSupply ? 'Update Supply' : 'Save Supply'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
