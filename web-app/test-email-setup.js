/**
 * Quick test script to verify Resend email setup
 * Run with: node test-email-setup.js
 */

require('dotenv').config({ path: '.env.local' })

const { Resend } = require('resend')

async function testEmailSetup() {
  console.log('🔍 Testing Resend Email Setup...\n')
  
  // Check environment variables
  const apiKey = process.env.RESEND_API_KEY
  const fromEmail = process.env.RESEND_FROM_EMAIL
  
  console.log('Environment Variables:')
  console.log(`  RESEND_API_KEY: ${apiKey ? apiKey.substring(0, 10) + '...' : '❌ NOT SET'}`)
  console.log(`  RESEND_FROM_EMAIL: ${fromEmail || '❌ NOT SET'}`)
  console.log('')
  
  if (!apiKey) {
    console.error('❌ RESEND_API_KEY is not set in .env.local')
    console.error('   Please add: RESEND_API_KEY=re_your_key_here')
    process.exit(1)
  }
  
  if (!fromEmail) {
    console.warn('⚠️  RESEND_FROM_EMAIL is not set, will use onboarding@resend.dev')
  }
  
  // Test Resend client
  try {
    const resend = new Resend(apiKey)
    
    console.log('📧 Sending test email...')
    console.log(`   From: ${fromEmail || 'onboarding@resend.dev'}`)
    console.log(`   To: ${process.argv[2] || 'tpfund@easeca.com'}`)
    console.log('')
    
    const { data, error } = await resend.emails.send({
      from: fromEmail || 'onboarding@resend.dev',
      to: process.argv[2] || 'tpfund@easeca.com',
      subject: 'Test Email from BSA Risk Assessment',
      html: `
        <h1>Test Email</h1>
        <p>This is a test email to verify your Resend setup is working correctly.</p>
        <p>If you received this, your email configuration is working! ✅</p>
      `,
      text: 'This is a test email to verify your Resend setup is working correctly.',
    })
    
    if (error) {
      console.error('❌ Error sending email:')
      console.error('   ', error)
      process.exit(1)
    }
    
    if (data) {
      console.log('✅ Email sent successfully!')
      console.log('   Email ID:', data.id)
      console.log('')
      console.log('📬 Check your inbox (and spam folder) for the test email.')
      console.log('📊 Check Resend dashboard: https://resend.com/emails')
    }
  } catch (error) {
    console.error('❌ Exception occurred:')
    console.error('   ', error.message)
    if (error.stack) {
      console.error('   ', error.stack)
    }
    process.exit(1)
  }
}

testEmailSetup()



