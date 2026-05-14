'use client'

import { useState } from 'react'
import { RotateCw, ArrowRight } from 'lucide-react'

export default function SimpleBrowserView() {
  const [url, setUrl] = useState('https://www.apple.com')
  const [currentUrl, setCurrentUrl] = useState('https://www.apple.com')
  const [canGoBack, setCanGoBack] = useState(false)
  const [canGoForward, setCanGoForward] = useState(false)

  const handleLoad = () => {
    let urlToLoad = url.trim()
    if (!urlToLoad.includes('://')) {
      urlToLoad = `https://${urlToLoad}`
    }
    setCurrentUrl(urlToLoad)
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleLoad()
    }
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg overflow-hidden">
      {/* Browser Controls */}
      <div className="bg-gray-100 dark:bg-gray-700 px-4 py-3 flex items-center gap-3 border-b border-gray-200 dark:border-gray-600">
        <button
          onClick={() => setCanGoBack(false)}
          disabled={!canGoBack}
          className="p-2 rounded hover:bg-gray-200 dark:hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed"
          title="Back"
        >
          <span className={canGoBack ? 'text-gray-700 dark:text-gray-300' : 'text-gray-400'}>{"<<"}</span>
        </button>
        <button
          onClick={() => setCanGoForward(false)}
          disabled={!canGoForward}
          className="p-2 rounded hover:bg-gray-200 dark:hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed"
          title="Forward"
        >
          <span className={canGoForward ? 'text-gray-700 dark:text-gray-300' : 'text-gray-400'}>{">>"}</span>
        </button>
        <div className="flex-1 flex items-center gap-2">
          <input
            type="text"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            onKeyPress={handleKeyPress}
            className="flex-1 px-4 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:text-white"
            placeholder="Enter URL or search"
          />
          <button
            onClick={handleLoad}
            className="p-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
            title="Go"
          >
            <ArrowRight className="w-5 h-5" />
          </button>
        </div>
        <button
          onClick={handleLoad}
          className="p-2 rounded hover:bg-gray-200 dark:hover:bg-gray-600"
          title="Reload"
        >
          <RotateCw className="w-5 h-5 text-gray-700 dark:text-gray-300" />
        </button>
      </div>

      {/* Web View */}
      <div className="w-full" style={{ height: 'calc(100vh - 300px)', minHeight: '600px' }}>
        <iframe
          src={currentUrl}
          className="w-full h-full border-0"
          title="Browser"
          sandbox="allow-same-origin allow-scripts allow-forms allow-popups allow-top-navigation"
        />
      </div>
    </div>
  )
}








