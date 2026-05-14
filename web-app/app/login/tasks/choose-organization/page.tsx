import { redirect } from 'next/navigation'

/**
 * Organization selection is not needed with Cognito auth.
 * Redirect to dashboard.
 */
export default function ChooseOrganizationPage() {
  redirect('/dashboard')
}
