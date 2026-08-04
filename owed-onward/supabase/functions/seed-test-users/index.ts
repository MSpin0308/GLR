import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.76.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface TestUser {
  email: string;
  password: string;
  fullName: string;
  role: 'admin' | 'staff' | 'creditor' | 'debtor';
}

const TEST_USERS: TestUser[] = [
  {
    email: 'admin@judgmentrecovery.com',
    password: 'TestPass123!',
    fullName: 'Admin User',
    role: 'admin',
  },
  {
    email: 'staff@judgmentrecovery.com',
    password: 'TestPass123!',
    fullName: 'Staff User',
    role: 'staff',
  },
  {
    email: 'creditor@judgmentrecovery.com',
    password: 'TestPass123!',
    fullName: 'Creditor User',
    role: 'creditor',
  },
  {
    email: 'debtor@judgmentrecovery.com',
    password: 'TestPass123!',
    fullName: 'Debtor User',
    role: 'debtor',
  },
];

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Create Supabase client with service role key
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      }
    );

    console.log('Starting test user seeding...');

    const results = [];

    for (const user of TEST_USERS) {
      console.log(`Processing user: ${user.email}`);

      // Check if user already exists
      const { data: existingUser } = await supabaseAdmin.auth.admin.listUsers();
      const userExists = existingUser?.users.some((u) => u.email === user.email);

      if (userExists) {
        console.log(`User ${user.email} already exists, skipping...`);
        results.push({
          email: user.email,
          status: 'skipped',
          message: 'User already exists',
        });
        continue;
      }

      // Create user via Auth Admin API
      const { data: authUser, error: authError } = await supabaseAdmin.auth.admin.createUser({
        email: user.email,
        password: user.password,
        email_confirm: true,
        user_metadata: {
          full_name: user.fullName,
        },
      });

      if (authError || !authUser.user) {
        console.error(`Failed to create auth user ${user.email}:`, authError);
        results.push({
          email: user.email,
          status: 'error',
          message: authError?.message || 'Failed to create user',
        });
        continue;
      }

      console.log(`Created auth user: ${user.email} with ID: ${authUser.user.id}`);

      // Insert into profiles table
      const { error: profileError } = await supabaseAdmin
        .from('profiles')
        .insert({
          id: authUser.user.id,
          full_name: user.fullName,
          email: user.email,
        });

      if (profileError) {
        console.error(`Failed to create profile for ${user.email}:`, profileError);
      }

      // Insert role into user_roles table
      const { error: roleError } = await supabaseAdmin
        .from('user_roles')
        .insert({
          user_id: authUser.user.id,
          role: user.role,
        });

      if (roleError) {
        console.error(`Failed to assign role for ${user.email}:`, roleError);
        results.push({
          email: user.email,
          status: 'partial',
          message: 'User created but role assignment failed',
        });
        continue;
      }

      console.log(`Successfully created ${user.email} with role ${user.role}`);
      results.push({
        email: user.email,
        role: user.role,
        status: 'success',
        message: 'User created successfully',
      });
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Test user seeding completed',
        results,
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    console.error('Error in seed-test-users:', error);
    return new Response(
      JSON.stringify({
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error occurred',
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
