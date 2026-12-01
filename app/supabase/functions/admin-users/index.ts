// Supabase Edge Function: admin-only user creation and password reset.
// Deploy: supabase functions deploy admin-users
// Passwords can only be set with the service-role key, which must NEVER be in the browser.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4';

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type' };
const strong = (p: string) => typeof p === 'string' && p.length >= 8 && /[a-z]/.test(p) && /[A-Z]/.test(p) && /\d/.test(p);
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const token = (req.headers.get('Authorization') || '').replace('Bearer ', '');
    const { data: { user } } = await admin.auth.getUser(token);
    if (!user) return json({ error: 'Not signed in' }, 401);

    // Verify the caller is an active Super Administrator
    const { data: me } = await admin.from('profiles').select('role,is_active').eq('id', user.id).single();
    if (!me?.is_active || me.role !== 'super_admin') return json({ error: 'Only Super Administrators can do this' }, 403);

    const b = await req.json();

    if (b.action === 'set_password') {
      if (!strong(b.password)) return json({ error: 'Password needs 8+ characters with upper, lower case and a number' }, 400);
      const { error } = await admin.auth.admin.updateUserById(b.user_id, {
        password: b.password, user_metadata: { must_change_password: !!b.must_change },
      });
      if (error) return json({ error: error.message }, 400);
      // The password itself is never logged.
      await admin.from('audit_logs').insert({ user_id: user.id, action: 'PASSWORD_RESET', entity: 'profiles', entity_id: b.user_id, details: { must_change: !!b.must_change } });
      return json({ ok: true });
    }

    if (b.action === 'create_user') {
      if (!strong(b.password)) return json({ error: 'Weak temporary password' }, 400);
      if (!['super_admin', 'manager', 'cashier', 'inventory_officer', 'accountant'].includes(b.role)) return json({ error: 'Invalid role' }, 400);
      const { data, error } = await admin.auth.admin.createUser({
        email: b.email, password: b.password, email_confirm: true,
        user_metadata: { full_name: b.full_name, must_change_password: true },
      });
      if (error) return json({ error: error.message }, 400);
      await admin.from('profiles').update({ role: b.role }).eq('id', data.user.id); // profile row made by trigger
      await admin.from('audit_logs').insert({ user_id: user.id, action: 'USER_CREATED', entity: 'profiles', entity_id: data.user.id, details: { role: b.role } });
      return json({ ok: true, user_id: data.user.id });
    }
    if (b.action === 'delete_user') {
      if (b.user_id === user.id) return json({ error: 'You cannot delete your own account' }, 400);
      const { count } = await admin.from('sales').select('id', { count: 'exact', head: true }).eq('cashier_id', b.user_id);
      if (count) return json({ error: 'This user has sales on record. Disable the account instead.' }, 400);
      const { error } = await admin.auth.admin.deleteUser(b.user_id); // DB trigger blocks deleting the last Super Admin
      if (error) return json({ error: error.message }, 400);
      await admin.from('audit_logs').insert({ user_id: user.id, action: 'USER_DELETED', entity: 'profiles', entity_id: b.user_id });
      return json({ ok: true });
    }
    return json({ error: 'Unknown action' }, 400);
  } catch (e) { return json({ error: String(e) }, 500); }
});
