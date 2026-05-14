/**
 * Generate a secure encryption key for credentials
 * Run: node scripts/generate-encryption-key.js
 */

const crypto = require('crypto')

const key = crypto.randomBytes(32).toString('hex')

console.log('\n✅ Generated Encryption Key:')
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
console.log(key)
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
console.log('\n📝 Add this to your .env.local file:')
console.log(`CREDENTIALS_ENCRYPTION_KEY=${key}`)
console.log('\n⚠️  IMPORTANT:')
console.log('  - NEVER commit this key to git')
console.log('  - Store it securely (password manager)')
console.log('  - Use different keys for dev and production')
console.log('  - Never change it after storing credentials\n')





