import { motion } from 'framer-motion'

interface TabsProps {
  tabs: string[]
  value: string
  onChange: (tab: string) => void
  layoutId?: string
}

export function Tabs({
  tabs,
  value,
  onChange,
  layoutId = 'active-tab-pill',
}: TabsProps) {
  return (
    <div
      role="tablist"
      className="inline-flex gap-1 p-1 rounded-2xl bg-white/[0.04] border border-white/10 overflow-x-auto max-w-full mb-4"
    >
      {tabs.map((tab) => {
        const isSelected = value === tab
        return (
          <button
            key={tab}
            role="tab"
            aria-selected={isSelected}
            onClick={() => onChange(tab)}
            className={`relative min-h-[38px] px-4 rounded-xl text-sm font-semibold whitespace-nowrap transition-colors ${
              isSelected ? 'text-white' : 'text-white/60 hover:text-white'
            }`}
          >
            {isSelected && (
              <motion.span
                layoutId={layoutId}
                transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                className="absolute inset-0 rounded-xl bg-gradient-to-r from-navy-600 to-navy-800 border border-navy-400/40 shadow-sm"
              />
            )}
            <span className="relative z-10">{tab}</span>
          </button>
        )
      })}
    </div>
  )
}
