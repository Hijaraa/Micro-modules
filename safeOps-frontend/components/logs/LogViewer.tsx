"use client"

import { useMemo } from "react"
import { Copy, Download, Maximize2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import Convert from "ansi-to-html"
import type { Platform } from "@/types/logs.types"

interface LogViewerProps {
  rawLog: string
  platform: Platform
  className?: string
  onCopy?: () => void
  onDownload?: () => void
  onFullScreen?: () => void
  fullScreen?: boolean
}

const platformThemes = {
  GITLAB_CI: {
    bg: "#1f1f1f",
    success: "#52c41a",
    error: "#f5222d",
    warning: "#faad14",
    info: "#1890ff",
  },
  GITHUB_ACTIONS: {
    bg: "#0d1117",
    success: "#3fb950",
    error: "#f85149",
    warning: "#d29922",
    info: "#58a6ff",
  },
  JENKINS: {
    bg: "#1e1e1e",
    success: "#4caf50",
    error: "#f44336",
    warning: "#ff9800",
    info: "#2196f3",
  },
}

export function LogViewer({
  rawLog,
  platform,
  className,
  onCopy,
  onDownload,
  onFullScreen,
  fullScreen = false,
}: LogViewerProps) {
  const converter = useMemo(
    () =>
      new Convert({
        fg: "#FFF",
        bg: platformThemes[platform]?.bg || "#000",
        newline: true,
        escapeXML: true,
        colors: {
          0: "#000",
          1: "#cd3131",
          2: "#0dbc79",
          3: "#e5e510",
          4: "#2472c8",
          5: "#bc3fbc",
          6: "#11a8cd",
          7: "#e5e5e5",
          8: "#666666",
          9: "#f14c4c",
          10: "#23d18b",
          11: "#f5f543",
          12: "#3b8eea",
          13: "#d670d6",
          14: "#29b8db",
          15: "#e5e5e5",
        },
      }),
    [platform]
  )

  const htmlLog = useMemo(() => {
    if (!rawLog) return ""
    return converter.toHtml(rawLog)
  }, [rawLog, converter])

  const lines = rawLog.split("\n")
  const theme = platformThemes[platform] || platformThemes.GITHUB_ACTIONS

  return (
    <div className={cn("relative", className)}>
      <div
        className={cn(
          "font-mono text-sm rounded-lg overflow-auto border border-border",
          fullScreen ? "fixed inset-4 z-50 shadow-2xl" : "max-h-[600px]",
          "bg-[var(--log-bg)]"
        )}
        style={
          {
            "--log-bg": theme.bg,
          } as React.CSSProperties
        }
      >
        <div className="flex">
          {/* Line numbers */}
          <div className="select-none text-muted-foreground/60 pr-4 border-r border-border/50 py-4 text-right min-w-[60px]">
            {lines.map((_, i) => (
              <div key={i} className="leading-5">
                {i + 1}
              </div>
            ))}
          </div>

          {/* Log content with ANSI colors */}
          <div
            className="flex-1 pl-4 py-4 leading-5"
            dangerouslySetInnerHTML={{ __html: htmlLog }}
          />
        </div>
      </div>

      {/* Actions toolbar */}
      {!fullScreen && (
        <div className="absolute top-2 right-2 flex gap-2 z-10">
          {onCopy && (
            <Button
              size="sm"
              variant="ghost"
              onClick={onCopy}
              className="h-8 w-8 p-0 bg-background/80 backdrop-blur-sm hover:bg-background/90"
            >
              <Copy className="h-4 w-4" />
            </Button>
          )}
          {onDownload && (
            <Button
              size="sm"
              variant="ghost"
              onClick={onDownload}
              className="h-8 w-8 p-0 bg-background/80 backdrop-blur-sm hover:bg-background/90"
            >
              <Download className="h-4 w-4" />
            </Button>
          )}
          {onFullScreen && (
            <Button
              size="sm"
              variant="ghost"
              onClick={onFullScreen}
              className="h-8 w-8 p-0 bg-background/80 backdrop-blur-sm hover:bg-background/90"
            >
              <Maximize2 className="h-4 w-4" />
            </Button>
          )}
        </div>
      )}
    </div>
  )
}

