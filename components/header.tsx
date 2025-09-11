"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Bell, UserCircle2, LayoutDashboard, Upload, Settings } from "lucide-react"
import { useEffect, useState } from "react"
import { signOut } from "next-auth/react"

export function Header() {
  const pathname = usePathname()
  const [displayName, setDisplayName] = useState<string>("You")
  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch('/api/settings')
        if (res.ok) {
          const s = await res.json()
          if (s?.profileName) setDisplayName(s.profileName)
        }
      } catch {}
    }
    load()
  }, [])
  const nav = [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/upload", label: "Upload", icon: Upload },
    { href: "/settings", label: "Settings", icon: Settings },
  ]

  return (
    <div className="sticky top-0 z-30 bg-white/90 backdrop-blur supports-[backdrop-filter]:bg-white/70 border-b border-gray-200">
      <div className="h-14 px-6 flex items-center justify-between">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white text-sm font-semibold">
              ET
            </div>
            <div>
              <div className="text-sm font-semibold text-gray-900 leading-none">Email Tracker</div>
              <div className="text-xs text-gray-500 leading-none">Job outreach automation</div>
            </div>
          </div>

          <div className="hidden md:flex items-center gap-2">
            {nav.map((item) => {
              const Icon = item.icon
              const active = pathname === item.href
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={
                    `inline-flex items-center gap-2 h-9 px-3 rounded-md border text-sm ${active ? 'bg-indigo-600/10 text-indigo-700 border-indigo-200' : 'text-gray-700 hover:bg-gray-50 border-transparent'}`
                  }
                >
                  <Icon className="h-4 w-4" />
                  <span className="hidden sm:inline">{item.label}</span>
                </Link>
              )
            })}
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 hover:bg-gray-50">
            <Bell className="h-4 w-4 text-gray-600" />
            <span className="absolute -top-1 -right-1 h-4 min-w-4 px-1 rounded-full bg-orange-500 text-white text-[10px] leading-4 text-center">3</span>
          </button>
          <button className="inline-flex h-9 items-center gap-2 rounded-lg border border-gray-200 px-2.5 hover:bg-gray-50">
            <UserCircle2 className="h-4 w-4 text-gray-600" />
            <span className="text-xs text-gray-700">{displayName || 'You'}</span>
          </button>
          <button
            onClick={() => signOut({ callbackUrl: "/api/auth/signin" })}
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-gray-200 px-2.5 hover:bg-gray-50 text-xs text-gray-700"
            title="Log out"
          >
            Logout
          </button>
        </div>
      </div>
    </div>
  )
}


