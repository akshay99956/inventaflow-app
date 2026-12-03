CREATE OR REPLACE FUNCTION public.hash_pin(pin text) RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public', 'extensions' AS $$
BEGIN
  IF pin !~ '^[0-9]{6}$' THEN RAISE EXCEPTION 'Invalid PIN format: must be exactly 6 digits'; END IF;
  RETURN extensions.crypt(pin, extensions.gen_salt('bf', 8));
END; $$;

CREATE OR REPLACE FUNCTION public.set_user_pin(user_uuid uuid, new_pin text) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public', 'extensions' AS $$
DECLARE hashed TEXT;
BEGIN
  IF auth.uid() IS NULL OR auth.uid() != user_uuid THEN
    RAISE EXCEPTION 'Unauthorized: cannot set PIN for another user';
  END IF;
  IF new_pin !~ '^[0-9]{6}$' THEN RAISE EXCEPTION 'Invalid PIN format: must be exactly 6 digits'; END IF;
  hashed := extensions.crypt(new_pin, extensions.gen_salt('bf', 8));
  INSERT INTO public.user_pins (user_id, pin_hash, updated_at) VALUES (user_uuid, hashed, now())
  ON CONFLICT (user_id) DO UPDATE SET pin_hash = hashed, updated_at = now();
  RETURN TRUE;
END; $$;

CREATE OR REPLACE FUNCTION public.verify_pin(user_uuid uuid, input_pin text) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public', 'extensions' AS $$
DECLARE stored_hash TEXT;
BEGIN
  IF NOT (auth.role() = 'service_role' OR (auth.uid() IS NOT NULL AND auth.uid() = user_uuid)) THEN
    RETURN FALSE;
  END IF;
  IF input_pin !~ '^[0-9]{6}$' THEN RETURN FALSE; END IF;
  SELECT pin_hash INTO stored_hash FROM public.user_pins WHERE user_id = user_uuid;
  IF stored_hash IS NULL THEN RETURN FALSE; END IF;
  RETURN stored_hash = extensions.crypt(input_pin, stored_hash);
END; $$;

REVOKE EXECUTE ON FUNCTION public.hash_pin(text) FROM public, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.set_user_pin(uuid, text) FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.verify_pin(uuid, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.set_user_pin(uuid, text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.verify_pin(uuid, text) TO authenticated, service_role;

UPDATE public.profiles p SET pin_enabled = false
WHERE pin_enabled = true AND NOT EXISTS (SELECT 1 FROM public.user_pins u WHERE u.user_id = p.user_id);