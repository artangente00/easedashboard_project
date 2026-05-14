'use client'

import React from 'react'

export interface ClientSubTab<K extends string = string> {
  key: K
  label: string
  Icon?: React.ComponentType<{ size?: number }>
}

interface ClientTabHeaderProps<K extends string = string> {
  title: string
  subtitle?: string
  actions?: React.ReactNode
  subTabs?: ReadonlyArray<ClientSubTab<K>>
  activeSubTabKey?: K
  onSubTabChange?: (key: K) => void
}

export default function ClientTabHeader<K extends string = string>({
  title,
  subtitle,
  actions,
  subTabs,
  activeSubTabKey,
  onSubTabChange,
}: ClientTabHeaderProps<K>) {
  return (
    <>
      <div
        style={{
          background: '#fff',
          borderBottom: '1px solid #E5E7EB',
          padding: '16px 24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
        }}
      >
        <div style={{ minWidth: 0 }}>
          <h1
            style={{
              margin: 0,
              fontSize: 20,
              fontWeight: 700,
              color: '#1B3A5C',
              fontFamily: 'Inter, sans-serif',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {title}
          </h1>
          {subtitle && (
            <div
              style={{
                fontSize: 13,
                color: '#6B7280',
                marginTop: 2,
                fontFamily: 'Inter, sans-serif',
              }}
            >
              {subtitle}
            </div>
          )}
        </div>
        {actions && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
            {actions}
          </div>
        )}
      </div>

      {subTabs && subTabs.length > 0 && (
        <div
          style={{
            background: '#fff',
            borderBottom: '1px solid #E5E7EB',
            padding: '0 24px',
            display: 'flex',
            gap: 0,
            overflowX: 'auto',
          }}
        >
          {subTabs.map(({ key, label, Icon }) => {
            const isActive = activeSubTabKey === key
            return (
              <button
                key={key}
                onClick={() => onSubTabChange?.(key)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '12px 16px',
                  border: 'none',
                  borderBottom: isActive ? '2px solid #035F9E' : '2px solid transparent',
                  background: 'none',
                  cursor: 'pointer',
                  fontSize: 13,
                  fontWeight: isActive ? 700 : 500,
                  color: isActive ? '#035F9E' : '#6B7280',
                  fontFamily: 'Inter, sans-serif',
                  whiteSpace: 'nowrap',
                  marginBottom: -1,
                }}
              >
                {Icon && <Icon size={15} />} {label}
              </button>
            )
          })}
        </div>
      )}
    </>
  )
}

export const clientPrimaryButtonStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 6,
  padding: '8px 16px',
  border: 'none',
  borderRadius: 6,
  background: '#035F9E',
  color: '#fff',
  cursor: 'pointer',
  fontSize: 13,
  fontWeight: 600,
  fontFamily: 'Inter, sans-serif',
}

export const clientSecondaryButtonStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 6,
  padding: '8px 14px',
  border: '1px solid #D1D5DB',
  borderRadius: 6,
  background: '#fff',
  color: '#374151',
  cursor: 'pointer',
  fontSize: 13,
  fontWeight: 500,
  fontFamily: 'Inter, sans-serif',
}
