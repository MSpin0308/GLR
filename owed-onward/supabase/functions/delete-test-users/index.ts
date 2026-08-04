import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Test user IDs to delete
const TEST_USER_IDS = [
  '43cb3f10-7ad3-48d1-aa1f-1ababc8ac900', // admin@judgmentrecovery.com
  '83ce2c11-8ebf-4a5c-a7a8-4ef0524decfd', // staff@judgmentrecovery.com
];

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log('Starting test user deletion...');
    
    // Create Supabase admin client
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

    const results: { userId: string; status: string; error?: string }[] = [];

    for (const userId of TEST_USER_IDS) {
      console.log(`Processing user ${userId}...`);
      
      try {
        // Step 1: Delete from organization_members
        const { error: orgMemberError } = await supabaseAdmin
          .from('organization_members')
          .delete()
          .eq('user_id', userId);
        
        if (orgMemberError) {
          console.log(`org_members delete error for ${userId}:`, orgMemberError.message);
        } else {
          console.log(`Deleted org_members for ${userId}`);
        }

        // Step 2: Delete from user_roles
        const { error: roleError } = await supabaseAdmin
          .from('user_roles')
          .delete()
          .eq('user_id', userId);
        
        if (roleError) {
          console.log(`user_roles delete error for ${userId}:`, roleError.message);
        } else {
          console.log(`Deleted user_roles for ${userId}`);
        }

        // Step 3: Delete from profiles
        const { error: profileError } = await supabaseAdmin
          .from('profiles')
          .delete()
          .eq('id', userId);
        
        if (profileError) {
          console.log(`profiles delete error for ${userId}:`, profileError.message);
        } else {
          console.log(`Deleted profile for ${userId}`);
        }

        // Step 4: Delete from auth.users using admin API
        const { error: authError } = await supabaseAdmin.auth.admin.deleteUser(userId);
        
        if (authError) {
          console.log(`auth.users delete error for ${userId}:`, authError.message);
          results.push({ userId, status: 'partial', error: authError.message });
        } else {
          console.log(`Deleted auth user ${userId}`);
          results.push({ userId, status: 'deleted' });
        }

      } catch (userError) {
        console.error(`Error processing user ${userId}:`, userError);
        results.push({ 
          userId, 
          status: 'error', 
          error: userError instanceof Error ? userError.message : 'Unknown error' 
        });
      }
    }

    console.log('Test user deletion complete. Results:', results);

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Test user deletion completed',
        results,
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    );

  } catch (error) {
    console.error('Error in delete-test-users function:', error);
    return new Response(
      JSON.stringify({
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      }
    );
  }
});
