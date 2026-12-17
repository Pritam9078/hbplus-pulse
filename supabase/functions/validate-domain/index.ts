// Supabase Edge Function: Server-side verified email & @hbplus.fit domain guard
// Deploy with: supabase functions deploy validate-domain

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const ALLOWED_DOMAIN = (Deno.env.get('ALLOWED_EMAIL_DOMAIN') ?? 'hbplus.fit').toLowerCase();

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(
        JSON.stringify({ allowed: false, reason: 'Missing authorization header' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';

    const userClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const {
      data: { user },
      error: userError,
    } = await userClient.auth.getUser();

    if (userError || !user) {
      return new Response(
        JSON.stringify({ allowed: false, reason: 'Invalid session' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const email = (user.email ?? '').trim().toLowerCase();
    const domain = email.split('@')[1] ?? '';
    const isVerified = Boolean(user.email_confirmed_at);

    if (!isVerified || domain !== ALLOWED_DOMAIN) {
      if (serviceKey) {
        const adminClient = createClient(supabaseUrl, serviceKey, {
          auth: { autoRefreshToken: false, persistSession: false },
        });
        await adminClient.from('audit_logs').insert({
          actor_id: null,
          action: 'auth.domain_rejected',
          target_table: 'auth.users',
          target_id: user.id,
          outcome: 'denied',
          metadata: { email, domain, isVerified },
        });
      }

      return new Response(
        JSON.stringify({
          allowed: false,
          message: 'Access restricted. Please login using your official HB+ email address.',
        }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    return new Response(
      JSON.stringify({ allowed: true, email }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ allowed: false, error: (err as Error).message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
