import { redirect } from 'next/navigation'

/**
 * Sign-up is not available with Cognito.
 * Users are pre-provisioned by administrators.
 * Redirect to login page.
 */
export default function SignUpPage() {
  redirect('/login')
}
