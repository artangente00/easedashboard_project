'use client'

import { CheckSquare2 } from 'lucide-react'

export default function TasksSplitPaneEmpty() {
  return (
    <div
      style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 12,
        padding: 32,
        color: '#9CA3AF',
        textAlign: 'center',
      }}
    >
      <CheckSquare2 size={48} color="#D1D5DB" />
      <div style={{ fontSize: 15, fontWeight: 500, color: '#6B7280' }}>Select a task to view details</div>
      <div style={{ fontSize: 12, color: '#9CA3AF' }}>
        Use <kbd style={kbd}>j</kbd>/<kbd style={kbd}>k</kbd> to navigate · <kbd style={kbd}>e</kbd> mark done · <kbd style={kbd}>c</kbd> comment · <kbd style={kbd}>Esc</kbd> clear
      </div>
    </div>
  )
}

const kbd: React.CSSProperties = {
  display: 'inline-block',
  padding: '1px 6px',
  margin: '0 2px',
  borderRadius: 4,
  border: '1px solid #E5E7EB',
  background: '#F9FAFB',
  fontFamily: 'ui-monospace, SFMono-Regular, monospace',
  fontSize: 11,
  color: '#374151',
}
