/**
 * Fuzzy string matching utility for license types
 * Uses Levenshtein distance to find best matches
 */

export interface FuzzyMatchResult {
  match: string
  score: number
  confidence: number // 0-1, where 1 is exact match
}

/**
 * Calculate Levenshtein distance between two strings
 */
function levenshteinDistance(str1: string, str2: string): number {
  const m = str1.length
  const n = str2.length
  const dp: number[][] = Array(m + 1).fill(null).map(() => Array(n + 1).fill(0))

  for (let i = 0; i <= m; i++) dp[i]![0] = i
  for (let j = 0; j <= n; j++) dp[0]![j] = j

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (str1[i - 1]!.toLowerCase() === str2[j - 1]!.toLowerCase()) {
        dp[i]![j] = dp[i - 1]![j - 1]!
      } else {
        dp[i]![j] = Math.min(
          dp[i - 1]![j]! + 1,     // deletion
          dp[i]![j - 1]! + 1,     // insertion
          dp[i - 1]![j - 1]! + 1  // substitution
        )
      }
    }
  }

  return dp[m]![n]!
}

/**
 * Normalize string for comparison (lowercase, trim, remove extra spaces)
 */
function normalizeString(str: string): string {
  return str.toLowerCase().trim().replace(/\s+/g, ' ')
}

/**
 * Calculate similarity score between two strings (0-1)
 * 1.0 = exact match, 0.0 = completely different
 */
function calculateSimilarity(str1: string, str2: string): number {
  const normalized1 = normalizeString(str1)
  const normalized2 = normalizeString(str2)

  // Exact match after normalization
  if (normalized1 === normalized2) return 1.0

  // Check if one contains the other (partial match)
  if (normalized1.includes(normalized2) || normalized2.includes(normalized1)) {
    const longer = Math.max(normalized1.length, normalized2.length)
    const shorter = Math.min(normalized1.length, normalized2.length)
    return shorter / longer * 0.9 // Slightly less than exact match
  }

  // Calculate Levenshtein distance
  const distance = levenshteinDistance(normalized1, normalized2)
  const maxLength = Math.max(normalized1.length, normalized2.length)
  
  if (maxLength === 0) return 1.0
  
  return 1 - (distance / maxLength)
}

/**
 * Find the best fuzzy match from a list of candidates
 * @param searchTerm - The term to search for
 * @param candidates - Array of candidate strings to match against
 * @param minConfidence - Minimum confidence threshold (0-1). Default 0.5
 * @returns Best match result or null if no match meets threshold
 */
export function findBestMatch(
  searchTerm: string,
  candidates: string[],
  minConfidence: number = 0.5
): FuzzyMatchResult | null {
  if (!searchTerm || candidates.length === 0) return null

  let bestMatch: FuzzyMatchResult | null = null
  let bestScore = -1

  for (const candidate of candidates) {
    const score = calculateSimilarity(searchTerm, candidate)
    
    if (score > bestScore) {
      bestScore = score
      bestMatch = {
        match: candidate,
        score: score,
        confidence: score,
      }
    }
  }

  // Return match only if it meets minimum confidence threshold
  if (bestMatch && bestMatch.confidence >= minConfidence) {
    return bestMatch
  }

  return null
}

/**
 * Find top N fuzzy matches from a list of candidates
 * @param searchTerm - The term to search for
 * @param candidates - Array of candidate strings to match against
 * @param topN - Number of top matches to return
 * @returns Array of top matches sorted by confidence (descending)
 */
export function findTopMatches(
  searchTerm: string,
  candidates: string[],
  topN: number = 5
): FuzzyMatchResult[] {
  if (!searchTerm || candidates.length === 0) return []

  const matches: FuzzyMatchResult[] = []

  for (const candidate of candidates) {
    const score = calculateSimilarity(searchTerm, candidate)
    matches.push({
      match: candidate,
      score: score,
      confidence: score,
    })
  }

  // Sort by confidence descending and return top N
  return matches
    .sort((a, b) => b.confidence - a.confidence)
    .slice(0, topN)
}

/**
 * Check if two strings are likely the same (high confidence match)
 * @param str1 - First string
 * @param str2 - Second string
 * @param threshold - Confidence threshold (default 0.8)
 * @returns true if strings are likely the same
 */
export function isLikelyMatch(
  str1: string,
  str2: string,
  threshold: number = 0.8
): boolean {
  const similarity = calculateSimilarity(str1, str2)
  return similarity >= threshold
}

