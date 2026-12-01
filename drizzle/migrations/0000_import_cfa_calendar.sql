CREATE TYPE public.app_role AS ENUM ('admin');
CREATE TABLE public.user_roles (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE, role public.app_role NOT NULL, UNIQUE(user_id,role));
GRANT SELECT ON public.user_roles TO authenticated; GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE FUNCTION public.has_role(_user_id uuid, _role public.app_role) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$ SELECT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=_user_id AND role=_role) $$;
REVOKE ALL ON FUNCTION public.has_role(uuid,public.app_role) FROM PUBLIC, anon; GRANT EXECUTE ON FUNCTION public.has_role(uuid,public.app_role) TO authenticated,service_role;
CREATE POLICY own_roles ON public.user_roles FOR SELECT TO authenticated USING (user_id=(select auth.uid()));
CREATE TABLE public.admin_access (email text PRIMARY KEY, created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT,INSERT,DELETE ON public.admin_access TO authenticated; GRANT ALL ON public.admin_access TO service_role;
ALTER TABLE public.admin_access ENABLE ROW LEVEL SECURITY;
CREATE POLICY admins_read_access ON public.admin_access FOR SELECT TO authenticated USING((select public.has_role((select auth.uid()),'admin')));
CREATE POLICY admins_add_access ON public.admin_access FOR INSERT TO authenticated WITH CHECK((select public.has_role((select auth.uid()),'admin')));
CREATE TABLE public.services (service_date date PRIMARY KEY, content jsonb NOT NULL, updated_at timestamptz NOT NULL DEFAULT now(), updated_by uuid);
GRANT SELECT ON public.services TO anon; GRANT SELECT,INSERT,UPDATE,DELETE ON public.services TO authenticated; GRANT ALL ON public.services TO service_role;
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
CREATE POLICY public_calendar ON public.services FOR SELECT TO anon,authenticated USING(true);
CREATE POLICY admins_insert_services ON public.services FOR INSERT TO authenticated WITH CHECK((select public.has_role((select auth.uid()),'admin')));
CREATE POLICY admins_update_services ON public.services FOR UPDATE TO authenticated USING((select public.has_role((select auth.uid()),'admin'))) WITH CHECK((select public.has_role((select auth.uid()),'admin')));
CREATE POLICY admins_delete_services ON public.services FOR DELETE TO authenticated USING((select public.has_role((select auth.uid()),'admin')));
CREATE FUNCTION public.claim_admin_access() RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE verified_email text;
BEGIN
 SELECT lower(email) INTO verified_email FROM auth.users WHERE id=auth.uid() AND email_confirmed_at IS NOT NULL;
 IF verified_email IS NULL THEN RETURN false; END IF;
 IF EXISTS(SELECT 1 FROM public.admin_access WHERE lower(email)=verified_email) THEN
 INSERT INTO public.user_roles(user_id,role) VALUES(auth.uid(),'admin') ON CONFLICT DO NOTHING; RETURN true;
 END IF;
 RETURN public.has_role(auth.uid(),'admin');
END $$;
REVOKE ALL ON FUNCTION public.claim_admin_access() FROM PUBLIC,anon; GRANT EXECUTE ON FUNCTION public.claim_admin_access() TO authenticated;
CREATE FUNCTION public.revoke_admin_access(target_email text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
 IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Acceso denegado'; END IF;
 IF EXISTS(SELECT 1 FROM auth.users WHERE id=auth.uid() AND lower(email)=lower(target_email)) THEN RAISE EXCEPTION 'No puedes quitar tu propio acceso'; END IF;
 DELETE FROM public.user_roles WHERE user_id IN(SELECT id FROM auth.users WHERE lower(email)=lower(target_email)) AND role='admin';
 DELETE FROM public.admin_access WHERE email=lower(target_email);
END $$;
REVOKE ALL ON FUNCTION public.revoke_admin_access(text) FROM PUBLIC,anon; GRANT EXECUTE ON FUNCTION public.revoke_admin_access(text) TO authenticated;
CREATE FUNCTION public.save_service(_date date, _content jsonb, _original_date date DEFAULT NULL, _expected_updated_at timestamptz DEFAULT NULL) RETURNS timestamptz LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE current_version timestamptz; next_version timestamptz := clock_timestamp();
BEGIN
 IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Acceso denegado'; END IF;
 IF _original_date IS NOT NULL THEN
  SELECT updated_at INTO current_version FROM public.services WHERE service_date=_original_date FOR UPDATE;
  IF NOT FOUND OR current_version IS DISTINCT FROM _expected_updated_at THEN RAISE EXCEPTION 'La lista cambió. Ciérrala y vuelve a abrirla antes de guardar.'; END IF;
  IF _date = _original_date THEN
   UPDATE public.services SET content=_content,updated_at=next_version,updated_by=auth.uid() WHERE service_date=_original_date;
   RETURN next_version;
  END IF;
 END IF;
 INSERT INTO public.services(service_date,content,updated_at,updated_by) VALUES(_date,_content,next_version,auth.uid());
 IF _original_date IS NOT NULL THEN DELETE FROM public.services WHERE service_date=_original_date; END IF;
 RETURN next_version;
END $$;
REVOKE ALL ON FUNCTION public.save_service(date,jsonb,date,timestamptz) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.save_service(date,jsonb,date,timestamptz) TO authenticated;