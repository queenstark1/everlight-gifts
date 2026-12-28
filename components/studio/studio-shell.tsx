'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  BookOpen,
  ExternalLink,
  Film,
  Images,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Mail,
  Menu,
  MessageCircle,
  Music2,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react'

import { BrandMark } from '@/components/brand-mark'
import { signOutAction } from '@/lib/actions/auth'
import { cn } from '@/lib/utils'

const NAV_GROUPS = [
  {
    label: 'Celebration',
    items: [
      { href: '/studio', label: 'Overview', icon: LayoutDashboard },
      { href: '/studio/experience', label: 'Words & welcome', icon: BookOpen },
      { href: '/studio/quiz', label: 'Quiz', icon: ListChecks },
      { href: '/studio/film', label: 'Memory film', icon: Film },
      { href: '/studio/card', label: 'Greeting card', icon: Mail },
      { href: '/studio/music', label: 'Music & sound', icon: Music2 },
    ],
  },
  {
    label: 'Library',
    items: [
      { href: '/studio/media', label: 'Media', icon: Images },
      { href: '/studio/wishes', label: 'Family wishes', icon: MessageCircle },
      { href: '/studio/guests', label: 'Guests', icon: Users },
    ],
  },
]

function isActive(pathname: string, href: string) {
  return href === '/studio' ? pathname === '/studio' : pathname.startsWith(href)
}

function StudioNav({ pathname, onNavigate }: { pathname: string; onNavigate?: () => void }) {
  return (
    <nav aria-label="Studio sections" className="min-h-0 flex-1 space-y-6 overflow-y-auto py-6">
      {NAV_GROUPS.map((group) => (
        <div key={group.label}>
          <p className="px-3 text-[0.56rem] font-bold tracking-[0.22em] text-sidebar-foreground/32 uppercase">
            {group.label}
          </p>
          <ul className="mt-2 space-y-0.5">
            {group.items.map((item) => {
              const active = isActive(pathname, item.href)
              const Icon = item.icon
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'flex items-center gap-3 rounded-xl px-3 py-2.5 text-[0.83rem] font-medium transition-colors',
                      active
                        ? 'bg-sidebar-accent text-sidebar-accent-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]'
                        : 'text-sidebar-foreground/62 hover:bg-white/[0.05] hover:text-sidebar-foreground',
                    )}
                  >
                    <Icon className={cn('size-4 shrink-0', active ? 'text-gold' : 'text-sidebar-foreground/40')} strokeWidth={1.8} aria-hidden />
                    {item.label}
                    {active ? <span aria-hidden className="ml-auto size-1.5 rounded-full bg-gold" /> : null}
                  </Link>
                </li>
              )
            })}
          </ul>
        </div>
      ))}
    </nav>
  )
}

function StudioAccount({ email, onNavigate }: { email: string; onNavigate?: () => void }) {
  return (
    <div className="space-y-3 border-t border-sidebar-border pt-4">
      <a
        href="/"
        target="_blank"
        rel="noreferrer"
        className="flex items-center justify-between gap-2 rounded-xl border border-sidebar-border px-3 py-2.5 text-xs font-semibold text-sidebar-foreground/72 transition-colors hover:bg-white/[0.05] hover:text-sidebar-foreground"
      >
        <span className="flex items-center gap-2">
          <ExternalLink className="size-3.5" aria-hidden />
          View celebration
        </span>
        <span className="text-[0.55rem] tracking-[0.16em] text-sidebar-foreground/32 uppercase">New tab</span>
      </a>
      <div className="rounded-xl bg-white/[0.045] p-3">
        <p className="flex items-center gap-2 text-[0.58rem] font-bold tracking-[0.16em] text-sidebar-foreground/35 uppercase">
          <ShieldCheck className="size-3.5" aria-hidden />
          Host account
        </p>
        <p className="mt-1.5 truncate text-xs font-medium text-sidebar-foreground/72" title={email}>
          {email}
        </p>
        <form action={signOutAction} className="mt-2.5" onSubmit={onNavigate}>
          <button
            type="submit"
            className="flex w-full items-center gap-2 rounded-lg px-1 py-1 text-left text-xs font-semibold text-sidebar-foreground/68 transition-colors hover:text-sidebar-foreground"
          >
            <LogOut className="size-3.5" aria-hidden />
            Sign out
          </button>
        </form>
      </div>
    </div>
  )
}

export function StudioShell({
  email,
  brandName,
  children,
}: {
  email: string
  brandName: string
  children: React.ReactNode
}) {
  const pathname = usePathname()
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    setMenuOpen(false)
  }, [pathname])

  useEffect(() => {
    if (!menuOpen) return
    const closeOnResize = () => {
      if (window.innerWidth >= 768) setMenuOpen(false)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false)
    }
    window.addEventListener('resize', closeOnResize)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('resize', closeOnResize)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [menuOpen])

  return (
    <div className="theme-studio min-h-screen bg-background text-foreground">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col overflow-clip border-r border-sidebar-border bg-sidebar px-4 py-6 text-sidebar-foreground md:flex">
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-[radial-gradient(ellipse_at_30%_0%,rgba(215,179,108,0.16),transparent_65%)]" />
        <div className="relative px-2">
          <BrandMark name={brandName} variant="light" href="/studio" />
          <p className="mt-2 pl-[2.4rem] text-[0.58rem] font-semibold tracking-[0.22em] text-sidebar-foreground/35 uppercase">
            Host studio
          </p>
        </div>
        <div className="relative flex min-h-0 flex-1 flex-col">
          <StudioNav pathname={pathname} />
          <StudioAccount email={email} />
        </div>
      </aside>

      <header className="sticky top-0 z-40 flex h-16 items-center justify-between gap-3 border-b border-border bg-card/92 px-4 backdrop-blur-md md:hidden">
        <BrandMark name={brandName} variant="ink" href="/studio" />
        <button
          type="button"
          onClick={() => setMenuOpen(true)}
          className="icon-btn"
          aria-label="Open studio menu"
          aria-expanded={menuOpen}
        >
          <Menu className="size-4.5" aria-hidden />
        </button>
      </header>

      {menuOpen ? (
        <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="Studio menu">
          <button
            type="button"
            aria-label="Close studio menu"
            onClick={() => setMenuOpen(false)}
            className="absolute inset-0 bg-forest-950/55 backdrop-blur-sm"
          />
          <div className="scale-in absolute inset-y-0 right-0 flex w-[min(88vw,340px)] flex-col bg-sidebar px-4 py-5 text-sidebar-foreground shadow-2xl">
            <div className="flex items-center justify-between gap-3 px-1">
              <BrandMark name={brandName} variant="light" href="/studio" />
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label="Close studio menu"
                className="grid size-9 place-items-center rounded-lg border border-white/10 text-sidebar-foreground/70 hover:bg-white/5 hover:text-sidebar-foreground"
              >
                <X className="size-4" aria-hidden />
              </button>
            </div>
            <StudioNav pathname={pathname} onNavigate={() => setMenuOpen(false)} />
            <StudioAccount email={email} onNavigate={() => setMenuOpen(false)} />
          </div>
        </div>
      ) : null}

      <div className="md:pl-64">
        <main className="mx-auto w-full max-w-6xl px-4 pt-6 pb-16 sm:px-6 md:px-7 lg:px-10 lg:pt-10">
          {children}
        </main>
      </div>
    </div>
  )
}
