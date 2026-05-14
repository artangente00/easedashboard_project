'use client'

import { useState } from 'react'
import Layout from '@/components/Layout'
import Header from '@/components/Header'

export default function TestScraperPage() {
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<any>(null)
  const [error, setError] = useState<string | null>(null)

  const testScraper = async () => {
    setLoading(true)
    setError(null)
    setResult(null)

    try {
      const response = await fetch('/api/test-scraper')

      const data = await response.json()
      
      if (!response.ok) {
        throw new Error(data.error || 'Failed to scrape')
      }

      setResult(data)
    } catch (err: any) {
      setError(err.message || 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Layout>
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header 
          title="Test Compliance Feed Scraper"
          subtitle="Click the button below to test scraping all compliance news sources"
        />
        
        <div className="flex-1 overflow-y-auto p-8">
          <div className="max-w-4xl mx-auto">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-8">
              
              <div className="mb-6">
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                  What This Does
                </h2>
                <p className="text-gray-600 dark:text-gray-400">
                  This will scrape all active compliance news sources (RSS feeds and Apify sources) 
                  and save the items to your database. This is the same job that runs automatically 
                  every day at 8 AM UTC.
                </p>
              </div>

              <button
                onClick={testScraper}
                disabled={loading}
                className="w-full px-6 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white rounded-lg font-medium transition-colors mb-6"
              >
                {loading ? 'Scraping... Please wait (this may take a minute)' : '🚀 Start Scraping Now'}
              </button>

              {error && (
                <div className="mb-6 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
                  <h3 className="text-red-800 dark:text-red-200 font-semibold mb-2">Error</h3>
                  <p className="text-red-600 dark:text-red-300">{error}</p>
                </div>
              )}

              {result && (
                <div className="space-y-4">
                  <div className={`p-4 rounded-lg border ${
                    result.success 
                      ? 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800'
                      : 'bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-800'
                  }`}>
                    <h3 className={`font-semibold mb-2 ${
                      result.success 
                        ? 'text-green-800 dark:text-green-200'
                        : 'text-yellow-800 dark:text-yellow-200'
                    }`}>
                      {result.success ? '✅ Success!' : '⚠️ Completed with issues'}
                    </h3>
                    
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
                      <div>
                        <div className="text-sm text-gray-600 dark:text-gray-400">Sources</div>
                        <div className="text-2xl font-bold text-gray-900 dark:text-white">
                          {result.totalSources || 0}
                        </div>
                      </div>
                      <div>
                        <div className="text-sm text-gray-600 dark:text-gray-400">Processed</div>
                        <div className="text-2xl font-bold text-gray-900 dark:text-white">
                          {result.totalProcessed || 0}
                        </div>
                      </div>
                      <div>
                        <div className="text-sm text-gray-600 dark:text-gray-400">New Items</div>
                        <div className="text-2xl font-bold text-green-600 dark:text-green-400">
                          {result.totalNew || 0}
                        </div>
                      </div>
                      <div>
                        <div className="text-sm text-gray-600 dark:text-gray-400">Duplicates</div>
                        <div className="text-2xl font-bold text-gray-600 dark:text-gray-400">
                          {result.totalDuplicate || 0}
                        </div>
                      </div>
                    </div>

                    {result.sourcesWithErrors > 0 && (
                      <div className="mt-4 p-3 bg-yellow-100 dark:bg-yellow-900/30 rounded">
                        <p className="text-sm text-yellow-800 dark:text-yellow-200">
                          ⚠️ {result.sourcesWithErrors} source(s) had errors. Check the details below.
                        </p>
                      </div>
                    )}
                  </div>

                  {result.results && result.results.length > 0 && (
                    <div className="mt-6">
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                        Source Details ({result.results.length} sources)
                      </h3>
                      <div className="space-y-2 max-h-96 overflow-y-auto">
                        {result.results.map((r: any, idx: number) => (
                          <div 
                            key={idx}
                            className={`p-3 rounded border ${
                              r.errors.length > 0
                                ? 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800'
                                : r.itemsNew > 0
                                ? 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800'
                                : 'bg-gray-50 dark:bg-gray-700/50 border-gray-200 dark:border-gray-600'
                            }`}
                          >
                            <div className="flex justify-between items-start">
                              <div className="flex-1">
                                <div className="font-medium text-gray-900 dark:text-white">
                                  {r.sourceName || `Source ${idx + 1}`}
                                  {r.stateCode && (
                                    <span className="ml-2 text-xs text-gray-500 dark:text-gray-400">
                                      ({r.stateCode})
                                    </span>
                                  )}
                                </div>
                                {r.regulator && (
                                  <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                                    {r.regulator}
                                  </div>
                                )}
                                <div className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                                  Processed: {r.itemsProcessed} | New: {r.itemsNew} | Duplicates: {r.itemsDuplicate}
                                </div>
                                {r.errors.length > 0 && (
                                  <div className="text-sm text-red-600 dark:text-red-400 mt-1">
                                    <div className="font-medium">Error: {r.errors[0]}</div>
                                    {r.errors.length > 1 && (
                                      <div className="text-xs mt-1">+ {r.errors.length - 1} more errors</div>
                                    )}
                                  </div>
                                )}
                              </div>
                              {r.errors.length === 0 && r.itemsProcessed > 0 && (
                                <span className="text-green-600 dark:text-green-400 text-xl">✅</span>
                              )}
                              {r.errors.length === 0 && r.itemsProcessed === 0 && (
                                <span className="text-gray-400 text-xl">⚪</span>
                              )}
                              {r.errors.length > 0 && (
                                <span className="text-red-600 dark:text-red-400 text-xl">❌</span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="mt-6 p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
                    <h4 className="font-semibold text-blue-800 dark:text-blue-200 mb-2">
                      Next Steps
                    </h4>
                    <ul className="text-sm text-blue-700 dark:text-blue-300 space-y-1 list-disc list-inside">
                      <li>Check your database: Supabase → Table Editor → compliance_feed_items</li>
                      <li>View items in the UI: <a href="/compliance-news-feed" className="underline">/compliance-news-feed</a></li>
                      <li>The cron job will run automatically every day at 8 AM UTC</li>
                    </ul>
                  </div>
                </div>
              )}

              {!result && !error && !loading && (
                <div className="text-center text-gray-500 dark:text-gray-400 py-8">
                  Click the button above to start scraping
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </Layout>
  )
}

