'use client'

export default function TestPage() {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold mb-4">Application Test Page</h1>
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 space-y-4">
          <div>
            <h2 className="font-semibold mb-2">Environment Check:</h2>
            <ul className="list-disc list-inside space-y-1">
              <li>Supabase URL: {process.env.NEXT_PUBLIC_SUPABASE_URL ? '✅ Set' : '❌ Missing'}</li>
              <li>Supabase Key: {process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ? '✅ Set' : '❌ Missing'}</li>
            </ul>
          </div>
          <div>
            <h2 className="font-semibold mb-2">If you can see this page:</h2>
            <p className="text-gray-600 dark:text-gray-400">
              ✅ Next.js is working<br/>
              ✅ React is rendering<br/>
              ✅ Basic routing works
            </p>
          </div>
          <div>
            <a href="/dashboard" className="text-blue-600 hover:underline">
              Try Dashboard →
            </a>
          </div>
        </div>
      </div>
    </div>
  )
}





