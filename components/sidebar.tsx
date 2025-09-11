"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import {
  NavigationMenu,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
} from "@/components/ui/navigation-menu"
import { LayoutDashboard, Upload, Settings } from "lucide-react"

const navigationItems = [
  {
    title: "Dashboard",
    href: "/dashboard",
    icon: LayoutDashboard,
  },
  {
    title: "Upload",
    href: "/upload",
    icon: Upload,
  },
  {
    title: "Settings",
    href: "/settings",
    icon: Settings,
  },
]

export function Sidebar() {
  const pathname = usePathname()

  return (
    <div className="w-64 shrink-0 h-screen bg-white border-r border-gray-200 flex flex-col">
      <div className="h-14 px-4 flex items-center border-b border-gray-200">
        <div className="flex items-center gap-3">
          <div className="h-8 w-8 rounded-md bg-indigo-600 text-white text-sm font-semibold grid place-items-center">ET</div>
          <div>
            <div className="text-sm font-semibold text-gray-900 leading-none">Email Tracker</div>
            <div className="text-[11px] text-gray-500 leading-none">Job outreach automation</div>
          </div>
        </div>
      </div>

      <NavigationMenu className="flex-1 px-3 py-3 overflow-y-auto">
        <NavigationMenuList className="flex flex-col space-y-1 w-full">
          {navigationItems.map((item) => {
            const Icon = item.icon
            const isActive = pathname === item.href
            
            return (
              <NavigationMenuItem key={item.title} className="w-full">
                <NavigationMenuLink asChild>
                  <Link
                    href={item.href}
                    className={cn(
                      "group flex items-center gap-3 px-3.5 py-2.5 rounded-md text-sm font-medium transition-colors w-full border",
                      isActive
                        ? "bg-indigo-600/10 text-indigo-700 border-indigo-200"
                        : "text-gray-700 hover:bg-gray-50 hover:text-gray-900 border-transparent"
                    )}
                  >
                    <div className={cn("h-8 w-8 grid place-items-center rounded-md border", isActive ? "bg-white text-indigo-700 border-indigo-200" : "bg-gray-50 text-gray-500 border-gray-200/60 group-hover:text-gray-700")}> 
                      <Icon className="h-4 w-4" />
                    </div>
                    <span className="truncate leading-none">{item.title}</span>
                  </Link>
                </NavigationMenuLink>
              </NavigationMenuItem>
            )
          })}
        </NavigationMenuList>
      </NavigationMenu>

      <div className="px-4 py-3 border-t border-gray-200">
        <div className="text-[11px] text-gray-500">v1.0 • © {new Date().getFullYear()}</div>
      </div>
    </div>
  )
}
