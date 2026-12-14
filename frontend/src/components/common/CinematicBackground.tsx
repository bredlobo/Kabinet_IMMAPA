import { motion, useTransform, type MotionValue } from 'framer-motion'

interface CinematicBackgroundProps {
  tiltX: MotionValue<number>
  tiltY: MotionValue<number>
  reduce?: boolean
  variant?: 'hero' | 'auth'
}

const PARTICLES = [
  { x: '12%', y: '18%', size: 3, tone: 'bg-navy-200/70', delay: 0 },
  { x: '28%', y: '72%', size: 2.5, tone: 'bg-navy-400/70', delay: 1.2 },
  { x: '45%', y: '24%', size: 2, tone: 'bg-maroon-300/75', delay: 2.1 },
  { x: '62%', y: '14%', size: 3, tone: 'bg-navy-200/60', delay: 0.6 },
  { x: '78%', y: '34%', size: 2.5, tone: 'bg-navy-400/80', delay: 1.8 },
  { x: '86%', y: '68%', size: 3, tone: 'bg-maroon-300/70', delay: 0.9 },
  { x: '18%', y: '52%', size: 2, tone: 'bg-white/60', delay: 2.7 },
  { x: '71%', y: '82%', size: 2.5, tone: 'bg-navy-200/65', delay: 1.5 },
  { x: '52%', y: '64%', size: 2, tone: 'bg-navy-400/60', delay: 0.3 },
  { x: '34%', y: '40%', size: 2, tone: 'bg-white/50', delay: 2.4 },
]

export function CinematicBackground({
  tiltX,
  tiltY,
  reduce = false,
  variant = 'hero',
}: CinematicBackgroundProps) {
  const blueOrbX = useTransform(tiltX, [-1, 1], [-28, 28])
  const blueOrbY = useTransform(tiltY, [-1, 1], [-22, 22])

  const maroonOrbX = useTransform(tiltX, [-1, 1], [24, -24])
  const maroonOrbY = useTransform(tiltY, [-1, 1], [18, -18])

  const gridX = useTransform(tiltX, [-1, 1], [-10, 10])
  const gridY = useTransform(tiltY, [-1, 1], [-10, 10])

  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
    >
      {/* Base Royal Blue to Deep Navy atmospheric gradient */}
      <div
        className="absolute inset-0"
        style={{
          background:
            variant === 'hero'
              ? 'radial-gradient(120% 90% at 15% 10%, #1579E6 0%, #0D3E7C 38%, #0A1F44 74%, #06132B 100%)'
              : 'radial-gradient(110% 100% at 20% 15%, #0D3E7C 0%, #0A1F44 58%, #06132B 100%)',
        }}
      />

      {/* Parallax Architectural Grid */}
      <motion.div
        style={reduce ? undefined : { x: gridX, y: gridY }}
        className="absolute -inset-8 bg-grid-pattern opacity-70"
      />

      {/* Subtle dot noise */}
      <div className="absolute inset-0 bg-noise opacity-50" />

      {/* Luminous Electric Azure Orb (Blue 60% family) */}
      <motion.div
        style={reduce ? undefined : { x: blueOrbX, y: blueOrbY }}
        className="absolute -top-28 -left-24 w-[460px] h-[460px] rounded-full opacity-45 blur-3xl animate-orb-slow"
      >
        <div
          className="w-full h-full rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(91,175,249,0.75) 0%, rgba(21,121,230,0.4) 45%, transparent 72%)',
          }}
        />
      </motion.div>

      {/* Secondary Sky Blue Glow */}
      <motion.div
        style={reduce ? undefined : { x: maroonOrbX, y: blueOrbY }}
        className="absolute top-1/3 right-[-120px] w-[420px] h-[420px] rounded-full opacity-35 blur-3xl animate-orb-reverse"
      >
        <div
          className="w-full h-full rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(21,121,230,0.7) 0%, rgba(13,62,124,0.35) 55%, transparent 75%)',
          }}
        />
      </motion.div>

      {/* Signature Maroon / Crimson Ambient Accent Orb (10-15% Accent) */}
      <motion.div
        style={reduce ? undefined : { x: maroonOrbX, y: maroonOrbY }}
        className="absolute -bottom-32 right-[8%] w-[460px] h-[460px] rounded-full opacity-55 blur-3xl animate-orb-slow"
      >
        <div
          className="w-full h-full rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(212,25,60,0.65) 0%, rgba(143,0,26,0.48) 42%, rgba(84,0,18,0.22) 68%, transparent 80%)',
          }}
        />
      </motion.div>

      {/* Constellation / Geometric Accent Rings (lightweight SVG) */}
      <svg
        className="absolute inset-0 w-full h-full opacity-20"
        viewBox="0 0 1200 720"
        preserveAspectRatio="xMidYMid slice"
      >
        <circle
          cx="920"
          cy="340"
          r="240"
          fill="none"
          stroke="#B9DEFF"
          strokeWidth="0.75"
          strokeDasharray="4 8"
        />
        <circle
          cx="920"
          cy="340"
          r="340"
          fill="none"
          stroke="#FF6B7A"
          strokeWidth="0.6"
          strokeOpacity="0.55"
        />
        <line
          x1="120"
          y1="140"
          x2="420"
          y2="210"
          stroke="#B9DEFF"
          strokeWidth="0.6"
          strokeOpacity="0.45"
        />
        <line
          x1="420"
          y1="210"
          x2="760"
          y2="120"
          stroke="#5BAFF9"
          strokeWidth="0.6"
          strokeOpacity="0.45"
        />
      </svg>

      {/* Lightweight Floating Particles (10 dots for smooth mobile FPS) */}
      {PARTICLES.map((p, idx) => (
        <motion.span
          key={idx}
          style={{ left: p.x, top: p.y, width: p.size * 2, height: p.size * 2 }}
          animate={
            reduce
              ? undefined
              : {
                  y: [0, -14, 0],
                  opacity: [0.35, 0.9, 0.35],
                }
          }
          transition={{
            duration: 5 + (idx % 4),
            repeat: Infinity,
            delay: p.delay,
            ease: 'easeInOut',
          }}
          className={`absolute rounded-full ${p.tone}`}
        />
      ))}
    </div>
  )
}
