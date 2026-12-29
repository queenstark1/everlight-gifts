import type { Metadata, Viewport } from 'next'
import { Cormorant_Garamond, Manrope } from 'next/font/google'
import { Toaster } from 'sonner'

import { DEFAULT_SETTINGS } from '@/lib/content'
import { getSettings } from '@/lib/supabase/site-store'

import './globals.css'

const displaySerif = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  style: ['normal', 'italic'],
  variable: '--font-cormorant',
  display: 'swap',
})

const bodySans = Manrope({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-manrope',
  display: 'swap',
})

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  let settings = DEFAULT_SETTINGS
  try {
    settings = await getSettings()
  } catch {
    settings = DEFAULT_SETTINGS
  }

  return {
    title: settings.seo.title,
    description: settings.seo.description,
    applicationName: settings.brand.name,
    openGraph: {
      title: settings.seo.title,
      description: settings.seo.description,
      type: 'website',
      siteName: settings.brand.name,
    },
    twitter: {
      card: 'summary_large_image',
      title: settings.seo.title,
      description: settings.seo.description,
    },
  }
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#061512',
  colorScheme: 'dark light',
}

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${displaySerif.variable} ${bodySans.variable} bg-background`}>
      <body className="min-h-screen bg-background font-sans text-foreground antialiased">
        {children}
        <Toaster position="bottom-right" closeButton offset={20} />
      </body>
    </html>
  )
}
