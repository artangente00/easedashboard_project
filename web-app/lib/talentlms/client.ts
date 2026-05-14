/**
 * TalentLMS API Client
 * TypeScript wrapper for TalentLMS REST API
 * 
 * Documentation: https://www.talentlms.com/app/api
 * Rate Limit: 200 requests per 5 seconds
 */

export interface TalentLMSConfig {
  domain: string // e.g., 'yourcompany.talentlms.com'
  apiKey: string
}

export interface TalentLMSUser {
  id: string
  login: string
  first_name: string
  last_name: string
  email: string
  status: string
  level: string
  points: number
  created_on: string
  last_updated: string
}

export interface TalentLMSCourse {
  id: string
  name: string
  code: string
  description: string
  category_id: string
  price: number
  status: string
  created_on: string
  last_updated: string
}

export interface TalentLMSUserProgress {
  user_id: string
  course_id: string
  course_name: string
  progress: number // 0-100
  completed: boolean
  completed_on?: string
  last_accessed?: string
  time_spent: number // in seconds
}

export interface TalentLMSUnit {
  id: string
  name: string
  type: string
  course_id: string
  order: number
}

export interface TalentLMSSiteInfo {
  domain: string
  site_name: string
  site_url: string
  timezone: string
  language: string
}

export class TalentLMSClient {
  private baseUrl: string
  private apiKey: string
  private requestQueue: Array<() => Promise<any>> = []
  private isProcessingQueue = false
  private lastRequestTime = 0
  private readonly RATE_LIMIT_DELAY = 25 // milliseconds between requests (200 req/5sec = 25ms per request)
  static readonly VERSION = '1.1' // Match official TalentLMS PHP library version

  constructor(config: TalentLMSConfig) {
    // Remove protocol if present and clean domain
    const domain = config.domain.replace(/^https?:\/\//, '').replace(/\/$/, '')
    this.baseUrl = `https://${domain}/api/v1`
    this.apiKey = config.apiKey
  }

  /**
   * Queue a request to respect rate limits
   */
  private async queueRequest<T>(requestFn: () => Promise<T>): Promise<T> {
    return new Promise((resolve, reject) => {
      this.requestQueue.push(async () => {
        try {
          const result = await requestFn()
          resolve(result)
        } catch (error) {
          reject(error)
        }
      })

      this.processQueue()
    })
  }

  /**
   * Process queued requests with rate limiting
   */
  private async processQueue() {
    if (this.isProcessingQueue || this.requestQueue.length === 0) {
      return
    }

    this.isProcessingQueue = true

    while (this.requestQueue.length > 0) {
      const now = Date.now()
      const timeSinceLastRequest = now - this.lastRequestTime

      if (timeSinceLastRequest < this.RATE_LIMIT_DELAY) {
        await new Promise(resolve => setTimeout(resolve, this.RATE_LIMIT_DELAY - timeSinceLastRequest))
      }

      const requestFn = this.requestQueue.shift()
      if (requestFn) {
        this.lastRequestTime = Date.now()
        await requestFn()
      }
    }

    this.isProcessingQueue = false
  }

  /**
   * Make HTTP request to TalentLMS API
   */
  private async request<T>(
    endpoint: string,
    method: 'GET' | 'POST' | 'PUT' | 'DELETE' = 'GET',
    body?: any
  ): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`
    
    // TalentLMS uses Basic Auth with API key as username and empty password
    // Match official PHP library: CURLOPT_USERPWD = apiKey: (empty password)
    const authString = Buffer.from(`${this.apiKey}:`).toString('base64')
    
    // Match official PHP library headers
    const userAgent = {
      bindings_version: TalentLMSClient.VERSION,
      lang: 'typescript',
      lang_version: '1.0',
      publisher: 'talentlms',
    }
    
    const headers: HeadersInit = {
      'Authorization': `Basic ${authString}`,
      'X-Talentlms-Client-User-Agent': JSON.stringify(userAgent),
      'User-Agent': `Talentlms/v1 TypeScriptBindings/${TalentLMSClient.VERSION}`,
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    }

    const options: RequestInit = {
      method,
      headers,
    }

    if (body && method !== 'GET') {
      options.body = JSON.stringify(body)
    }

    // Use queue to respect rate limits
    return this.queueRequest(async () => {
      const response = await fetch(url, options)

      if (!response.ok) {
        let errorMessage = `TalentLMS API Error (${response.status})`
        let errorDetails: any = null
        let errorText: string | null = null
        
        try {
          errorText = await response.text()
          if (errorText) {
            try {
              const errorJson = JSON.parse(errorText)
              // Match PHP library error structure: response['error']['message']
              if (errorJson.error) {
                if (typeof errorJson.error === 'string') {
                  errorMessage = errorJson.error
                } else if (errorJson.error.message) {
                  errorMessage = errorJson.error.message
                } else {
                  errorMessage = JSON.stringify(errorJson.error)
                }
                errorDetails = errorJson.error
              } else if (errorJson.message) {
                errorMessage = errorJson.message
              } else {
                errorMessage = errorText
              }
            } catch {
              errorMessage = errorText
            }
          }
        } catch {
          errorMessage = `${errorMessage}: ${response.statusText}`
        }
        
        const error = new Error(errorMessage) as any
        error.httpStatus = response.status
        error.httpBody = errorText
        error.jsonBody = errorDetails
        throw error
      }

      // TalentLMS returns JSON, but check content type
      const contentType = response.headers.get('content-type')
      if (contentType && contentType.includes('application/json')) {
        return response.json()
      } else {
        // Some endpoints might return plain text
        const text = await response.text()
        try {
          return JSON.parse(text)
        } catch {
          return text as any
        }
      }
    })
  }

  /**
   * Get site information (useful for testing API connection)
   * Matches PHP: TalentLMS_Siteinfo::get() -> /siteinfo
   */
  async getSiteInfo(): Promise<TalentLMSSiteInfo> {
    return this.request<TalentLMSSiteInfo>('/siteinfo')
  }

  /**
   * Get rate limit information
   * Matches PHP: TalentLMS_Siteinfo::getRateLimit() -> /ratelimit
   */
  async getRateLimit(): Promise<any> {
    return this.request('/ratelimit')
  }

  /**
   * Get timeline
   * Matches PHP: TalentLMS_Siteinfo::getTimeline($params) -> /gettimeline
   */
  async getTimeline(params?: { user_id?: string; course_id?: string }): Promise<any> {
    if (!params || Object.keys(params).length === 0) {
      return this.request('/gettimeline')
    }
    const paramString = Object.entries(params)
      .map(([key, value]) => `${key}:${value}`)
      .join(',')
    return this.request(`/gettimeline/${paramString}`)
  }

  /**
   * Get all users
   * Matches PHP: TalentLMS_User::all() -> /users
   */
  async getAllUsers(): Promise<TalentLMSUser[]> {
    const response = await this.request<any>('/users')
    // TalentLMS returns array directly for /users endpoint
    return Array.isArray(response) ? response : []
  }

  /**
   * Get a specific user by ID or email
   * Matches PHP: TalentLMS_User::retrieve($id) -> /users/id:{id}
   */
  async getUser(userIdOrEmail: string): Promise<TalentLMSUser> {
    // PHP library uses /users/id:{id} format, but /users/{id} also works
    return this.request<TalentLMSUser>(`/users/id:${encodeURIComponent(userIdOrEmail)}`)
  }

  /**
   * Get all courses
   * Matches PHP: TalentLMS_Course::all() -> /courses
   */
  async getAllCourses(): Promise<TalentLMSCourse[]> {
    const response = await this.request<any>('/courses')
    // TalentLMS returns array directly for /courses endpoint
    return Array.isArray(response) ? response : []
  }

  /**
   * Get a specific course
   * Matches PHP: TalentLMS_Course::retrieve($id) -> /courses/id:{id}
   */
  async getCourse(courseId: string): Promise<TalentLMSCourse> {
    // PHP library uses /courses/id:{id} format, but /courses/{id} also works
    return this.request<TalentLMSCourse>(`/courses/id:${courseId}`)
  }

  /**
   * Get user's progress in all courses
   * Note: This endpoint may vary - checking TalentLMS API docs
   * Using standard REST pattern: /users/{id}/progress
   */
  async getUserProgress(userId: string): Promise<TalentLMSUserProgress[]> {
    const response = await this.request<any>(`/users/id:${userId}/progress`)
    // TalentLMS returns array directly for progress
    return Array.isArray(response) ? response : []
  }

  /**
   * Get user's status in a specific course
   * Matches PHP: TalentLMS_Course::getUserStatus($params) -> /getuserstatusincourse
   */
  async getUserStatusInCourse(
    userId: string,
    courseId: string
  ): Promise<any> {
    return this.request(`/getuserstatusincourse/user_id:${userId},course_id:${courseId}`)
  }

  /**
   * Get user's progress in a specific course (alternative method)
   * Note: May use getUserStatusInCourse instead
   */
  async getUserCourseProgress(
    userId: string,
    courseId: string
  ): Promise<TalentLMSUserProgress> {
    // Try the status endpoint first, fallback to progress endpoint
    try {
      const status = await this.getUserStatusInCourse(userId, courseId)
      return status as TalentLMSUserProgress
    } catch {
      // Fallback to progress endpoint if status doesn't work
      return this.request<TalentLMSUserProgress>(
        `/users/id:${userId}/progress/${courseId}`
      )
    }
  }

  /**
   * Get all units in a course
   */
  async getCourseUnits(courseId: string): Promise<TalentLMSUnit[]> {
    const response = await this.request<any>(`/courses/${courseId}/units`)
    return Array.isArray(response) ? response : (response.units || [])
  }

  /**
   * Get users' progress in units
   * Matches PHP: TalentLMS_Unit::getUsersProgress($params) -> /getusersprogressinunits
   */
  async getUsersProgressInUnits(
    userId: string,
    unitId?: string
  ): Promise<any> {
    const params: string[] = [`user_id:${userId}`]
    if (unitId) {
      params.push(`unit_id:${unitId}`)
    }
    return this.request(`/getusersprogressinunits/${params.join(',')}`)
  }

  /**
   * Get user's progress in a specific unit (convenience method)
   */
  async getUserUnitProgress(
    userId: string,
    unitId: string
  ): Promise<any> {
    return this.getUsersProgressInUnits(userId, unitId)
  }

  /**
   * Get all categories
   * Matches PHP: TalentLMS_Category::all() -> /categories
   */
  async getAllCategories(): Promise<any[]> {
    const response = await this.request<any>('/categories')
    return Array.isArray(response) ? response : []
  }

  /**
   * Get a specific category
   * Matches PHP: TalentLMS_Category::retrieve($id) -> /categories/id:{id}
   */
  async getCategory(categoryId: string): Promise<any> {
    return this.request(`/categories/id:${categoryId}`)
  }

  /**
   * Get category leafs and courses
   * Matches PHP: TalentLMS_Category::retrieveLeafsAndCourses($id) -> /categoryleafsandcourses/id:{id}
   */
  async getCategoryLeafsAndCourses(categoryId: string): Promise<any> {
    return this.request(`/categoryleafsandcourses/id:${categoryId}`)
  }

  /**
   * Get all branches
   * Matches PHP: TalentLMS_Branch::all() -> /branches
   */
  async getAllBranches(): Promise<any[]> {
    const response = await this.request<any>('/branches')
    return Array.isArray(response) ? response : (response.branches || [])
  }

  /**
   * Get a specific branch by ID
   * Matches PHP: TalentLMS_Branch::retrieve($id) -> /branches/id:{id}
   */
  async getBranch(branchId: string): Promise<any> {
    return this.request(`/branches/id:${branchId}`)
  }

  /**
   * Get all users in a specific branch
   * Branch response may include nested users array, or we may need to filter
   */
  async getUsersByBranch(branchId: string): Promise<TalentLMSUser[]> {
    try {
      const branch = await this.request<any>(`/branches/id:${branchId}`)
      
      // Check if branch response includes users array
      if (branch.users && Array.isArray(branch.users)) {
        return branch.users
      }
      
      // If branch doesn't include users, fetch all and filter by branch_id
      // Note: This assumes users have a branch_id field
      const allUsers = await this.getAllUsers()
      return allUsers.filter((user: any) => user.branch_id === branchId || user.branch === branchId)
    } catch (error) {
      console.error(`Error fetching users for branch ${branchId}:`, error)
      // Fallback: return empty array or try alternative approach
      return []
    }
  }

  /**
   * Get all courses in a specific branch
   * Branch response may include nested courses array, or we may need to filter
   */
  async getCoursesByBranch(branchId: string): Promise<TalentLMSCourse[]> {
    try {
      const branch = await this.request<any>(`/branches/id:${branchId}`)
      
      // Check if branch response includes courses array
      if (branch.courses && Array.isArray(branch.courses)) {
        return branch.courses
      }
      
      // If branch doesn't include courses, fetch all and filter by branch_id
      // Note: This assumes courses have a branch_id field
      const allCourses = await this.getAllCourses()
      return allCourses.filter((course: any) => course.branch_id === branchId || course.branch === branchId)
    } catch (error) {
      console.error(`Error fetching courses for branch ${branchId}:`, error)
      // Fallback: return empty array or try alternative approach
      return []
    }
  }

  /**
   * Get all groups
   */
  async getAllGroups(): Promise<any[]> {
    const response = await this.request<any>('/groups')
    return Array.isArray(response) ? response : (response.groups || [])
  }
}

