-- Tooth number format: 'number' (e.g. 11, 46) or 'quadrant' (plus-shaped chart).
--
-- doctors.tooth_format        -> format used for NEW supply entries of this doctor
-- doctor_supplies.tooth_format -> format the entry was created in; it never changes,
--                                 so switching a doctor does not alter old entries
--
-- Existing rows default to 'number', so nothing already saved looks different.
-- tooth_no itself keeps the same two-digit notation in both formats.

ALTER TABLE public.doctors
  ADD COLUMN IF NOT EXISTS tooth_format TEXT NOT NULL DEFAULT 'number'
  CHECK (tooth_format IN ('number', 'quadrant'));

ALTER TABLE public.doctor_supplies
  ADD COLUMN IF NOT EXISTS tooth_format TEXT NOT NULL DEFAULT 'number'
  CHECK (tooth_format IN ('number', 'quadrant'));
