'use client'

import { X, Download, Info, CheckCircle, AlertCircle } from 'lucide-react'
import jsPDF from 'jspdf'

interface ComplianceHealthScoreModalProps {
  isOpen: boolean
  onClose: () => void
  clientName?: string
  complianceHealth: {
    score: number
    previousScore: number
    trend: 'up' | 'down' | 'stable'
    trendValue: number
    riskDrivers: Array<{ message: string; severity: 'high' | 'medium' | 'low'; count?: number }>
    breakdown?: Array<{
      category: string
      categoryLabel: string
      description: string
      status: 'not_applicable' | 'no_issues' | 'evaluated'
      pointsDeducted?: number
      maxDeduction?: number
      currentValue?: string | number
      requiredServices?: string[]
      isApplicable?: boolean
      regulatoryBasis?: string
    }>
    evaluatedCategories?: number
    totalApplicableCategories?: number
    methodology?: string
  }
}

export default function ComplianceHealthScoreModal({
  isOpen,
  onClose,
  clientName,
  complianceHealth,
}: ComplianceHealthScoreModalProps) {
  if (!isOpen) return null

  const generatePDF = () => {
    try {
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'letter',
      })

      const pageWidth = pdf.internal.pageSize.getWidth()
      const pageHeight = pdf.internal.pageSize.getHeight()
      const margin = 15
      const maxWidth = pageWidth - (margin * 2)
      let yPosition = margin

      // Helper function to add text with word wrapping and page breaks
      const addText = (
        text: string,
        fontSize: number,
        isBold: boolean = false,
        color: [number, number, number] = [0, 0, 0],
        xOffset: number = 0
      ) => {
        pdf.setFontSize(fontSize)
        pdf.setFont('helvetica', isBold ? 'bold' : 'normal')
        pdf.setTextColor(color[0], color[1], color[2])
        
        const lines = pdf.splitTextToSize(text, maxWidth - xOffset)
        lines.forEach((line: string) => {
          if (yPosition > pageHeight - margin - 20) {
            pdf.addPage()
            yPosition = margin
            // Add header to new page
            addHeaderFooter()
          }
          pdf.text(line, margin + xOffset, yPosition)
          yPosition += fontSize * 0.6
        })
        yPosition += 3
      }

      // Helper function to add header and footer
      const addHeaderFooter = () => {
        pdf.setDrawColor(200, 200, 200)
        pdf.setLineWidth(0.5)
        // Header line
        pdf.line(margin, margin - 5, pageWidth - margin, margin - 5)
        
        pdf.setFontSize(10)
        pdf.setFont('helvetica', 'normal')
        pdf.setTextColor(100, 100, 100)
        pdf.text('Compliance Health Score Breakdown', pageWidth / 2, margin - 2, { align: 'center' })
        
        // Footer line
        pdf.line(margin, pageHeight - margin + 5, pageWidth - margin, pageHeight - margin + 5)
        const pageNum = pdf.getCurrentPageInfo().pageNumber
        const totalPages = pdf.getNumberOfPages()
        pdf.text(`Page ${pageNum} of ${totalPages}`, pageWidth / 2, pageHeight - margin + 8, { align: 'center' })
      }

      // Add initial header
      addHeaderFooter()
      yPosition = margin + 10

      // Title
      pdf.setFontSize(20)
      pdf.setFont('helvetica', 'bold')
      pdf.setTextColor(0, 0, 0)
      pdf.text('COMPLIANCE HEALTH SCORE BREAKDOWN', pageWidth / 2, yPosition, { align: 'center' })
      yPosition += 8

      // Client name if available
      if (clientName) {
        pdf.setFontSize(14)
        pdf.setFont('helvetica', 'normal')
        pdf.setTextColor(60, 60, 60)
        pdf.text(clientName, pageWidth / 2, yPosition, { align: 'center' })
        yPosition += 6
      }

      // Date
      const reportDate = new Date().toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
      pdf.setFontSize(10)
      pdf.setFont('helvetica', 'normal')
      pdf.setTextColor(100, 100, 100)
      pdf.text(`Generated: ${reportDate}`, pageWidth / 2, yPosition, { align: 'center' })
      yPosition += 10

      // Score Display - Large and prominent
      pdf.setFontSize(36)
      pdf.setFont('helvetica', 'bold')
      const scoreColor = complianceHealth.score >= 80 
        ? [5, 150, 105] // green
        : complianceHealth.score >= 60
        ? [217, 119, 6] // yellow
        : [220, 38, 38] // red
      pdf.setTextColor(scoreColor[0] ?? 0, scoreColor[1] ?? 0, scoreColor[2] ?? 0)
      pdf.text(`${complianceHealth.score}`, pageWidth / 2, yPosition, { align: 'center' })
      yPosition += 8
      
      pdf.setFontSize(18)
      pdf.setTextColor(100, 100, 100)
      pdf.text('/ 100', pageWidth / 2, yPosition, { align: 'center' })
      yPosition += 6

      // Evaluated categories
      pdf.setFontSize(10)
      pdf.setFont('helvetica', 'normal')
      pdf.setTextColor(100, 100, 100)
      pdf.text(
        `Evaluated Categories: ${complianceHealth.evaluatedCategories || 0} of ${complianceHealth.totalApplicableCategories || 0}`,
        pageWidth / 2,
        yPosition,
        { align: 'center' }
      )
      yPosition += 12

      // Risk Drivers Section
      if (complianceHealth.riskDrivers && complianceHealth.riskDrivers.length > 0) {
        pdf.setFontSize(14)
        pdf.setFont('helvetica', 'bold')
        pdf.setTextColor(0, 0, 0)
        pdf.text('PRIMARY RISK DRIVERS', margin, yPosition)
        yPosition += 6

        complianceHealth.riskDrivers.forEach((driver) => {
          if (yPosition > pageHeight - margin - 15) {
            pdf.addPage()
            yPosition = margin + 10
            addHeaderFooter()
          }

          // Severity indicator
          const severityColor = driver.severity === 'high'
            ? [220, 38, 38] // red
            : driver.severity === 'medium'
            ? [217, 119, 6] // orange
            : [59, 130, 246] // blue
          
          pdf.setFontSize(10)
          pdf.setFont('helvetica', 'bold')
          pdf.setTextColor(severityColor[0] ?? 0, severityColor[1] ?? 0, severityColor[2] ?? 0)
          pdf.text(`${driver.severity.toUpperCase()}:`, margin, yPosition)
          
          pdf.setFont('helvetica', 'normal')
          pdf.setTextColor(60, 60, 60)
          addText(driver.message, 10, false, [60, 60, 60], 25)
          yPosition += 2
        })
        yPosition += 8
      }

      // Score Breakdown Section
      pdf.setFontSize(14)
      pdf.setFont('helvetica', 'bold')
      pdf.setTextColor(0, 0, 0)
      pdf.text('SCORE BREAKDOWN', margin, yPosition)
      yPosition += 8

      if (complianceHealth.breakdown && complianceHealth.breakdown.length > 0) {
        complianceHealth.breakdown.forEach((item) => {
          if (yPosition > pageHeight - margin - 25) {
            pdf.addPage()
            yPosition = margin + 10
            addHeaderFooter()
          }

          // Category label
          pdf.setFontSize(11)
          pdf.setFont('helvetica', 'bold')
          pdf.setTextColor(0, 0, 0)
          pdf.text(item.categoryLabel, margin, yPosition)
          
          // Status badge
          const statusX = margin + pdf.getTextWidth(item.categoryLabel) + 3
          pdf.setFontSize(8)
          pdf.setFont('helvetica', 'normal')
          if (item.status === 'not_applicable') {
            pdf.setTextColor(100, 100, 100)
            pdf.text('[Not Applicable]', statusX, yPosition)
          } else if (item.status === 'no_issues') {
            pdf.setTextColor(5, 150, 105)
            pdf.text('[No Issues]', statusX, yPosition)
          } else {
            pdf.setTextColor(220, 38, 38)
            pdf.text('[Issues Found]', statusX, yPosition)
          }
          yPosition += 5

          // Description
          pdf.setFontSize(9)
          pdf.setFont('helvetica', 'normal')
          pdf.setTextColor(100, 100, 100)
          addText(item.description, 9, false, [100, 100, 100])

          // Additional info
          if (item.status === 'not_applicable' && item.requiredServices && item.requiredServices.length > 0) {
            pdf.setFontSize(8)
            pdf.setFont('helvetica', 'italic')
            pdf.setTextColor(120, 120, 120)
            addText(`Requires: ${item.requiredServices.join(', ')}`, 8, false, [120, 120, 120], 5)
          }
          
          if (item.isApplicable && item.regulatoryBasis) {
            pdf.setFontSize(8)
            pdf.setFont('helvetica', 'normal')
            pdf.setTextColor(80, 80, 80)
            addText(`Basis: ${item.regulatoryBasis}`, 8, false, [80, 80, 80], 5)
          }

          // Points deduction (right aligned) - calculate based on description height
          const descriptionLines = pdf.splitTextToSize(item.description, maxWidth)
          const descriptionHeight = descriptionLines.length * 5.4
          const pointsY = yPosition - descriptionHeight + 5
          const pointsX = pageWidth - margin - 5
          
          pdf.setFontSize(10)
          if (item.status === 'evaluated') {
            pdf.setFont('helvetica', 'bold')
            pdf.setTextColor(220, 38, 38)
            pdf.text(`-${item.pointsDeducted || 0} pts`, pointsX, pointsY, { align: 'right' })
            if (item.maxDeduction) {
              pdf.setFontSize(8)
              pdf.setFont('helvetica', 'normal')
              pdf.setTextColor(100, 100, 100)
              pdf.text(`(Max: -${item.maxDeduction})`, pointsX, pointsY + 4, { align: 'right' })
            }
          } else if (item.status === 'no_issues') {
            pdf.setFont('helvetica', 'normal')
            pdf.setTextColor(5, 150, 105)
            pdf.text('0 pts', pointsX, pointsY, { align: 'right' })
          } else {
            pdf.setFont('helvetica', 'normal')
            pdf.setTextColor(150, 150, 150)
            pdf.text('N/A', pointsX, pointsY, { align: 'right' })
          }

          yPosition += 3
          
          // Divider line
          pdf.setDrawColor(220, 220, 220)
          pdf.setLineWidth(0.2)
          pdf.line(margin, yPosition, pageWidth - margin, yPosition)
          yPosition += 5
        })
      } else {
        pdf.setFontSize(10)
        pdf.setFont('helvetica', 'normal')
        pdf.setTextColor(100, 100, 100)
        pdf.text('No breakdown data available.', margin, yPosition)
        yPosition += 6
      }

      // Methodology Section
      if (complianceHealth.methodology) {
        if (yPosition > pageHeight - margin - 20) {
          pdf.addPage()
          yPosition = margin + 10
          addHeaderFooter()
        }

        yPosition += 5
        pdf.setDrawColor(59, 130, 246)
        pdf.setLineWidth(0.5)
        pdf.setFillColor(239, 246, 255)
        pdf.rect(margin, yPosition - 3, pageWidth - (margin * 2), 15, 'F')
        pdf.rect(margin, yPosition - 3, pageWidth - (margin * 2), 15, 'S')
        
        pdf.setFontSize(10)
        pdf.setFont('helvetica', 'bold')
        pdf.setTextColor(30, 64, 175)
        pdf.text('Methodology', margin + 3, yPosition + 3)
        
        pdf.setFontSize(9)
        pdf.setFont('helvetica', 'normal')
        pdf.setTextColor(30, 58, 138)
        const methodologyLines = pdf.splitTextToSize(complianceHealth.methodology, maxWidth - 6)
        methodologyLines.forEach((line: string, idx: number) => {
          pdf.text(line, margin + 3, yPosition + 7 + (idx * 4))
        })
        yPosition += 18
      }

      // Add footer to all pages
      const totalPages = pdf.getNumberOfPages()
      for (let i = 1; i <= totalPages; i++) {
        pdf.setPage(i)
        pdf.setFontSize(8)
        pdf.setFont('helvetica', 'normal')
        pdf.setTextColor(150, 150, 150)
        pdf.text(
          `Page ${i} of ${totalPages}`,
          pageWidth / 2,
          pageHeight - margin + 8,
          { align: 'center' }
        )
      }

      // Set PDF metadata
      pdf.setProperties({
        title: 'Compliance Health Score Breakdown',
        subject: 'Compliance Health Score Report',
        author: 'Compliance Hub',
        creator: 'Compliance Hub',
      })

      // Generate filename
      const fileName = `Compliance_Health_Score_${clientName ? clientName.replace(/\s+/g, '_') : 'Report'}_${new Date().toISOString().split('T')[0]}.pdf`
      
      // Save PDF
      pdf.save(fileName)
    } catch (error) {
      console.error('Error generating PDF:', error)
      alert('Failed to generate PDF. Please try again.')
    }
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
            Compliance Health Score Breakdown
          </h2>
          <div className="flex items-center gap-3">
            <button
              onClick={generatePDF}
              className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors shadow-sm hover:shadow-md"
              title="Download PDF"
            >
              <Download className="w-4 h-4" />
              <span className="hidden sm:inline">Download PDF</span>
            </button>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {/* Score Summary */}
          <div className="mb-6 pb-6 border-b border-gray-200 dark:border-gray-700">
            <div className="flex items-baseline gap-3 mb-2">
              <span className="text-5xl font-bold text-green-600 dark:text-green-400">
                {complianceHealth.score}
              </span>
              <span className="text-2xl text-gray-500 dark:text-gray-400">/ 100</span>
            </div>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Evaluated Categories: {complianceHealth.evaluatedCategories || 0} of{' '}
              {complianceHealth.totalApplicableCategories || 0}
            </p>
          </div>

          {/* Risk Drivers */}
          {complianceHealth.riskDrivers && complianceHealth.riskDrivers.length > 0 && (
            <div className="mb-6 pb-6 border-b border-gray-200 dark:border-gray-700">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
                Primary Risk Drivers
              </h3>
              <ul className="space-y-2">
                {complianceHealth.riskDrivers.map((driver, idx) => (
                  <li
                    key={idx}
                    className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400"
                  >
                    <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0" />
                    <span>
                      <span className="font-medium capitalize">{driver.severity}:</span> {driver.message}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Score Breakdown */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Score Breakdown
            </h3>
            <div className="space-y-3">
              {complianceHealth.breakdown && complianceHealth.breakdown.length > 0 ? (
                complianceHealth.breakdown.map((item) => (
                  <div
                    key={item.category}
                    className="flex justify-between items-start p-4 bg-gray-50 dark:bg-gray-800/50 rounded-lg border border-gray-200 dark:border-gray-700"
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-medium text-sm text-gray-900 dark:text-gray-100">
                          {item.categoryLabel}
                        </span>
                        {item.status === 'not_applicable' && (
                          <span className="text-xs px-2 py-0.5 bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-400 rounded">
                            Not Applicable
                          </span>
                        )}
                        {item.status === 'no_issues' && (
                          <span className="text-xs px-2 py-0.5 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 rounded">
                            No Issues
                          </span>
                        )}
                        {item.status === 'evaluated' && (
                          <span className="text-xs px-2 py-0.5 bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400 rounded">
                            Issues Found
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-gray-600 dark:text-gray-400 mb-1">{item.description}</p>
                      {item.status === 'not_applicable' && item.requiredServices && item.requiredServices.length > 0 && (
                        <p className="text-xs text-gray-500 dark:text-gray-500 italic">
                          Requires: {item.requiredServices.join(', ')}
                        </p>
                      )}
                      {item.status === 'not_applicable' && (!item.requiredServices || item.requiredServices.length === 0) && (
                        <p className="text-xs text-gray-500 dark:text-gray-500 italic">
                          Requires at least one active service
                        </p>
                      )}
                      {item.isApplicable && item.regulatoryBasis && (
                        <p className="text-xs text-gray-500 dark:text-gray-500 mt-1">
                          <span className="font-medium">Basis:</span> {item.regulatoryBasis}
                        </p>
                      )}
                    </div>
                    <div className="text-right ml-4">
                      {item.status === 'evaluated' && (
                        <div>
                          <span className="text-red-600 dark:text-red-400 font-semibold text-sm">
                            -{item.pointsDeducted || 0} pts
                          </span>
                          {item.maxDeduction && (
                            <div className="text-xs text-gray-500 dark:text-gray-500 mt-0.5">
                              (Max: -{item.maxDeduction})
                            </div>
                          )}
                          {item.currentValue && (
                            <div className="text-xs text-gray-500 dark:text-gray-500 mt-0.5">
                              Value: {item.currentValue}
                            </div>
                          )}
                        </div>
                      )}
                      {item.status === 'no_issues' && (
                        <div>
                          <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400 mx-auto" />
                          <div className="text-xs text-gray-500 dark:text-gray-500 mt-0.5">0 pts</div>
                        </div>
                      )}
                      {item.status === 'not_applicable' && (
                        <div>
                          <span className="text-gray-400 dark:text-gray-600 text-sm">N/A</span>
                          <div className="text-xs text-gray-500 dark:text-gray-500 mt-0.5">0 pts</div>
                        </div>
                      )}
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-sm text-gray-500 dark:text-gray-400">No breakdown data available.</p>
              )}
            </div>

            {/* Methodology */}
            {complianceHealth.methodology && (
              <div className="mt-6 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
                <p className="text-xs text-blue-800 dark:text-blue-300">
                  <span className="font-medium">Methodology:</span> {complianceHealth.methodology}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

