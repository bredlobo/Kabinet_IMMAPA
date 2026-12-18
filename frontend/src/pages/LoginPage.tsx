import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { AnimatePresence, motion, useTransform } from 'framer-motion'
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  ShieldCheck,
} from 'lucide-react'
import { ImmapaLogo } from '../components/common/ImmapaLogo'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { useTiltParallax } from '../hooks/useTiltParallax'
import { api } from '../services/api'
import type { User } from '../types'

const loginSchema = z.object({
  nim: z.string().regex(/^\d{10}$/, 'NIM harus 10 digit angka'),
  password: z.string().min(1, 'Password wajib diisi'),
})

const passwordSchema = z
  .object({
    password: z.string().min(8, 'Minimal 8 karakter'),
    confirm: z.string(),
  })
  .refine((val) => val.password === val.confirm, {
    message: 'Konfirmasi tidak sama',
    path: ['confirm'],
  })

type LoginFormValues = z.infer<typeof loginSchema>
type PasswordFormValues = z.infer<typeof passwordSchema>

export function LoginPage() {
  const { setUser } = useAuth()
  const { notify } = useToast()
  const navigate = useNavigate()
  const tilt = useTiltParallax()

  const rotateY = useTransform(tilt.x, [-1, 1], [-10, 10])
  const rotateX = useTransform(tilt.y, [-1, 1], [10, -10])

  const [error, setError] = useState('')
  const [successMsg, setSuccessMsg] = useState('')
  const [pendingUser, setPendingUser] = useState<User | null>(null)
  const [showForgot, setShowForgot] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const loginForm = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
  })
  const passwordForm = useForm<PasswordFormValues>({
    resolver: zodResolver(passwordSchema),
  })

  const completeLogin = (user: User) => {
    setSuccessMsg(`Selamat datang, ${user.nama}`)
    setUser({ ...user, mustChangePassword: false })
    notify(`Berhasil masuk sebagai ${user.nama}`, 'success')
    setTimeout(() => navigate('/app'), 600)
  }

  const handleLogin = loginForm.handleSubmit(async (values) => {
    try {
      setSubmitting(true)
      setError('')
      const user = await api.login(values.nim, values.password)
      if (user.mustChangePassword) {
        setPendingUser(user)
      } else {
        completeLogin(user)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal masuk.')
    } finally {
      setSubmitting(false)
    }
  })

  return (
    <div className="min-h-screen grid lg:grid-cols-12 relative overflow-hidden">
      {/* Left Brand Showcase Panel */}
      <div className="hidden lg:flex lg:col-span-6 flex-col justify-between p-12 border-r border-white/10 relative">
        <div className="flex items-center justify-between">
          <Link to="/">
            <ImmapaLogo size="md" showText />
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/65 hover:text-white transition-colors"
          >
            <ArrowLeft size={14} />
            Dashboard Publik
          </Link>
        </div>

        <div className="my-auto max-w-lg space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-maroon-300/30 bg-maroon-800/35 text-xs font-semibold text-maroon-300">
            <ShieldCheck size={14} />
            Portal Internal Kabinet 2027
          </div>

          <h1 className="font-head text-4xl xl:text-[2.75rem] font-extrabold leading-tight">
            Merawat Identitas.{' '}
            <span className="text-shimmer">Menguatkan Solidaritas.</span>
          </h1>

          <p className="text-sm text-white/65 leading-relaxed">
            Masuk dengan NIM terdaftar untuk mengelola program kerja, surat
            menyurat, notulensi rapat (MOM), keuangan divisi, dan kalender
            kabinet.
          </p>

          <motion.div
            style={
              tilt.reduce
                ? undefined
                : { rotateY, rotateX, transformPerspective: 900 }
            }
            className="card flex items-center gap-5 max-w-md"
          >
            <ImmapaLogo size="xl" />
            <div className="text-xs space-y-1.5">
              <p className="font-head font-bold text-sm text-white">
                Akun Demo Pengurus
              </p>
              <p className="text-white/65 leading-relaxed">
                NIM: <span className="num text-white">1101000001</span> –{' '}
                <span className="num text-white">1101000010</span>
                <br />
                Password: <span className="num text-maroon-300">immapa123</span>
              </p>
            </div>
          </motion.div>
        </div>

        <p className="text-xs text-white/40">
          © 2027 Ikatan Mahasiswa Maluku dan Papua · Telkom University
        </p>
      </div>

      {/* Right Login Card Panel */}
      <div className="lg:col-span-6 flex flex-col justify-center items-center p-4 sm:p-8">
        <div className="lg:hidden w-full max-w-md mb-5 flex items-center justify-between">
          <Link to="/">
            <ImmapaLogo size="md" showText />
          </Link>
          <Link
            to="/"
            className="text-xs font-semibold text-white/65 hover:text-white inline-flex items-center gap-1"
          >
            <ArrowLeft size={14} />
            Publik
          </Link>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="card w-full max-w-md !p-6 sm:!p-8"
        >
          <AnimatePresence mode="wait">
            {!pendingUser ? (
              <motion.form
                key="login-form"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                onSubmit={handleLogin}
                noValidate
                className="space-y-4"
              >
                <div>
                  <span className="text-[11px] font-mono font-bold uppercase tracking-widest text-maroon-300">
                    Autentikasi Anggota
                  </span>
                  <h2 className="font-head text-2xl font-extrabold text-white mt-1">
                    Masuk Kabinet
                  </h2>
                  <p className="text-xs sm:text-sm text-white/60 mt-1">
                    Demo NIM:{' '}
                    <span className="num text-white">1101000001</span> ·
                    Password:{' '}
                    <span className="num text-maroon-300">immapa123</span>
                  </p>
                </div>

                {error && (
                  <div
                    role="alert"
                    className="rounded-xl bg-maroon-500/15 border border-maroon-300/40 px-3.5 py-2.5 text-maroon-300 font-medium text-sm"
                  >
                    {error}
                  </div>
                )}

                {successMsg && (
                  <div
                    role="status"
                    className="rounded-xl bg-navy-600/20 border border-navy-400/40 px-3.5 py-2.5 text-navy-200 font-medium text-sm flex items-center gap-2"
                  >
                    <CheckCircle2 size={16} className="text-navy-400" />
                    {successMsg}
                  </div>
                )}

                <div>
                  <label className="block text-sm font-semibold text-white/85 mb-1.5">
                    NIM
                    <input
                      className="input mt-1 num"
                      inputMode="numeric"
                      placeholder="1101000001"
                      aria-describedby="login-nim-err"
                      {...loginForm.register('nim')}
                    />
                  </label>
                  {loginForm.formState.errors.nim?.message && (
                    <p
                      id="login-nim-err"
                      className="text-xs font-medium text-maroon-300 mt-1"
                    >
                      {loginForm.formState.errors.nim.message}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-semibold text-white/85 mb-1.5">
                    Password
                    <div className="relative mt-1">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        className="input pr-12"
                        placeholder="Masukkan password"
                        aria-describedby="login-pw-err"
                        {...loginForm.register('password')}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={
                          showPassword
                            ? 'Sembunyikan password'
                            : 'Tampilkan password'
                        }
                        className="absolute right-1 top-1/2 -translate-y-1/2 min-w-[38px] min-h-[38px] grid place-items-center text-white/55 hover:text-white rounded-lg"
                      >
                        {showPassword ? (
                          <EyeOff size={17} />
                        ) : (
                          <Eye size={17} />
                        )}
                      </button>
                    </div>
                  </label>
                  {loginForm.formState.errors.password?.message && (
                    <p
                      id="login-pw-err"
                      className="text-xs font-medium text-maroon-300 mt-1"
                    >
                      {loginForm.formState.errors.password.message}
                    </p>
                  )}
                </div>

                <button
                  disabled={submitting}
                  className="btn-crimson w-full min-h-[46px]"
                >
                  {submitting ? (
                    <>
                      <Loader2 size={17} className="animate-spin" />
                      Memverifikasi...
                    </>
                  ) : (
                    'Masuk Dashboard'
                  )}
                </button>

                <div className="pt-1 flex items-center justify-between text-xs sm:text-sm">
                  <button
                    type="button"
                    onClick={() => setShowForgot((prev) => !prev)}
                    className="text-navy-200 hover:text-maroon-300 font-medium underline underline-offset-4 min-h-[38px]"
                  >
                    Lupa password?
                  </button>

                  <Link
                    to="/"
                    className="inline-flex items-center gap-1 text-white/55 hover:text-white font-medium min-h-[38px]"
                  >
                    <ArrowLeft size={14} />
                    Dashboard Publik
                  </Link>
                </div>

                <AnimatePresence>
                  {showForgot && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="overflow-hidden"
                    >
                      <p className="text-xs text-white/80 bg-white/[0.05] border border-white/10 rounded-xl p-3.5 leading-relaxed">
                        Reset password dilakukan oleh <b>Ketua</b> atau{' '}
                        <b>Wakil Ketua</b> melalui menu{' '}
                        <b>Pengaturan → Anggota</b>.
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.form>
            ) : (
              <motion.form
                key="change-pw-form"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                onSubmit={passwordForm.handleSubmit(async (values) => {
                  try {
                    setSubmitting(true)
                    setError('')
                    await api.changePassword(values.password)
                    completeLogin(pendingUser)
                  } catch (err) {
                    setError(
                      err instanceof Error
                        ? err.message
                        : 'Gagal menyimpan password baru.',
                    )
                  } finally {
                    setSubmitting(false)
                  }
                })}
                className="space-y-4"
              >
                <div className="w-11 h-11 rounded-2xl bg-maroon-500/20 border border-maroon-300/35 text-maroon-300 grid place-items-center">
                  <KeyRound size={22} />
                </div>
                <div>
                  <h2 className="font-head text-2xl font-extrabold text-white">
                    Wajib Ganti Password
                  </h2>
                  <p className="text-sm text-white/60 mt-1">
                    Akun <b>{pendingUser.nama}</b> masih memakai password awal
                    sistem. Buat password baru minimal 8 karakter.
                  </p>
                </div>

                {error && (
                  <div
                    role="alert"
                    className="rounded-xl bg-maroon-500/15 border border-maroon-300/40 px-3.5 py-2.5 text-maroon-300 font-medium text-sm"
                  >
                    {error}
                  </div>
                )}

                <div>
                  <label className="block text-sm font-semibold text-white/85">
                    Password baru
                    <div className="relative mt-1">
                      <input
                        type={showNewPassword ? 'text' : 'password'}
                        className="input pr-12"
                        {...passwordForm.register('password')}
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPassword((prev) => !prev)}
                        aria-label="Toggle password"
                        className="absolute right-1 top-1/2 -translate-y-1/2 min-w-[38px] min-h-[38px] grid place-items-center text-white/55"
                      >
                        {showNewPassword ? (
                          <EyeOff size={17} />
                        ) : (
                          <Eye size={17} />
                        )}
                      </button>
                    </div>
                  </label>
                  {passwordForm.formState.errors.password?.message && (
                    <p className="text-xs text-maroon-300 mt-1">
                      {passwordForm.formState.errors.password.message}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-semibold text-white/85">
                    Konfirmasi password baru
                    <input
                      type={showNewPassword ? 'text' : 'password'}
                      className="input mt-1"
                      {...passwordForm.register('confirm')}
                    />
                  </label>
                  {passwordForm.formState.errors.confirm?.message && (
                    <p className="text-xs text-maroon-300 mt-1">
                      {passwordForm.formState.errors.confirm.message}
                    </p>
                  )}
                </div>

                <button className="btn-crimson w-full min-h-[46px]">
                  Simpan &amp; Masuk Dashboard
                </button>
              </motion.form>
            )}
          </AnimatePresence>
        </motion.div>
      </div>
    </div>
  )
}
