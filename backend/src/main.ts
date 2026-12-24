import { ValidationPipe } from '@nestjs/common'
import { NestFactory } from '@nestjs/core'
import {
  FastifyAdapter,
  NestFastifyApplication,
} from '@nestjs/platform-fastify'
import cors from '@fastify/cors'
import multipart from '@fastify/multipart'
import { AppModule } from './app.module'
import { getRequiredJwtSecret } from './config/env.validation'

async function bootstrap() {
  // Fail-fast: aplikasi wajib gagal start jika JWT_SECRET kosong / lemah
  getRequiredJwtSecret()

  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    new FastifyAdapter({ logger: true }),
  )

  const allowedOrigins =
    process.env.CORS_ORIGIN?.split(',').map((o) => o.trim()) || [
      'http://localhost:5173',
    ]

  await app.register(cors, {
    origin: (origin, cb) => {
      if (!origin) return cb(null, true)
      if (allowedOrigins.includes(origin)) return cb(null, true)
      if (
        process.env.NODE_ENV !== 'production' &&
        /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin)
      ) {
        return cb(null, true)
      }
      return cb(new Error('Origin tidak diizinkan oleh CORS'), false)
    },
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
  })

  await app.register(multipart, {
    limits: { fileSize: 25 * 1024 * 1024 }, // maks 25 MB (10 MB dokumen/foto, 25 MB video)
  })

  app.setGlobalPrefix('api')
  app.enableShutdownHooks()
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  )

  const port = Number(process.env.PORT || 3000)
  await app.listen(port, '0.0.0.0')
  console.log(`IMMAPA Backend (Fastify) aktif di http://localhost:${port}/api`)
}

bootstrap()
