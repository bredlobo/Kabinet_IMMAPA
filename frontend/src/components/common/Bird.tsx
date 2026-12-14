import { motion } from 'framer-motion'

export type Mood = 'idle' | 'wrong' | 'happy'

interface BirdProps {
  mood?: Mood
  size?: number
}

// Maskot Cendrawasih IMMAPA (SVG ringan). wrong = menggeleng, happy = mengangguk
export function Bird({ mood = 'idle', size = 96 }: BirdProps) {
  const animation =
    mood === 'wrong'
      ? { rotate: [0, -12, 12, -8, 8, 0] }
      : mood === 'happy'
        ? { y: [0, 6, -4, 6, 0], scale: [1, 1.05, 1] }
        : { rotate: [0, 2.5, 0], y: [0, -3, 0] }

  return (
    <motion.svg
      role="img"
      aria-label="Maskot Cendrawasih IMMAPA"
      width={size}
      height={size}
      viewBox="0 0 96 96"
      animate={animation}
      transition={{
        duration: mood === 'idle' ? 3.6 : 0.6,
        repeat: mood === 'idle' ? Infinity : 0,
        ease: 'easeInOut',
      }}
    >
      <defs>
        <linearGradient id="cendrawasih-plume" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0%" stopColor="#D4193C" />
          <stop offset="55%" stopColor="#FF6B7A" />
          <stop offset="100%" stopColor="#EAF6FF" />
        </linearGradient>
        <linearGradient id="cendrawasih-sky" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0%" stopColor="#1579E6" />
          <stop offset="100%" stopColor="#B9DEFF" />
        </linearGradient>
      </defs>

      <path
        d="M8 82C28 78 44 62 50 44"
        stroke="url(#cendrawasih-plume)"
        strokeWidth="5"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M16 90C38 82 55 66 60 46"
        stroke="url(#cendrawasih-sky)"
        strokeWidth="4"
        strokeLinecap="round"
        fill="none"
      />
      <ellipse cx="54" cy="46" rx="20" ry="16" fill="#FFFFFF" />
      <path
        d="M40 48c8 5 18 5 26-2"
        stroke="#B9DEFF"
        strokeWidth="2.5"
        strokeLinecap="round"
        fill="none"
      />
      <circle cx="68" cy="34" r="11" fill="#FFFFFF" />
      <path d="M78 33l11 3-11 4.5z" fill="#D4193C" />
      <circle cx="71" cy="32" r="2.3" fill="#0A1F44" />
      <path
        d="M59 24c2-8 8-12 15-12"
        stroke="#FF6B7A"
        strokeWidth="3"
        strokeLinecap="round"
        fill="none"
      />
    </motion.svg>
  )
}
