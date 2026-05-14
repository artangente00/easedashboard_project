'use client'

import { useState, useEffect } from 'react'
import { usePathname, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { ChevronDown, ChevronRight } from 'lucide-react'

interface NavigationItem {
  name: string
  href?: string
  icon: any
  children?: NavigationItem[]
  comingSoon?: boolean
  groupLabel?: string  // If set, render a section header before this item
}

interface SidebarNavigationProps {
  items: NavigationItem[]
  isCollapsed: boolean
  user?: any
  userRole?: string
  onNavInteraction?: () => void
}

function NavigationItemComponent({ item, isCollapsed, user, userRole, onNavInteraction, level = 0 }: {
  item: NavigationItem
  isCollapsed: boolean
  user?: any
  userRole?: string
  onNavInteraction?: () => void
  level?: number
}) {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [isExpanded, setIsExpanded] = useState(false)
  const Icon = item.icon
  const hasChildren = item.children && item.children.length > 0

  // Check if this is a client profile tab link (has query params)
  let isActive = false
  if (item.href) {
    if (item.href.includes('?tab=')) {
      const [basePath = '', tabParam] = item.href.split('?tab=')
      const currentTab = searchParams?.get('tab')
      const isOnBasePath = pathname === basePath || pathname?.startsWith((basePath ?? '') + '/')

      if (basePath.startsWith('/clients/')) {
        const isOnClientPage = pathname?.startsWith(`/clients/${user?.clientId}`)
        const isOnServicePage = pathname?.includes(`/clients/${user?.clientId}/services/`)

        if (tabParam === 'services') {
          isActive = isOnClientPage && (currentTab === tabParam || isOnServicePage)
        } else if (tabParam === 'dashboard') {
          const isBaseClientPage = pathname === `/clients/${user?.clientId}` || pathname === `/clients/${user?.clientId}/`
          isActive = isOnClientPage && !isOnServicePage && (currentTab === tabParam || (!currentTab && isBaseClientPage))
        } else {
          isActive = isOnClientPage && currentTab === tabParam
        }
      } else {
        isActive = isOnBasePath && currentTab === tabParam
      }
    } else {
      isActive = pathname === item.href || pathname?.startsWith(item.href + '/')
    }
  }

  const hasActiveChild = hasChildren && item.children?.some(child => {
    if (!child.href) return false
    if (child.href.includes('?tab=')) {
      const [basePath, tabParam] = child.href.split('?tab=')
      const currentTab = searchParams?.get('tab')
      if (pathname === basePath || pathname?.startsWith(basePath + '/')) {
        return currentTab === tabParam
      }
      const isOnClientPage = pathname?.startsWith(`/clients/${user?.clientId}`)
      return isOnClientPage && currentTab === tabParam
    }
    return pathname === child.href || pathname?.startsWith(child.href + '/')
  })

  const isParentActive = isActive || hasActiveChild

  // Auto-expand if a child is currently active
  useEffect(() => {
    if (hasActiveChild) setIsExpanded(true)
  }, [hasActiveChild])

  if (isCollapsed) {
    return (
      <div className="relative group">
        {item.href && !item.comingSoon ? (
          <Link
            href={item.href}
            role="menuitem"
            onMouseDown={onNavInteraction}
            onClick={onNavInteraction}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '8px',
              borderRadius: '6px',
              background: isActive ? '#EFF6FF' : 'transparent',
              color: isActive ? '#035F9E' : '#4B5563',
              borderLeft: isActive ? '3px solid #035F9E' : '3px solid transparent',
              marginLeft: '-3px',
              transition: 'background 0.15s, color 0.15s',
              textDecoration: 'none',
            }}
            title={item.name}
          >
            <Icon size={20} strokeWidth={isActive ? 2.2 : 1.8} />
            <span style={{
              position: 'absolute',
              left: '100%',
              marginLeft: '8px',
              padding: '4px 8px',
              background: '#0F172A',
              color: '#fff',
              fontSize: '12px',
              borderRadius: '4px',
              opacity: 0,
              pointerEvents: 'none',
              whiteSpace: 'nowrap',
              zIndex: 50,
              transition: 'opacity 0.15s',
            }}
            className="group-hover:opacity-100">
              {item.name}
            </span>
          </Link>
        ) : (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '8px',
              borderRadius: '6px',
              color: '#94A3B8',
              cursor: item.comingSoon ? 'not-allowed' : 'default',
              opacity: item.comingSoon ? 0.5 : 1,
            }}
          >
            <Icon size={20} strokeWidth={1.8} />
            <span style={{
              position: 'absolute',
              left: '100%',
              marginLeft: '8px',
              padding: '4px 8px',
              background: '#0F172A',
              color: '#fff',
              fontSize: '12px',
              borderRadius: '4px',
              opacity: 0,
              pointerEvents: 'none',
              whiteSpace: 'nowrap',
              zIndex: 50,
              transition: 'opacity 0.15s',
            }}
            className="group-hover:opacity-100">
              {item.name}
            </span>
          </div>
        )}
      </div>
    )
  }

  // Expanded: parent with children
  if (hasChildren) {
    return (
      <div>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            padding: '8px 14px',
            borderRadius: '6px',
            cursor: 'pointer',
            background: isParentActive ? '#EFF6FF' : 'transparent',
            color: isParentActive ? '#035F9E' : '#4B5563',
            fontSize: '14px',
            fontWeight: isParentActive ? 600 : 500,
            transition: 'background 0.15s, color 0.15s',
            borderLeft: isParentActive ? '3px solid #035F9E' : '3px solid transparent',
            marginLeft: '-3px',
          }}
          onClick={() => !isCollapsed && setIsExpanded(!isExpanded)}
          onMouseEnter={e => {
            if (!isParentActive) {
              (e.currentTarget as HTMLElement).style.background = '#F9FAFB'
              ;(e.currentTarget as HTMLElement).style.color = '#374151'
            }
          }}
          onMouseLeave={e => {
            if (!isParentActive) {
              (e.currentTarget as HTMLElement).style.background = 'transparent'
              ;(e.currentTarget as HTMLElement).style.color = '#4B5563'
            }
          }}
        >
          <Icon size={20} strokeWidth={isParentActive ? 2.2 : 1.8} style={{ flexShrink: 0 }} />
          <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', lineHeight: 1.3 }}>
            {item.name}
          </span>
          <div style={{ flexShrink: 0 }}>
            {isExpanded ? (
              <ChevronDown size={14} />
            ) : (
              <ChevronRight size={14} />
            )}
          </div>
        </div>
        {isExpanded && item.children && (
          <div
            style={{
              marginLeft: '16px',
              marginTop: '2px',
              display: 'flex',
              flexDirection: 'column',
              gap: '1px',
              borderLeft: '1px solid #E5E7EB',
              paddingLeft: '12px',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {item.children.map((child) => (
              <NavigationItemComponent
                key={child.name}
                item={child}
                isCollapsed={isCollapsed}
                user={user}
                userRole={userRole}
                onNavInteraction={onNavInteraction}
                level={level + 1}
              />
            ))}
          </div>
        )}
      </div>
    )
  }

  // Regular item without children
  if (!item.href) return null

  if (item.comingSoon) {
    return (
      <div
        role="menuitem"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          padding: '8px 14px',
          paddingLeft: level > 0 ? '14px' : '14px',
          borderRadius: '6px',
          color: '#94A3B8',
          cursor: 'not-allowed',
          opacity: 0.5,
          fontSize: '14px',
          fontWeight: 450,
          borderLeft: '3px solid transparent',
          marginLeft: '-3px',
        }}
      >
        <Icon size={20} strokeWidth={1.8} style={{ flexShrink: 0 }} />
        <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', lineHeight: 1.3, display: 'flex', alignItems: 'center', gap: '6px' }}>
          {item.name}
          <span style={{ fontSize: 10, padding: '1px 6px', background: '#E5E7EB', color: '#94A3B8', borderRadius: 4, fontWeight: 600, flexShrink: 0 }}>
            Soon
          </span>
        </span>
      </div>
    )
  }

  return (
    <Link
      href={item.href}
      role="menuitem"
      onMouseDown={(e) => {
        e.stopPropagation()
        if (onNavInteraction) onNavInteraction()
      }}
      onClick={(e) => {
        e.stopPropagation()
        if (onNavInteraction) onNavInteraction()
      }}
      style={{
        display: 'flex',
        alignItems: level > 0 ? 'flex-start' : 'center',
        gap: '10px',
        padding: '8px 14px',
        borderRadius: '6px',
        background: isActive ? '#EFF6FF' : 'transparent',
        color: isActive ? '#035F9E' : '#4B5563',
        fontSize: '14px',
        fontWeight: isActive ? 600 : 500,
        textDecoration: 'none',
        transition: 'background 0.15s, color 0.15s',
        borderLeft: isActive ? '3px solid #035F9E' : '3px solid transparent',
        marginLeft: '-3px',
      }}
      title={isCollapsed ? item.name : undefined}
      onMouseEnter={e => {
        if (!isActive) {
          (e.currentTarget as HTMLElement).style.background = '#F9FAFB'
          ;(e.currentTarget as HTMLElement).style.color = '#374151'
        }
      }}
      onMouseLeave={e => {
        if (!isActive) {
          (e.currentTarget as HTMLElement).style.background = 'transparent'
          ;(e.currentTarget as HTMLElement).style.color = '#4B5563'
        }
      }}
    >
      <Icon size={20} strokeWidth={isActive ? 2.2 : 1.8} style={{ flexShrink: 0, marginTop: level > 0 ? 1 : 0 }} />
      <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', lineHeight: 1.3 }}>
        {item.name}
      </span>
    </Link>
  )
}

export default function SidebarNavigation({ items, isCollapsed, user, userRole, onNavInteraction }: SidebarNavigationProps) {
  return (
    <>
      {items.map((item) => (
        <div key={item.name}>
          {item.groupLabel && !isCollapsed && (
            <div style={{
              fontSize: 11, fontWeight: 600, color: '#9CA3AF',
              letterSpacing: '0.06em', textTransform: 'uppercase',
              padding: '10px 14px 3px', marginTop: 4,
            }}>
              {item.groupLabel}
            </div>
          )}
          <NavigationItemComponent
            item={item}
            isCollapsed={isCollapsed}
            user={user}
            userRole={userRole}
            onNavInteraction={onNavInteraction}
          />
        </div>
      ))}
    </>
  )
}
