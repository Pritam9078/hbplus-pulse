/**
 * Secure Initial Super Admin Bootstrap Script (Server-side only)
 * Usage:
 *   SUPABASE_URL=https://xxx.supabase.co SUPABASE_SECRET_KEY=sb_secret_... SUPER_ADMIN_EMAIL=you@hbplus.fit node scripts/bootstrap-super-admin.mjs
 *
 * Never commit SUPABASE_SECRET_KEY or expose it in EXPO_PUBLIC_* variables.
 */
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.SUPABASE_URL;
const secretKey = process.env.SUPABASE_SECRET_KEY;
const email = process.env.SUPER_ADMIN_EMAIL?.trim().toLowerCase();
const fullName = process.env.SUPER_ADMIN_NAME?.trim() || 'HB+ Super Admin';

if (!supabaseUrl || !secretKey || !email) {
  console.error(
    'Missing required env vars: SUPABASE_URL, SUPABASE_SECRET_KEY, SUPER_ADMIN_EMAIL'
  );
  process.exit(1);
}

if (!email.endsWith('@hbplus.fit')) {
  console.error('SUPER_ADMIN_EMAIL must belong to @hbplus.fit');
  process.exit(1);
}

const admin = createClient(supabaseUrl, secretKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

async function run() {
  const { data: usersData, error: listErr } = await admin.auth.admin.listUsers();
  if (listErr) throw listErr;

  let user = usersData.users.find((u) => u.email?.toLowerCase() === email);
  if (!user) {
    const tempPassword =
      process.env.SUPER_ADMIN_PASSWORD ||
      `HBPlus#${Math.random().toString(36).slice(2, 10)}!9`;
    const { data: created, error: createErr } = await admin.auth.admin.createUser({
      email,
      password: tempPassword,
      email_confirm: true,
      user_metadata: { full_name: fullName },
    });
    if (createErr) throw createErr;
    user = created.user;
    console.log(`Created auth user for ${email}.`);
  }

  const { data: roleRow, error: roleErr } = await admin
    .from('roles')
    .select('id')
    .eq('slug', 'super_admin')
    .single();
  if (roleErr) throw roleErr;

  const { data: deptRow } = await admin
    .from('departments')
    .select('id')
    .eq('slug', 'administration')
    .maybeSingle();

  const { error: profileErr } = await admin.from('profiles').upsert({
    id: user.id,
    email,
    full_name: fullName,
    department_id: deptRow?.id ?? null,
    status: 'active',
  });
  if (profileErr) throw profileErr;

  const { error: assignErr } = await admin
    .from('user_roles')
    .upsert({ user_id: user.id, role_id: roleRow.id }, { onConflict: 'user_id,role_id' });
  if (assignErr) throw assignErr;

  await admin.from('audit_logs').insert({
    actor_id: user.id,
    action: 'super_admin.bootstrapped',
    target_table: 'profiles',
    target_id: user.id,
    outcome: 'success',
    metadata: { email },
  });

  console.log(`Bootstrapped Super Admin cleanly for ${email} (id: ${user.id}).`);
}

run().catch((err) => {
  console.error('Bootstrap failed:', err.message ?? err);
  process.exit(1);
});
