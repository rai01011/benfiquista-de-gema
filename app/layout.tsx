import type { Metadata, Viewport } from 'next'
import localFont from 'next/font/local'
import Consentimento from '@/components/Consentimento'
import './globals.css'

const titulo = localFont({
  src: [
    { path: '../assets/fontes/merriweather-700.woff2', weight: '700' },
    { path: '../assets/fontes/merriweather-900.woff2', weight: '900' },
  ],
  variable: '--fonte-titulo',
})
const texto = localFont({
  src: [
    { path: '../assets/fontes/montserrat-500.woff2', weight: '500' },
    { path: '../assets/fontes/montserrat-700.woff2', weight: '700' },
    { path: '../assets/fontes/montserrat-800.woff2', weight: '800' },
    { path: '../assets/fontes/montserrat-900.woff2', weight: '900' },
  ],
  variable: '--fonte-texto',
})

export const metadata: Metadata = {
  title: 'ADN Encarnado | Certificado de Benfiquista de Gema',
  description: 'Descobre o teu perfil de adepto e conhece o teu certificado personalizado de Benfiquista de Gema.',
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#6e0b14',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-PT" className={`${titulo.variable} ${texto.variable}`}>
      <body>
        {children}
        {/* Meta Pixel e UTMify só depois de aceitar os cookies (RGPD). IDs em lib/config.ts */}
        <Consentimento />
      </body>
    </html>
  )
}