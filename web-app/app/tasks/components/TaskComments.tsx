'use client'

import { useState, useEffect } from 'react'
import { MessageSquare, Send, Trash2, Edit2, X, Check } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import MentionInput, { MentionText, MentionUser, extractMentionIds } from '@/components/mentions/MentionInput'

interface Comment {
  id: string
  authorId?: string | null
  authorName: string
  content: string
  createdAt: string
  mentions?: string[]
}

interface TaskCommentsProps {
  taskId: string
  userId: string
  userName: string
  onUpdate?: () => void
}

const TEXTAREA_CLASS =
  'w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500'

export default function TaskComments({ taskId, userId, userName, onUpdate }: TaskCommentsProps) {
  const { user } = useAuth()
  const [comments, setComments] = useState<Comment[]>([])
  const [newComment, setNewComment] = useState('')
  const [newMentions, setNewMentions] = useState<string[]>([])
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null)
  const [editingContent, setEditingContent] = useState('')
  const [editingMentions, setEditingMentions] = useState<string[]>([])
  const [users, setUsers] = useState<MentionUser[]>([])

  useEffect(() => {
    fetchComments()
  }, [taskId])

  useEffect(() => {
    fetchUsers()
  }, [])

  const fetchUsers = async () => {
    try {
      const response = await fetch('/api/users')
      if (!response.ok) return
      const data = await response.json()
      const list: any[] = Array.isArray(data) ? data : data?.items || []
      const mapped = list
        .map(u => {
          const first = u.first_name || u.firstName || ''
          const last = u.last_name || u.lastName || ''
          const name = `${first} ${last}`.trim() || u.username || u.email || ''
          return { id: String(u.id), name }
        })
        .filter(u => u.id && u.name)
      setUsers(mapped)
    } catch (e) {
      // Non-fatal — mentions just won't autocomplete.
      console.error('fetchUsers failed:', e)
    }
  }

  const fetchComments = async () => {
    try {
      setLoading(true)
      const response = await fetch(`/api/tasks/${taskId}/comments`)
      if (response.ok) {
        const data = await response.json()
        // Backend returns paginated_response { items, total, ... }; fall back
        // to a raw array for older shapes.
        setComments(Array.isArray(data) ? data : data?.items || [])
      }
    } catch (error) {
      console.error('Error fetching comments:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newComment.trim()) return

    setSubmitting(true)
    try {
      const response = await fetch(`/api/tasks/${taskId}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: newComment.trim(),
          authorId: userId,
          authorName: userName,
          mentions: newMentions,
        }),
      })

      if (response.ok) {
        setNewComment('')
        setNewMentions([])
        await fetchComments()
        onUpdate?.()
      } else {
        throw new Error('Failed to add comment')
      }
    } catch (error) {
      console.error('Error adding comment:', error)
      alert('Failed to add comment')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (commentId: string, authorId?: string | null) => {
    if (!confirm('Are you sure you want to delete this comment?')) return

    if (authorId !== userId && !isSuperAdmin) {
      alert('Only the comment author or a super admin can delete this comment')
      return
    }

    try {
      const response = await fetch(`/api/tasks/${taskId}/comments/${commentId}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          actorId: userId,
          actorName: userName,
        }),
      })

      if (response.ok) {
        await fetchComments()
        onUpdate?.()
      } else {
        const error = await response.json()
        throw new Error(error.error || 'Failed to delete comment')
      }
    } catch (error: any) {
      console.error('Error deleting comment:', error)
      alert(error.message || 'Failed to delete comment')
    }
  }

  const formatDate = (dateString: string): string => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    })
  }

  // Edits remain author-only (don't let anyone rewrite someone else's words).
  // Deletes: author OR super-admin (moderation, cleanup, former-employee posts).
  const isSuperAdmin = user?.role === 'super_admin'
  const canDelete = (authorId?: string | null): boolean => authorId === userId || isSuperAdmin
  const canEdit = (authorId?: string | null): boolean => authorId === userId

  const handleEdit = (comment: Comment) => {
    setEditingCommentId(comment.id)
    setEditingContent(comment.content)
    setEditingMentions(extractMentionIds(comment.content, users))
  }

  const handleCancelEdit = () => {
    setEditingCommentId(null)
    setEditingContent('')
    setEditingMentions([])
  }

  const handleSaveEdit = async (commentId: string) => {
    if (!editingContent.trim()) {
      alert('Comment cannot be empty')
      return
    }

    try {
      const response = await fetch(`/api/tasks/${taskId}/comments/${commentId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: editingContent.trim(),
          actorId: userId,
          actorName: userName,
          mentions: editingMentions,
        }),
      })

      if (response.ok) {
        setEditingCommentId(null)
        setEditingContent('')
        setEditingMentions([])
        await fetchComments()
        onUpdate?.()
      } else {
        const error = await response.json()
        throw new Error(error.error || 'Failed to update comment')
      }
    } catch (error: any) {
      console.error('Error updating comment:', error)
      alert(error.message || 'Failed to update comment')
    }
  }

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2">
        <MessageSquare className="w-5 h-5" />
        Comments ({comments.length})
      </h3>

      {/* Add Comment Form */}
      <form onSubmit={handleSubmit} className="space-y-2">
        <MentionInput
          value={newComment}
          onChange={(text, ids) => { setNewComment(text); setNewMentions(ids) }}
          users={users}
          placeholder="Add a comment… type @ to mention someone"
          rows={3}
          className={TEXTAREA_CLASS}
        />
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={!newComment.trim() || submitting}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg flex items-center gap-2 text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <Send className="w-4 h-4" />
            {submitting ? 'Posting...' : 'Post Comment'}
          </button>
        </div>
      </form>

      {/* Comments List */}
      {loading ? (
        <div className="text-center py-4 text-gray-500 dark:text-gray-400">Loading comments...</div>
      ) : comments.length === 0 ? (
        <div className="text-center py-8 text-gray-500 dark:text-gray-400 border border-dashed border-gray-300 dark:border-gray-600 rounded-lg">
          No comments yet. Be the first to comment!
        </div>
      ) : (
        <div className="space-y-4">
          {comments.map((comment) => (
            <div
              key={comment.id}
              className="p-4 bg-gray-50 dark:bg-gray-700 rounded-lg border border-gray-200 dark:border-gray-600"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="font-medium text-gray-900 dark:text-white">
                      {comment.authorName}
                    </span>
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      {formatDate(comment.createdAt)}
                    </span>
                  </div>
                  {editingCommentId === comment.id ? (
                    <div className="space-y-2">
                      <MentionInput
                        value={editingContent}
                        onChange={(text, ids) => { setEditingContent(text); setEditingMentions(ids) }}
                        users={users}
                        rows={3}
                        className={TEXTAREA_CLASS.replace('dark:bg-gray-700', 'dark:bg-gray-800')}
                      />
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleSaveEdit(comment.id)}
                          className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm flex items-center gap-1"
                        >
                          <Check className="w-4 h-4" />
                          Save
                        </button>
                        <button
                          onClick={handleCancelEdit}
                          className="px-3 py-1.5 bg-gray-200 dark:bg-gray-600 hover:bg-gray-300 dark:hover:bg-gray-500 text-gray-700 dark:text-gray-300 rounded-lg text-sm flex items-center gap-1"
                        >
                          <X className="w-4 h-4" />
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap">
                      <MentionText content={comment.content} users={users} />
                    </p>
                  )}
                </div>
                {editingCommentId !== comment.id && (canEdit(comment.authorId) || canDelete(comment.authorId)) && (
                  <div className="flex items-center gap-1 flex-shrink-0">
                    {canEdit(comment.authorId) && (
                      <button
                        onClick={() => handleEdit(comment)}
                        className="p-2 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-colors"
                        title="Edit comment"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                    )}
                    {canDelete(comment.authorId) && (
                      <button
                        onClick={() => handleDelete(comment.id, comment.authorId)}
                        className="p-2 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                        title={comment.authorId === userId ? 'Delete comment' : 'Delete comment (admin)'}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
