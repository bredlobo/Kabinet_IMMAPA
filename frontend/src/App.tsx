import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AppShell } from './components/layout/AppShell'
import { AuthProvider } from './context/AuthContext'
import { StoreProvider } from './context/StoreContext'
import { ToastProvider } from './context/ToastContext'
import { ArsipSuratMomPage } from './pages/ArsipSuratMomPage'
import { BerandaPage } from './pages/BerandaPage'
import { KalenderPage } from './pages/KalenderPage'
import { LoginPage } from './pages/LoginPage'
import { MomDetailPage } from './pages/MomDetailPage'
import { PengaturanPage } from './pages/PengaturanPage'
import { ProkerDetailPage } from './pages/ProkerDetailPage'
import { PublicPage } from './pages/PublicPage'
import { UnitPage } from './pages/UnitPage'

const queryClient = new QueryClient()

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <AuthProvider>
          <StoreProvider>
            <BrowserRouter>
              <Routes>
                <Route path="/" element={<PublicPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/app" element={<AppShell />}>
                  <Route index element={<BerandaPage />} />
                  <Route path="kalender" element={<KalenderPage />} />
                  <Route path="arsip" element={<ArsipSuratMomPage />} />
                  <Route path="unit/:unitId" element={<UnitPage />} />
                  <Route path="proker/:prokerId" element={<ProkerDetailPage />} />
                  <Route path="mom/:momId" element={<MomDetailPage />} />
                  <Route path="pengaturan" element={<PengaturanPage />} />
                </Route>
              </Routes>
            </BrowserRouter>
          </StoreProvider>
        </AuthProvider>
      </ToastProvider>
    </QueryClientProvider>
  )
}
