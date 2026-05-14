export const CLIENT_TIERS = [
  {
    id: 'LAUNCH',
    label: 'Launch',
    description:
      'For mortgage companies not yet licensed and preparing to enter the market.',
  },
  {
    id: 'GROW',
    label: 'Grow',
    description:
      'For smaller teams licensed in 1–5 states, needing light support to stay compliant.',
  },
  {
    id: 'SCALE',
    label: 'Scale',
    description:
      'For growing mortgage companies operating in 6–12 states who need structured oversight and training.',
  },
  {
    id: 'THRIVE',
    label: 'Thrive',
    description:
      'For high-volume mortgage companies licensed in 13–34 states with more complex operations.',
  },
  {
    id: 'ENTERPRISE',
    label: 'Enterprise',
    description:
      'For national mortgage companies licensed in 35+ states with up to 100 Loan Officers.',
  },
  {
    id: 'ENTERPRISE_PLUS',
    label: 'Enterprise Plus',
    description:
      'For national mortgage companies licensed in 35+ states with 101–1,000 Loan Officers.',
  },
] as const

export type ClientTierId = typeof CLIENT_TIERS[number]['id']





