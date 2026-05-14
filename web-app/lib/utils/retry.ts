/**
 * Retry utility with exponential backoff
 */

export interface RetryOptions {
  maxRetries?: number
  initialDelay?: number
  maxDelay?: number
  backoffMultiplier?: number
  onRetry?: (attempt: number, error: Error) => void
}

export async function fetchWithRetry(
  url: string,
  options: RequestInit = {},
  retryOptions: RetryOptions = {}
): Promise<Response> {
  const {
    maxRetries = 3,
    initialDelay = 1000,
    maxDelay = 10000,
    backoffMultiplier = 2,
    onRetry
  } = retryOptions

  let lastError: Error | null = null

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      // Check if request was aborted before making the fetch
      if (options.signal?.aborted) {
        throw new DOMException('The operation was aborted.', 'AbortError')
      }

      const response = await fetch(url, options)
      
      // Only retry on network errors or 5xx errors
      if (response.ok || (response.status < 500 && response.status !== 0)) {
        return response
      }
      
      // For 5xx errors, throw to trigger retry
      if (response.status >= 500) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`)
      }
      
      // For 4xx errors, don't retry
      return response
    } catch (error: any) {
      lastError = error

      // Don't retry if aborted or on last attempt
      if (error.name === 'AbortError' || attempt === maxRetries) {
        break
      }

      // Calculate delay with exponential backoff
      const delay = Math.min(
        initialDelay * Math.pow(backoffMultiplier, attempt),
        maxDelay
      )

      if (onRetry) {
        onRetry(attempt + 1, error)
      }

      // Wait before retrying (but check if aborted during wait)
      await new Promise<void>((resolve, reject) => {
        const timeoutId = setTimeout(() => resolve(), delay)
        if (options.signal) {
          // Check if already aborted
          if (options.signal.aborted) {
            clearTimeout(timeoutId)
            reject(new DOMException('The operation was aborted.', 'AbortError'))
            return
          }
          // Listen for abort during wait
          options.signal.addEventListener('abort', () => {
            clearTimeout(timeoutId)
            reject(new DOMException('The operation was aborted.', 'AbortError'))
          })
        }
      })
    }
  }

  throw lastError || new Error('Request failed after retries')
}

