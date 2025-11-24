"use client"

export type LogSection = {
  id: string
  title: string
  metadata: { key: string; value: string }[]
  body: string
}

const ANSI_REGEX = /\u001b\[[0-9;]*m/g

const stripAnsi = (value: string) => value.replace(ANSI_REGEX, "")

const createSection = (title: string): LogSection => ({
  id: `${title.toLowerCase().replace(/\s+/g, "-")}-${Math.random().toString(36).slice(2, 8)}`,
  title,
  metadata: [],
  body: "",
})

export function parseLogSections(raw: string | null | undefined): LogSection[] {
  if (!raw) {
    return []
  }

  const cleaned = raw.replace(/\r/g, "")
  const lines = cleaned.split("\n")
  const sections: LogSection[] = []
  let current: LogSection | null = null
  let collectingMetadata = true
  let bodyBuffer: string[] = []

  const finalizeSection = () => {
    if (!current) return
    current.body = bodyBuffer.join("\n").trimEnd()
    sections.push(current)
    bodyBuffer = []
  }

  for (const line of lines) {
    const normalized = stripAnsi(line)
    const headerMatch = normalized.match(/^=+\s*(.+?)\s*=+\s*$/)

    if (headerMatch) {
      finalizeSection()
      current = createSection(headerMatch[1].trim())
      collectingMetadata = true
      continue
    }

    if (!current) {
      current = createSection("Log")
    }

    if (!normalized.trim()) {
      bodyBuffer.push("")
      collectingMetadata = false
      continue
    }

    if (collectingMetadata && normalized.includes(":")) {
      const [rawKey, ...rest] = normalized.split(":")
      const key = rawKey.trim()
      const value = rest.join(":").trim()
      current.metadata.push({ key, value })
    } else {
      collectingMetadata = false
      bodyBuffer.push(normalized)
    }
  }

  finalizeSection()

  return sections.filter(section => section.metadata.length > 0 || section.body.length > 0)
}

