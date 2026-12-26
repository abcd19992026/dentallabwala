import { supabase, isSupabaseConfigured } from '@/lib/supabase/client'
import type { Doctor, DoctorSupply, DoctorPayment } from '@/types/doctorLedger.types'

const LOCAL_STORAGE_DOCTORS_KEY = 'dlw_doctors_v2'
const LOCAL_STORAGE_SUPPLIES_KEY = 'dlw_supplies_v2'
const LOCAL_STORAGE_PAYMENTS_KEY = 'dlw_payments_v2'

// Helper functions for localStorage fallback
function getLocalDoctors(): Doctor[] {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_DOCTORS_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

function saveLocalDoctors(doctors: Doctor[]) {
  try {
    localStorage.setItem(LOCAL_STORAGE_DOCTORS_KEY, JSON.stringify(doctors))
  } catch (err) {
    console.error('Failed saving doctors to localStorage', err)
  }
}

function getLocalSupplies(): DoctorSupply[] {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_SUPPLIES_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

function saveLocalSupplies(supplies: DoctorSupply[]) {
  try {
    localStorage.setItem(LOCAL_STORAGE_SUPPLIES_KEY, JSON.stringify(supplies))
  } catch (err) {
    console.error('Failed saving supplies to localStorage', err)
  }
}

function getLocalPayments(): DoctorPayment[] {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_PAYMENTS_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

function saveLocalPayments(payments: DoctorPayment[]) {
  try {
    localStorage.setItem(LOCAL_STORAGE_PAYMENTS_KEY, JSON.stringify(payments))
  } catch (err) {
    console.error('Failed saving payments to localStorage', err)
  }
}

export const doctorLedgerService = {
  /**
   * Fetch logged-in client's lab record details (lab_name, address)
   */
  async getLabInfo(labId: string): Promise<{ lab_name: string; address?: string; studio_code?: string; mobile?: string; whatsapp_number?: string; logoUrl?: string } | null> {
    if (isSupabaseConfigured && labId) {
      try {
        const { data, error } = await supabase
          .from('labs')
          .select('lab_name, address, studio_code, mobile, whatsapp_number, logo_path')
          .eq('id', labId)
          .maybeSingle()

        if (!error && data) {
          let logoUrl = ''
          if (data.logo_path) {
            const { data: signedData } = await supabase.storage
              .from('lab-logo')
              .createSignedUrl(data.logo_path, 3600)
            logoUrl = signedData?.signedUrl || ''
          }
          return {
            lab_name: data.lab_name || '',
            address: data.address || '',
            studio_code: data.studio_code || '',
            mobile: data.mobile || '',
            whatsapp_number: data.whatsapp_number || '',
            logoUrl,
          }
        }
      } catch (err) {
        console.warn('Error fetching lab info from Supabase:', err)
      }
    }
    return null
  },

  /**
   * Fetch all doctors for a specific lab
   */
  async getDoctors(labId: string): Promise<Doctor[]> {
    if (!isSupabaseConfigured) {
      const local = getLocalDoctors()
      return local.filter((d) => d.lab_id === labId || !labId)
    }

    try {
      const { data, error } = await supabase
        .from('doctors')
        .select('*')
        .eq('lab_id', labId)
        .order('created_at', { ascending: false })

      if (error || !data) {
        console.warn('Supabase getDoctors error, fallback to local storage:', error)
        return getLocalDoctors().filter((d) => d.lab_id === labId || !labId)
      }

      return data.map((d) => ({
        id: d.id,
        lab_id: d.lab_id,
        name: d.name || '',
        clinic_name: d.clinic_name || '',
        phone: d.phone || '',
        address: d.address || '',
        opening_balance: Number(d.opening_balance) || 0,
        tooth_format: d.tooth_format || 'number',
        created_at: d.created_at,
      }))
    } catch {
      return getLocalDoctors().filter((d) => d.lab_id === labId || !labId)
    }
  },

  /**
   * Add a new doctor
   */
  async createDoctor(
    labId: string,
    doctorData: Partial<Omit<Doctor, 'id' | 'lab_id'>>
  ): Promise<Doctor> {
    const newDoctor: Doctor = {
      id: crypto.randomUUID(),
      lab_id: labId,
      name: doctorData.name?.trim() || '',
      clinic_name: doctorData.clinic_name?.trim() || '',
      phone: doctorData.phone?.trim() || '',
      address: doctorData.address?.trim() || '',
      opening_balance: Number(doctorData.opening_balance) || 0,
      tooth_format: doctorData.tooth_format || 'number',
      created_at: new Date().toISOString(),
    }

    // Always update local storage
    const local = getLocalDoctors()
    local.unshift(newDoctor)
    saveLocalDoctors(local)

    if (isSupabaseConfigured) {
      try {
        const { data, error } = await supabase
          .from('doctors')
          .insert({
            id: newDoctor.id,
            lab_id: newDoctor.lab_id,
            name: newDoctor.name,
            clinic_name: newDoctor.clinic_name,
            phone: newDoctor.phone,
            address: newDoctor.address,
            opening_balance: newDoctor.opening_balance,
            tooth_format: newDoctor.tooth_format,
          })
          .select()
          .single()

        if (error) {
          console.error('Supabase doctor create error:', error)
        } else if (data) {
          return {
            id: data.id,
            lab_id: data.lab_id,
            name: data.name || '',
            clinic_name: data.clinic_name || '',
            phone: data.phone || '',
            address: data.address || '',
            opening_balance: Number(data.opening_balance) || 0,
            tooth_format: data.tooth_format || 'number',
            created_at: data.created_at,
          }
        }
      } catch (err) {
        console.error('Supabase insert exception:', err)
      }
    }

    return newDoctor
  },

  /**
   * Update an existing doctor
   */
  async updateDoctor(
    labId: string,
    doctorId: string,
    doctorData: Partial<Omit<Doctor, 'id' | 'lab_id'>>
  ): Promise<Doctor> {
    const local = getLocalDoctors()
    const existing = local.find((d) => d.id === doctorId)

    const merged: Doctor = {
      ...(existing as Doctor),
      id: doctorId,
      lab_id: labId,
      name: doctorData.name?.trim() ?? existing?.name ?? '',
      clinic_name: doctorData.clinic_name?.trim() ?? existing?.clinic_name ?? '',
      phone: doctorData.phone?.trim() ?? existing?.phone ?? '',
      address: doctorData.address?.trim() ?? existing?.address ?? '',
      opening_balance: Number(doctorData.opening_balance) || Number(existing?.opening_balance) || 0,
      tooth_format: doctorData.tooth_format ?? existing?.tooth_format ?? 'number',
      created_at: existing?.created_at ?? new Date().toISOString(),
    }

    const idx = local.findIndex((d) => d.id === doctorId)
    if (idx !== -1) {
      local[idx] = merged
    } else {
      local.unshift(merged)
    }
    saveLocalDoctors(local)

    if (isSupabaseConfigured) {
      try {
        const { data, error } = await supabase
          .from('doctors')
          .update({
            name: merged.name,
            clinic_name: merged.clinic_name,
            phone: merged.phone,
            address: merged.address,
            opening_balance: merged.opening_balance,
            tooth_format: merged.tooth_format,
          })
          .eq('id', doctorId)
          .select()
          .single()

        if (error) {
          console.error('Supabase updateDoctor error:', error)
        } else if (data) {
          return {
            id: data.id,
            lab_id: data.lab_id,
            name: data.name || '',
            clinic_name: data.clinic_name || '',
            phone: data.phone || '',
            address: data.address || '',
            opening_balance: Number(data.opening_balance) || 0,
            tooth_format: data.tooth_format || 'number',
            created_at: data.created_at,
          }
        }
      } catch (err) {
        console.error('Supabase updateDoctor exception:', err)
      }
    }

    return merged
  },

  /**
   * Fetch supply entries for a doctor
   */
  async getSupplies(labId: string, doctorId: string): Promise<DoctorSupply[]> {
    if (!isSupabaseConfigured) {
      const local = getLocalSupplies()
      return local.filter((s) => s.doctor_id === doctorId && (s.lab_id === labId || !labId))
    }

    try {
      const { data, error } = await supabase
        .from('doctor_supplies')
        .select('*')
        .eq('lab_id', labId)
        .eq('doctor_id', doctorId)
        .order('created_at', { ascending: true })

      if (error || !data) {
        console.warn('Supabase getSupplies fallback to local:', error)
        const local = getLocalSupplies()
        return local.filter((s) => s.doctor_id === doctorId && (s.lab_id === labId || !labId))
      }

      return data.map((s) => ({
        id: s.id,
        lab_id: s.lab_id,
        doctor_id: s.doctor_id,
        entry_date: s.entry_date,
        case_no: s.case_no || '',
        doctor_name: s.doctor_name || '',
        patient_name: s.patient_name || '',
        work_description: s.work_description || '',
        tooth_no: s.tooth_no || '',
        tooth_format: s.tooth_format || 'number',
        per_unit_charge: Number(s.per_unit_charge) || 0,
        unit_count: Number(s.unit_count) || 1,
        billing_amount: Number(s.billing_amount) || 0,
        delivery_date: s.delivery_date || null,
        remarks: s.remarks || '',
        created_at: s.created_at,
      }))
    } catch {
      const local = getLocalSupplies()
      return local.filter((s) => s.doctor_id === doctorId && (s.lab_id === labId || !labId))
    }
  },

  /**
   * Add a new supply entry
   */
  async addSupply(
    labId: string,
    doctorId: string,
    supplyData: Omit<DoctorSupply, 'id' | 'lab_id' | 'doctor_id'>
  ): Promise<DoctorSupply> {
    const newSupply: DoctorSupply = {
      id: crypto.randomUUID(),
      lab_id: labId,
      doctor_id: doctorId,
      entry_date: supplyData.entry_date || new Date().toISOString().split('T')[0],
      case_no: supplyData.case_no?.trim() || '',
      doctor_name: supplyData.doctor_name?.trim() || '',
      patient_name: supplyData.patient_name?.trim() || '',
      work_description: supplyData.work_description?.trim() || '',
      tooth_no: supplyData.tooth_no?.trim() || '',
      tooth_format: supplyData.tooth_format || 'number',
      per_unit_charge: Number(supplyData.per_unit_charge) || 0,
      unit_count: Number(supplyData.unit_count) || 1,
      billing_amount: Number(supplyData.billing_amount) || 0,
      delivery_date: supplyData.delivery_date || null,
      remarks: supplyData.remarks?.trim() || '',
      created_at: new Date().toISOString(),
    }

    const local = getLocalSupplies()
    local.unshift(newSupply)
    saveLocalSupplies(local)

    if (isSupabaseConfigured) {
      const { data, error } = await supabase
        .from('doctor_supplies')
        .insert({
          id: newSupply.id,
          lab_id: newSupply.lab_id,
          doctor_id: newSupply.doctor_id,
          entry_date: newSupply.entry_date,
          case_no: newSupply.case_no,
          doctor_name: newSupply.doctor_name,
          patient_name: newSupply.patient_name,
          work_description: newSupply.work_description,
          tooth_no: newSupply.tooth_no,
          tooth_format: newSupply.tooth_format,
          per_unit_charge: newSupply.per_unit_charge,
          unit_count: newSupply.unit_count,
          billing_amount: newSupply.billing_amount,
          delivery_date: newSupply.delivery_date,
          remarks: newSupply.remarks,
        })
        .select()
        .single()

      if (error) {
        console.error('Supabase addSupply error:', error)
        throw error
      }

      if (data) {
        return {
          id: data.id,
          lab_id: data.lab_id,
          doctor_id: data.doctor_id,
          entry_date: data.entry_date,
          case_no: data.case_no || '',
          doctor_name: data.doctor_name || '',
          patient_name: data.patient_name || '',
          work_description: data.work_description || '',
          tooth_no: data.tooth_no || '',
          tooth_format: data.tooth_format || 'number',
          per_unit_charge: Number(data.per_unit_charge) || 0,
          unit_count: Number(data.unit_count) || 1,
          billing_amount: Number(data.billing_amount) || 0,
          delivery_date: data.delivery_date || null,
          remarks: data.remarks || '',
          created_at: data.created_at,
        }
      }
    }

    return newSupply
  },

  /**
   * Update an existing supply entry (does not change its position/order)
   */
  async updateSupply(
    labId: string,
    supplyId: string,
    supplyData: Omit<DoctorSupply, 'id' | 'lab_id' | 'doctor_id'>
  ): Promise<DoctorSupply> {
    const local = getLocalSupplies()
    const existing = local.find((s) => s.id === supplyId)

    const merged: DoctorSupply = {
      ...(existing as DoctorSupply),
      id: supplyId,
      lab_id: labId,
      entry_date: supplyData.entry_date || existing?.entry_date || new Date().toISOString().split('T')[0],
      case_no: supplyData.case_no?.trim() ?? existing?.case_no ?? '',
      doctor_name: supplyData.doctor_name?.trim() ?? existing?.doctor_name ?? '',
      patient_name: supplyData.patient_name?.trim() ?? existing?.patient_name ?? '',
      work_description: supplyData.work_description?.trim() ?? existing?.work_description ?? '',
      tooth_no: supplyData.tooth_no?.trim() ?? existing?.tooth_no ?? '',
      tooth_format: existing?.tooth_format ?? supplyData.tooth_format ?? 'number',
      per_unit_charge: Number(supplyData.per_unit_charge) || Number(existing?.per_unit_charge) || 0,
      unit_count: Number(supplyData.unit_count) || Number(existing?.unit_count) || 1,
      billing_amount: Number(supplyData.billing_amount) || Number(existing?.billing_amount) || 0,
      delivery_date: supplyData.delivery_date ?? existing?.delivery_date ?? null,
      remarks: supplyData.remarks?.trim() ?? existing?.remarks ?? '',
    }

    const idx = local.findIndex((s) => s.id === supplyId)
    if (idx !== -1) {
      local[idx] = merged
    } else {
      local.unshift(merged)
    }
    saveLocalSupplies(local)

    if (isSupabaseConfigured) {
      const { data, error } = await supabase
        .from('doctor_supplies')
        .update({
          entry_date: merged.entry_date,
          case_no: merged.case_no,
          doctor_name: merged.doctor_name,
          patient_name: merged.patient_name,
          work_description: merged.work_description,
          tooth_no: merged.tooth_no,
          per_unit_charge: merged.per_unit_charge,
          unit_count: merged.unit_count,
          billing_amount: merged.billing_amount,
          delivery_date: merged.delivery_date,
          remarks: merged.remarks,
        })
        .eq('id', supplyId)
        .select()
        .single()

      if (error) {
        console.error('Supabase updateSupply error:', error)
        throw error
      }

      if (data) {
        return {
          ...merged,
          entry_date: data.entry_date,
          case_no: data.case_no || '',
          doctor_name: data.doctor_name || '',
          patient_name: data.patient_name || '',
          work_description: data.work_description || '',
          tooth_no: data.tooth_no || '',
          tooth_format: data.tooth_format || 'number',
          per_unit_charge: Number(data.per_unit_charge) || 0,
          unit_count: Number(data.unit_count) || 1,
          billing_amount: Number(data.billing_amount) || 0,
          delivery_date: data.delivery_date || null,
          remarks: data.remarks || '',
        }
      }
    }

    return merged
  },

  /**
   * Fetch payment entries for a doctor
   */
  async getPayments(labId: string, doctorId: string): Promise<DoctorPayment[]> {
    if (!isSupabaseConfigured) {
      const local = getLocalPayments()
      return local.filter((p) => p.doctor_id === doctorId && (p.lab_id === labId || !labId))
    }

    try {
      const { data, error } = await supabase
        .from('doctor_payments')
        .select('*')
        .eq('lab_id', labId)
        .eq('doctor_id', doctorId)
        .order('payment_date', { ascending: false })

      if (error || !data) {
        console.warn('Supabase getPayments fallback to local:', error)
        const local = getLocalPayments()
        return local.filter((p) => p.doctor_id === doctorId && (p.lab_id === labId || !labId))
      }

      return data.map((p) => ({
        id: p.id,
        lab_id: p.lab_id,
        doctor_id: p.doctor_id,
        payment_date: p.payment_date,
        amount: Number(p.amount) || 0,
        payment_mode: (p.payment_mode || 'Cash') as DoctorPayment['payment_mode'],
        remarks: p.remarks || '',
        created_at: p.created_at,
      }))
    } catch {
      const local = getLocalPayments()
      return local.filter((p) => p.doctor_id === doctorId && (p.lab_id === labId || !labId))
    }
  },

  /**
   * Delete a doctor and all associated data
   */
  async deleteDoctor(doctorId: string): Promise<void> {
    const local = getLocalDoctors()
    const updated = local.filter((d) => d.id !== doctorId)
    saveLocalDoctors(updated)

    if (isSupabaseConfigured) {
      try {
        await supabase.from('doctors').delete().eq('id', doctorId)
      } catch (err) {
        console.error('Supabase delete doctor error:', err)
      }
    }
  },

  /**
   * Delete a supply entry
   */
  async deleteSupply(supplyId: string): Promise<void> {
    const local = getLocalSupplies()
    const updated = local.filter((s) => s.id !== supplyId)
    saveLocalSupplies(updated)

    if (isSupabaseConfigured) {
      try {
        await supabase.from('doctor_supplies').delete().eq('id', supplyId)
      } catch (err) {
        console.error('Supabase delete supply error:', err)
      }
    }
  },

  /**
   * Add a new payment entry
   */
  async addPayment(
    labId: string,
    doctorId: string,
    paymentData: Omit<DoctorPayment, 'id' | 'lab_id' | 'doctor_id'>
  ): Promise<DoctorPayment> {
    const newPayment: DoctorPayment = {
      id: crypto.randomUUID(),
      lab_id: labId,
      doctor_id: doctorId,
      payment_date: paymentData.payment_date || new Date().toISOString().split('T')[0],
      amount: Number(paymentData.amount) || 0,
      payment_mode: paymentData.payment_mode || 'Cash',
      remarks: paymentData.remarks?.trim() || '',
      created_at: new Date().toISOString(),
    }

    const local = getLocalPayments()
    local.unshift(newPayment)
    saveLocalPayments(local)

    if (isSupabaseConfigured) {
      try {
        const { data, error } = await supabase
          .from('doctor_payments')
          .insert({
            id: newPayment.id,
            lab_id: newPayment.lab_id,
            doctor_id: newPayment.doctor_id,
            payment_date: newPayment.payment_date,
            amount: newPayment.amount,
            payment_mode: newPayment.payment_mode,
            remarks: newPayment.remarks,
          })
          .select()
          .single()

        if (error) {
          console.error('Supabase addPayment error:', error)
        } else if (data) {
          return {
            id: data.id,
            lab_id: data.lab_id,
            doctor_id: data.doctor_id,
            payment_date: data.payment_date,
            amount: Number(data.amount) || 0,
            payment_mode: (data.payment_mode || 'Cash') as DoctorPayment['payment_mode'],
            remarks: data.remarks || '',
            created_at: data.created_at,
          }
        }
      } catch (err) {
        console.error('Supabase addPayment exception:', err)
      }
    }

    return newPayment
  },

  /**
   * Update an existing payment entry (does not change its position/order)
   */
  async updatePayment(
    labId: string,
    paymentId: string,
    paymentData: Omit<DoctorPayment, 'id' | 'lab_id' | 'doctor_id'>
  ): Promise<DoctorPayment> {
    const local = getLocalPayments()
    const existing = local.find((p) => p.id === paymentId)

    const merged: DoctorPayment = {
      ...(existing as DoctorPayment),
      id: paymentId,
      lab_id: labId,
      payment_date: paymentData.payment_date || existing?.payment_date || new Date().toISOString().split('T')[0],
      amount: Number(paymentData.amount) || Number(existing?.amount) || 0,
      payment_mode: (paymentData.payment_mode || existing?.payment_mode || 'Cash') as DoctorPayment['payment_mode'],
      remarks: paymentData.remarks?.trim() ?? existing?.remarks ?? '',
    }

    const idx = local.findIndex((p) => p.id === paymentId)
    if (idx !== -1) {
      local[idx] = merged
    } else {
      local.unshift(merged)
    }
    saveLocalPayments(local)

    if (isSupabaseConfigured) {
      try {
        const { data, error } = await supabase
          .from('doctor_payments')
          .update({
            payment_date: merged.payment_date,
            amount: merged.amount,
            payment_mode: merged.payment_mode,
            remarks: merged.remarks,
          })
          .eq('id', paymentId)
          .select()
          .single()

        if (error) {
          console.error('Supabase updatePayment error:', error)
        } else if (data) {
          return {
            id: data.id,
            lab_id: data.lab_id,
            doctor_id: data.doctor_id,
            payment_date: data.payment_date,
            amount: Number(data.amount) || 0,
            payment_mode: (data.payment_mode || 'Cash') as DoctorPayment['payment_mode'],
            remarks: data.remarks || '',
            created_at: data.created_at,
          }
        }
      } catch (err) {
        console.error('Supabase updatePayment exception:', err)
      }
    }

    return merged
  },

  /**
   * Delete a payment entry
   */
  async deletePayment(paymentId: string): Promise<void> {
    const local = getLocalPayments()
    const updated = local.filter((p) => p.id !== paymentId)
    saveLocalPayments(updated)

    if (isSupabaseConfigured) {
      try {
        await supabase.from('doctor_payments').delete().eq('id', paymentId)
      } catch (err) {
        console.error('Supabase delete payment error:', err)
      }
    }
  },
}

/**
 * Per-lab doctor counts for Super Admin dashboard
 * (total doctors + doctors created this calendar month).
 */
export async function getDoctorCounts(labIds: string[]): Promise<Record<string, { total: number; thisMonth: number }>> {
  if (!isSupabaseConfigured || labIds.length === 0) return {}

  const now = new Date()
  const monthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`

  const { data, error } = await supabase
    .from('doctors')
    .select('lab_id, created_at')
    .in('lab_id', labIds)

  if (error) throw error

  const result: Record<string, { total: number; thisMonth: number }> = {}
  for (const id of labIds) result[id] = { total: 0, thisMonth: 0 }

  for (const row of data || []) {
    const r = result[row.lab_id]
    if (r) {
      r.total++
      if (row.created_at && row.created_at.slice(0, 7) === monthPrefix) {
        r.thisMonth++
      }
    }
  }

  return result
}

/**
 * Global doctor counts for Super Admin dashboard
 * (doctors across all labs, and created this calendar month).
 */
export async function getGlobalDoctorCounts(): Promise<{ total: number; thisMonth: number }> {
  if (!isSupabaseConfigured) return { total: 0, thisMonth: 0 }

  const now = new Date()
  const monthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`

  const { data, error } = await supabase
    .from('doctors')
    .select('created_at')

  if (error) throw error

  const doctors = data || []
  const total = doctors.length
  const thisMonth = doctors.filter((d) => d.created_at?.slice(0, 7) === monthPrefix).length

  return { total, thisMonth }
}
