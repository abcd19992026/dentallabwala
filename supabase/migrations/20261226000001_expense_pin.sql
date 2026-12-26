-- Optional per-lab PIN for the Expenses screen.
--
-- A lab with a row here is asked for the PIN; other labs see no change.
-- Only a bcrypt hash is stored. PINs are set directly in the database and
-- are never committed to the repository.
--
--   INSERT INTO public.lab_expense_pins (lab_id, pin_hash)
--   VALUES ('<lab id>', extensions.crypt('<pin>', extensions.gen_salt('bf')))
--   ON CONFLICT (lab_id) DO UPDATE SET pin_hash = EXCLUDED.pin_hash;
--
-- This is a screen lock: access to expense data is still governed by the
-- existing row level security on the lab login.

CREATE TABLE IF NOT EXISTS public.lab_expense_pins (
    lab_id   UUID PRIMARY KEY REFERENCES public.labs (id) ON DELETE CASCADE,
    pin_hash TEXT NOT NULL
);

-- No policies: the hash can only be reached through the functions below.
ALTER TABLE public.lab_expense_pins ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.lab_expense_pins FROM anon, authenticated;

CREATE OR REPLACE FUNCTION public.expense_pin_required()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM public.lab_expense_pins WHERE lab_id = public.get_my_lab_id());
$$;

CREATE OR REPLACE FUNCTION public.verify_expense_pin(p_pin text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, extensions
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.lab_expense_pins
    WHERE lab_id = public.get_my_lab_id() AND pin_hash = crypt(p_pin, pin_hash)
  );
$$;

REVOKE EXECUTE ON FUNCTION public.expense_pin_required() FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.verify_expense_pin(text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.expense_pin_required() TO authenticated;
GRANT EXECUTE ON FUNCTION public.verify_expense_pin(text) TO authenticated;
