"use client"

import { useSync } from "@/contexts/sync-context"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { WifiOff, Wifi, RefreshCw, Clock } from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

export function OfflineIndicator() {
  const { isOnline, pendingSales, syncData, isSyncing, lastSyncTime } = useSync()

  const formatLastSync = () => {
    if (!lastSyncTime) return "Never"
    const now = Date.now()
    const diff = now - lastSyncTime
    const minutes = Math.floor(diff / 60000)
    if (minutes < 1) return "Just now"
    if (minutes < 60) return `${minutes}m ago`
    const hours = Math.floor(minutes / 60)
    if (hours < 24) return `${hours}h ago`
    return `${Math.floor(hours / 24)}d ago`
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm" className="gap-2 text-foreground">
          {isOnline ? <Wifi className="h-4 w-4 text-green-500" /> : <WifiOff className="h-4 w-4 text-orange-500" />}
          {pendingSales.length > 0 && (
            <Badge variant="secondary" className="ml-1">
              {pendingSales.length}
            </Badge>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="bg-card border-border w-64">
        <DropdownMenuLabel className="text-foreground">
          <div className="flex items-center gap-2">
            {isOnline ? (
              <>
                <Wifi className="h-4 w-4 text-green-500" />
                <span>Online</span>
              </>
            ) : (
              <>
                <WifiOff className="h-4 w-4 text-orange-500" />
                <span>Offline Mode</span>
              </>
            )}
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator className="bg-border" />

        <div className="px-2 py-2 text-sm text-muted-foreground">
          <div className="flex items-center gap-2 mb-2">
            <Clock className="h-3 w-3" />
            <span>Last sync: {formatLastSync()}</span>
          </div>
          {pendingSales.length > 0 ? (
            <p className="text-orange-500">
              {pendingSales.length} sale{pendingSales.length > 1 ? "s" : ""} pending sync
            </p>
          ) : (
            <p className="text-green-500">All sales synced</p>
          )}
        </div>

        {pendingSales.length > 0 && (
          <>
            <DropdownMenuSeparator className="bg-border" />
            <DropdownMenuItem
              onClick={syncData}
              disabled={!isOnline || isSyncing}
              className="text-foreground cursor-pointer"
            >
              <RefreshCw className={`mr-2 h-4 w-4 ${isSyncing ? "animate-spin" : ""}`} />
              {isSyncing ? "Syncing..." : "Sync Now"}
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
