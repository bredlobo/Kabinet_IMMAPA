import { useCallback, useEffect, useState } from 'react'
import { useMotionValue, useSpring } from 'framer-motion'

interface DeviceOrientationEventWithPermission {
  requestPermission?: () => Promise<'granted' | 'denied'>
}

const clamp = (value: number, min = -1, max = 1) =>
  Math.max(min, Math.min(max, value))

// Signature interaction: Gyroscope di smartphone (dengan iOS permission opsional)
// dan pointer parallax di desktop. Selalu menghormati prefers-reduced-motion.
export function useTiltParallax() {
  const rawX = useMotionValue(0)
  const rawY = useMotionValue(0)

  const x = useSpring(rawX, { stiffness: 120, damping: 22, mass: 0.6 })
  const y = useSpring(rawY, { stiffness: 120, damping: 22, mass: 0.6 })

  const [needsPermission, setNeedsPermission] = useState(false)
  const [motionEnabled, setMotionEnabled] = useState(true)
  const [gyroActive, setGyroActive] = useState(false)

  const reduce =
    typeof matchMedia !== 'undefined' &&
    matchMedia('(prefers-reduced-motion: reduce)').matches

  const active = !reduce && motionEnabled

  const handleOrientation = useCallback(
    (event: DeviceOrientationEvent) => {
      if (event.gamma === null && event.beta === null) return
      setGyroActive(true)
      // Normalized & clamped tilt angle so UI never shakes excessively
      const nx = clamp((event.gamma ?? 0) / 32)
      const ny = clamp(((event.beta ?? 45) - 45) / 32)
      rawX.set(nx)
      rawY.set(ny)
    },
    [rawX, rawY],
  )

  useEffect(() => {
    if (!active) {
      rawX.set(0)
      rawY.set(0)
      return
    }

    const doe = (
      window as unknown as {
        DeviceOrientationEvent?: DeviceOrientationEventWithPermission
      }
    ).DeviceOrientationEvent

    if (doe && typeof doe.requestPermission === 'function') {
      setNeedsPermission(true)
    } else if (typeof window !== 'undefined' && 'DeviceOrientationEvent' in window) {
      window.addEventListener('deviceorientation', handleOrientation, {
        passive: true,
      })
    }

    const handlePointerMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return
      const nx = clamp((event.clientX / window.innerWidth) * 2 - 1)
      const ny = clamp((event.clientY / window.innerHeight) * 2 - 1)
      rawX.set(nx)
      rawY.set(ny)
    }

    const handlePointerLeave = () => {
      rawX.set(0)
      rawY.set(0)
    }

    window.addEventListener('pointermove', handlePointerMove, { passive: true })
    window.addEventListener('pointerleave', handlePointerLeave)

    return () => {
      window.removeEventListener('deviceorientation', handleOrientation)
      window.removeEventListener('pointermove', handlePointerMove)
      window.removeEventListener('pointerleave', handlePointerLeave)
    }
  }, [active, handleOrientation, rawX, rawY])

  const enable = useCallback(async () => {
    const doe = (
      window as unknown as {
        DeviceOrientationEvent?: DeviceOrientationEventWithPermission
      }
    ).DeviceOrientationEvent

    if (doe && typeof doe.requestPermission === 'function') {
      try {
        const result = await doe.requestPermission()
        if (result === 'granted') {
          window.addEventListener('deviceorientation', handleOrientation, {
            passive: true,
          })
          setNeedsPermission(false)
          setMotionEnabled(true)
          setGyroActive(true)
        }
      } catch {
        // Fallback gracefully to pointer / static mode
      }
    } else {
      setMotionEnabled(true)
    }
  }, [handleOrientation])

  const toggleMotion = useCallback(() => {
    setMotionEnabled((prev) => !prev)
  }, [])

  return {
    x,
    y,
    needsPermission,
    motionEnabled,
    gyroActive,
    enable,
    toggleMotion,
    reduce: !active,
  }
}
