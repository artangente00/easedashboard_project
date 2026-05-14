'use client'

import { useState, useRef, useEffect } from 'react'
import { Tree, TreeNode } from 'react-organizational-chart'
import { ZoomIn, ZoomOut, RotateCcw, Loader2 } from 'lucide-react'
import EmployeeCard from './EmployeeCard'

interface OrgTreeNode {
  id: string
  employee_id: string
  first_name: string
  last_name: string
  email: string
  position: string | null
  department: string | null
  employment_status: string
  worker_classification: string
  manager: {
    id: string
    first_name: string
    last_name: string
    employee_id: string
  } | null
  children: OrgTreeNode[]
}

interface OrgChartTreeProps {
  data: OrgTreeNode[]
  loading: boolean
  selectedEmployeeId: string | null
  onEmployeeClick: (employee: OrgTreeNode) => void
}

export default function OrgChartTree({
  data,
  loading,
  selectedEmployeeId,
  onEmployeeClick,
}: OrgChartTreeProps) {
  const [zoom, setZoom] = useState(1)
  const [panX, setPanX] = useState(0)
  const [panY, setPanY] = useState(0)
  const [isDragging, setIsDragging] = useState(false)
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 })
  const containerRef = useRef<HTMLDivElement>(null)

  const handleZoomIn = () => {
    setZoom((prev) => Math.min(prev + 0.2, 2))
  }

  const handleZoomOut = () => {
    setZoom((prev) => Math.max(prev - 0.2, 0.5))
  }

  const handleReset = () => {
    setZoom(1)
    setPanX(0)
    setPanY(0)
  }

  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button === 0) {
      setIsDragging(true)
      setDragStart({ x: e.clientX - panX, y: e.clientY - panY })
    }
  }

  const handleMouseMove = (e: MouseEvent) => {
    if (isDragging) {
      setPanX(e.clientX - dragStart.x)
      setPanY(e.clientY - dragStart.y)
    }
  }

  const handleMouseUp = () => {
    setIsDragging(false)
  }

  useEffect(() => {
    if (isDragging && typeof document !== 'undefined') {
      document.addEventListener('mousemove', handleMouseMove)
      document.addEventListener('mouseup', handleMouseUp)
      return () => {
        document.removeEventListener('mousemove', handleMouseMove)
        document.removeEventListener('mouseup', handleMouseUp)
      }
    }
  }, [isDragging, dragStart])

  const renderTreeNode = (node: OrgTreeNode) => {
    return (
      <TreeNode
        label={
          <div onClick={() => onEmployeeClick(node)}>
            <EmployeeCard
              employee={node}
              onClick={() => {}}
              isSelected={selectedEmployeeId === node.id}
            />
          </div>
        }
      >
        {node.children.map((child) => renderTreeNode(child))}
      </TreeNode>
    )
  }

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 256 }}>
        <Loader2 style={{ width: 32, height: 32, color: '#035F9E', animation: 'spin 1s linear infinite' }} />
        <span style={{ marginLeft: 12, color: '#4B5563' }}>Loading org chart...</span>
      </div>
    )
  }

  if (data.length === 0) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: 256, textAlign: 'center' }}>
        <p style={{ color: '#6B7280', fontSize: 18, marginBottom: 8 }}>
          No employees found
        </p>
        <p style={{ fontSize: 13, color: '#9CA3AF' }}>
          Try adjusting your filters to see more results
        </p>
      </div>
    )
  }

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      {/* Zoom Controls */}
      <div style={{ position: 'absolute', top: 16, right: 16, zIndex: 10, display: 'flex', flexDirection: 'column', gap: 8, background: '#FFFFFF', borderRadius: 6, boxShadow: '0 4px 6px rgba(0,0,0,0.1)', padding: 8, border: '1px solid #E2E8F0' }}>
        <button
          onClick={handleZoomIn}
          style={{ padding: 8, borderRadius: 4, background: 'transparent', border: 'none', cursor: 'pointer' }}
          title="Zoom In"
        >
          <ZoomIn style={{ width: 16, height: 16, color: '#4B5563' }} />
        </button>
        <button
          onClick={handleZoomOut}
          style={{ padding: 8, borderRadius: 4, background: 'transparent', border: 'none', cursor: 'pointer' }}
          title="Zoom Out"
        >
          <ZoomOut style={{ width: 16, height: 16, color: '#4B5563' }} />
        </button>
        <button
          onClick={handleReset}
          style={{ padding: 8, borderRadius: 4, background: 'transparent', border: 'none', cursor: 'pointer' }}
          title="Reset View"
        >
          <RotateCcw style={{ width: 16, height: 16, color: '#4B5563' }} />
        </button>
      </div>

      {/* Chart Container */}
      <div
        ref={containerRef}
        style={{ width: '100%', height: '100%', overflow: 'auto', cursor: isDragging ? 'grabbing' : 'grab' }}
        onMouseDown={handleMouseDown}
      >
        <div
          style={{
            transform: `translate(${panX}px, ${panY}px) scale(${zoom})`,
            transformOrigin: 'top left',
            transition: isDragging ? 'none' : 'transform 0.2s',
            padding: '40px',
            minWidth: '100%',
            minHeight: '100%',
          }}
        >
          {data.map((rootNode, index) => (
            <div key={rootNode.id || index} style={{ marginBottom: 32 }}>
              <Tree
                label={
                  <div onClick={() => onEmployeeClick(rootNode)}>
                    <EmployeeCard
                      employee={rootNode}
                      onClick={() => {}}
                      isSelected={selectedEmployeeId === rootNode.id}
                    />
                  </div>
                }
                lineWidth="2px"
                lineColor="rgb(229, 231, 235)"
                lineBorderRadius="10px"
                nodePadding="20px"
              >
                {rootNode.children.map((child) => renderTreeNode(child))}
              </Tree>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
