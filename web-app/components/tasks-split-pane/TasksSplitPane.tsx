'use client'

import { useEffect, useMemo, useRef, useState, useCallback } from 'react'
import { useSearchParams } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import TasksSplitPaneList from './TasksSplitPaneList'
import TasksSplitPaneDetail, { TasksSplitPaneDetailHandle } from './TasksSplitPaneDetail'
import TasksSplitPaneEmpty from './TasksSplitPaneEmpty'
import { useResizableDivider } from './useResizableDivider'
import { useTasksKeyboard } from './useTasksKeyboard'
import type { SplitPaneTask } from './types'

interface Props {
  tasks: SplitPaneTask[]
  loading?: boolean
  scope: 'global' | 'client'
  showClientColumn?: boolean
  userId: string
  userName: string
  isClientViewer: boolean
  // Called whenever the split-pane mutates a task (mark done, edit, delete) so parent can re-fetch list/stats.
  onTaskChanged: () => void
}

const COLLAPSE_BREAKPOINT = 1024

export default function TasksSplitPane({
  tasks,
  loading,
  scope,
  showClientColumn = scope === 'global',
  userId,
  userName,
  isClientViewer,
  onTaskChanged,
}: Props) {
  const searchParams = useSearchParams()
  const { ratio, containerRef, onMouseDown } = useResizableDivider()
  const detailRef = useRef<TasksSplitPaneDetailHandle | null>(null)
  const rowRefs = useRef<Record<string, HTMLDivElement | null>>({})

  // Local state (with URL as the source of truth on mount and external nav).
  // Using local state because useSearchParams() in this app doesn't re-render
  // reliably after router.replace() inside event handlers — the keyboard hook
  // would see stale values otherwise.
  const [selectedTaskId, setSelectedTaskIdState] = useState<string | null>(
    () => searchParams.get('taskId')
  )

  // Sync FROM URL (e.g., browser back/forward, deep link).
  useEffect(() => {
    const fromUrl = searchParams.get('taskId')
    setSelectedTaskIdState((current) => (current === fromUrl ? current : fromUrl))
  }, [searchParams])

  const taskIds = useMemo(() => tasks.map((t) => t.id), [tasks])

  // Find the in-list task object (for instant display before detail fetch settles).
  const inListTask = useMemo(
    () => (selectedTaskId ? tasks.find((t) => t.id === selectedTaskId) ?? null : null),
    [tasks, selectedTaskId]
  )

  const setSelectedTaskId = useCallback(
    (id: string | null) => {
      setSelectedTaskIdState(id)
      // Sync TO URL via history.replaceState so refresh / share works.
      // (Avoid Next.js router.replace here: rapid calls from the keyboard
      // listener can be batched and dropped, leaving URL stale.)
      const params = new URLSearchParams(window.location.search)
      if (id) params.set('taskId', id)
      else params.delete('taskId')
      const qs = params.toString()
      const next = qs ? `${window.location.pathname}?${qs}` : window.location.pathname
      window.history.replaceState(null, '', next)
    },
    []
  )

  // Responsive collapse: mobile shows list-only OR detail-only.
  const [isNarrow, setIsNarrow] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia(`(max-width: ${COLLAPSE_BREAKPOINT}px)`)
    const update = () => setIsNarrow(mq.matches)
    update()
    mq.addEventListener('change', update)
    return () => mq.removeEventListener('change', update)
  }, [])

  // Keyboard shortcuts.
  useTasksKeyboard({
    enabled: !isNarrow || !!selectedTaskId, // on narrow, only when a task is selected (so j/k don't fire on list view)
    taskIds,
    selectedTaskId,
    onSelect: (id) => setSelectedTaskId(id),
    onClear: () => setSelectedTaskId(null),
    // Route the `e` shortcut through the detail pane so it shares the
    // required-field gate (same logic as clicking Status → Done in the chip).
    // No more silent PATCHes that bypass validation.
    onMarkDone: selectedTaskId
      ? () => { detailRef.current?.markDone() }
      : null,
    onFocusComment: selectedTaskId ? () => detailRef.current?.focusComment() : null,
  })

  // Scroll the selected row into view when it changes.
  useEffect(() => {
    if (!selectedTaskId) return
    const el = rowRefs.current[selectedTaskId]
    if (el) el.scrollIntoView({ block: 'nearest' })
  }, [selectedTaskId])

  // Mobile: show only the active pane.
  if (isNarrow) {
    if (selectedTaskId) {
      return (
        <div style={{ height: '100%', display: 'flex', flexDirection: 'column', background: '#FFFFFF' }}>
          <button
            onClick={() => setSelectedTaskId(null)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              padding: '10px 16px',
              border: 'none',
              borderBottom: '1px solid #E5E7EB',
              background: '#FAFBFC',
              cursor: 'pointer',
              fontSize: 13,
              color: '#374151',
            }}
          >
            <ArrowLeft size={14} /> Back to list
          </button>
          <div style={{ flex: 1, overflow: 'hidden' }}>
            <TasksSplitPaneDetail
              ref={detailRef}
              taskId={selectedTaskId}
              initialTask={inListTask}
              scope={scope}
              userId={userId}
              userName={userName}
              isClientViewer={isClientViewer}
              onClose={() => setSelectedTaskId(null)}
              onTaskChanged={onTaskChanged}
              onTaskDeleted={() => {
                setSelectedTaskId(null)
                onTaskChanged()
              }}
              onNavigateToTask={(id) => setSelectedTaskId(id)}
            />
          </div>
        </div>
      )
    }
    return (
      <div style={{ height: '100%', background: '#FFFFFF', border: '1px solid #E5E7EB', borderRadius: 6 }}>
        <TasksSplitPaneList
          tasks={tasks}
          loading={loading}
          selectedTaskId={selectedTaskId}
          showClientColumn={showClientColumn}
          onSelect={(t) => setSelectedTaskId(t.id)}
          rowRefs={rowRefs}
        />
      </div>
    )
  }

  // Desktop: split-pane.
  return (
    <div
      ref={containerRef}
      style={{
        display: 'flex',
        height: '100%',
        minHeight: 480,
        background: '#FFFFFF',
        border: '1px solid #E5E7EB',
        borderRadius: 6,
        overflow: 'hidden',
      }}
    >
      {/* Left: list */}
      <div
        style={{
          flex: `0 0 ${ratio * 100}%`,
          minWidth: 280,
          borderRight: '1px solid #E5E7EB',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <TasksSplitPaneList
          tasks={tasks}
          loading={loading}
          selectedTaskId={selectedTaskId}
          showClientColumn={showClientColumn}
          onSelect={(t) => setSelectedTaskId(t.id)}
          rowRefs={rowRefs}
        />
      </div>

      {/* Divider */}
      <div
        onMouseDown={onMouseDown}
        role="separator"
        aria-orientation="vertical"
        style={{
          width: 4,
          cursor: 'col-resize',
          background: 'transparent',
          flexShrink: 0,
          position: 'relative',
        }}
        onMouseEnter={(e) => (e.currentTarget.style.background = '#E5E7EB')}
        onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
      />

      {/* Right: detail */}
      <div style={{ flex: 1, minWidth: 0, overflow: 'hidden' }}>
        {selectedTaskId ? (
          <TasksSplitPaneDetail
            ref={detailRef}
            key={selectedTaskId}
            taskId={selectedTaskId}
            initialTask={inListTask}
            scope={scope}
            userId={userId}
            userName={userName}
            isClientViewer={isClientViewer}
            onClose={() => setSelectedTaskId(null)}
            onTaskChanged={onTaskChanged}
            onTaskDeleted={() => {
              // Auto-advance to next task on delete.
              const idx = taskIds.indexOf(selectedTaskId)
              const nextId = idx >= 0 && idx < taskIds.length - 1 ? taskIds[idx + 1] : null
              setSelectedTaskId(nextId)
              onTaskChanged()
            }}
            onNavigateToTask={(id) => setSelectedTaskId(id)}
          />
        ) : (
          <TasksSplitPaneEmpty />
        )}
      </div>
    </div>
  )
}
