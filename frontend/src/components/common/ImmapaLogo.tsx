interface ImmapaLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl'
  showText?: boolean
  subtitle?: string
}

const SIZE_MAP = {
  sm: 'w-9 h-9',
  md: 'w-10 h-10',
  lg: 'w-14 h-14',
  xl: 'w-24 h-24',
}

export function ImmapaLogo({
  size = 'md',
  showText = false,
  subtitle = 'Kabinet IMMAPA · Telkom Univ',
}: ImmapaLogoProps) {
  return (
    <div className="inline-flex items-center gap-3 min-w-0">
      <div
        className={`relative shrink-0 rounded-full p-[2px] bg-gradient-to-tr from-navy-600 via-navy-400/70 to-maroon-500 shadow-[0_0_22px_rgba(21,121,230,0.35)] ${SIZE_MAP[size]}`}
      >
        <img
          src="/logo-immapa.jpg"
          alt="Logo IMMAPA"
          className="w-full h-full rounded-full object-cover bg-[#151A42]"
        />
      </div>

      {showText && (
        <div className="flex flex-col leading-none min-w-0">
          <span className="font-head text-base font-extrabold tracking-tight text-white truncate">
            IMMAPA <span className="text-maroon-300">Kabinet</span>
          </span>
          <span className="mt-1 font-mono text-[10px] font-semibold uppercase tracking-widest text-white/50 truncate">
            {subtitle}
          </span>
        </div>
      )}
    </div>
  )
}
