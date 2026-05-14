'use client'

import { Shield, ShoppingCart, X, ArrowRight } from 'lucide-react'

interface AddRAChoiceModalProps {
  open: boolean
  onClose: () => void
  onTrackCurrent: () => void
  onOrderService: () => void
}

/**
 * Step-1 disambiguation modal for "Add Registered Agent" on client profile.
 *
 * Two actions are intentionally distinct:
 *  - Track current agent: record an existing RA (EASE or third party) with no
 *    billing or filing initiated. Inserts into the `registered_agents` table.
 *  - Order new Elite RA service: launch the NewServiceOrderWizard to initiate
 *    EASE taking over as the RA — creates a service_order and eventually a
 *    registered_agent_services billing row.
 *
 * This replaces the prior single-button flow that always opened the
 * "track-current" form, which conflated recording with ordering.
 */
export function AddRAChoiceModal({
  open,
  onClose,
  onTrackCurrent,
  onOrderService,
}: AddRAChoiceModalProps) {
  if (!open) return null

  return (
    <div
      style={{
        position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        zIndex: 1000, padding: 16,
      }}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: '#FFF', borderRadius: 12, width: '100%', maxWidth: 560,
          boxShadow: '0 20px 60px rgba(0,0,0,0.2)',
        }}
      >
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '18px 24px', borderBottom: '1px solid #DEE2E6',
        }}>
          <div>
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#1B3A5C' }}>
              Add Registered Agent
            </h3>
            <p style={{ margin: '4px 0 0', fontSize: 12, color: '#6C757D' }}>
              What are you adding?
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4, color: '#6C757D' }}
          >
            <X size={18} />
          </button>
        </div>

        <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <button
            type="button"
            onClick={onTrackCurrent}
            style={{
              display: 'flex', alignItems: 'flex-start', gap: 14,
              padding: '16px 18px', borderRadius: 10,
              border: '1px solid #DEE2E6', background: '#FFF',
              textAlign: 'left', cursor: 'pointer', width: '100%',
              transition: 'border-color 0.15s, background 0.15s',
            }}
            onMouseEnter={(e) => { e.currentTarget.style.borderColor = '#035F9E'; e.currentTarget.style.background = '#F5F9FD' }}
            onMouseLeave={(e) => { e.currentTarget.style.borderColor = '#DEE2E6'; e.currentTarget.style.background = '#FFF' }}
          >
            <div style={{
              flexShrink: 0,
              width: 40, height: 40, borderRadius: 8,
              background: '#E8F1F9', display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: '#035F9E',
            }}>
              <Shield size={20} />
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 700, fontSize: 14, color: '#1B3A5C', marginBottom: 4 }}>
                Track current agent
              </div>
              <div style={{ fontSize: 12, color: '#6C757D', lineHeight: 1.5 }}>
                Record an existing registered agent (EASE or third party) for a state.
                No billing or filing is initiated — this is for compliance tracking only.
              </div>
            </div>
            <ArrowRight size={16} style={{ color: '#ADB5BD', flexShrink: 0, marginTop: 12 }} />
          </button>

          <button
            type="button"
            onClick={onOrderService}
            style={{
              display: 'flex', alignItems: 'flex-start', gap: 14,
              padding: '16px 18px', borderRadius: 10,
              border: '1px solid #035F9E', background: '#035F9E',
              textAlign: 'left', cursor: 'pointer', width: '100%',
              color: '#FFF',
              transition: 'background 0.15s',
            }}
            onMouseEnter={(e) => { e.currentTarget.style.background = '#024C7E' }}
            onMouseLeave={(e) => { e.currentTarget.style.background = '#035F9E' }}
          >
            <div style={{
              flexShrink: 0,
              width: 40, height: 40, borderRadius: 8,
              background: 'rgba(255,255,255,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: '#FFF',
            }}>
              <ShoppingCart size={20} />
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 4 }}>
                Order new Elite RA service
              </div>
              <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.88)', lineHeight: 1.5 }}>
                EASE takes over as the registered agent. Creates a billable service order
                and routes it through the Elite RA filing workflow.
              </div>
            </div>
            <ArrowRight size={16} style={{ color: 'rgba(255,255,255,0.9)', flexShrink: 0, marginTop: 12 }} />
          </button>
        </div>

        <div style={{
          padding: '14px 24px', borderTop: '1px solid #F1F3F5',
          fontSize: 11, color: '#868E96', lineHeight: 1.4,
        }}>
          Not sure which? Use &ldquo;Track current agent&rdquo; when the agent already exists
          (regardless of whether that&rsquo;s EASE historically or a third party). Use
          &ldquo;Order new Elite RA service&rdquo; when the client wants EASE to become the
          registered agent going forward.
        </div>
      </div>
    </div>
  )
}
