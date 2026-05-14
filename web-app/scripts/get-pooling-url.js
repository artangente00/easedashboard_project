#!/usr/bin/env node
/**
 * Script to help get the correct connection pooling URL from Supabase
 * This will guide you through getting the URL from the Supabase dashboard
 */

console.log('🔗 Getting Connection Pooling URL from Supabase\n')
console.log('Follow these steps:\n')
console.log('1. Open your browser and go to:')
console.log('   https://app.supabase.com/project/ypkvixtdgvaxjwvjljkg/settings/database\n')
console.log('2. Scroll down to the "Connection string" section\n')
console.log('3. Click the "Connection pooling" tab (NOT "URI")\n')
console.log('4. Select "Session mode" (port 6543)\n')
console.log('5. You should see a connection string like:')
console.log('   postgresql://postgres.ypkvixtdgvaxjwvjljkg:[YOUR-PASSWORD]@aws-0-[REGION].pooler.supabase.com:6543/postgres?pgbouncer=true\n')
console.log('6. Copy that entire connection string\n')
console.log('7. Replace [YOUR-PASSWORD] with: Timkayla53333\n')
console.log('8. The final URL should look like:')
console.log('   postgresql://postgres.ypkvixtdgvaxjwvjljkg:Timkayla53333@aws-0-[REGION].pooler.supabase.com:6543/postgres?pgbouncer=true\n')
console.log('9. Update your .env.local file with this URL\n')
console.log('10. Test with: node scripts/diagnose-500-errors.js\n')
console.log('\n💡 The [REGION] part is specific to your Supabase project.')
console.log('   Common regions are: us-east-1, us-west-1, eu-west-1, ap-southeast-1')
console.log('   But you need to get the exact one from your Supabase dashboard.\n')

