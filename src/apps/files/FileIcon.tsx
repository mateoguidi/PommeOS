import { getApp } from '@/core/apps/registry'
import { AppIcon } from '@/ui/AppIcon'
import type { Entry } from './tree'

function FolderArt({ size }: { size: number }) {
  return (
    <svg viewBox="0 0 64 52" width={size} height={(size * 52) / 64} aria-hidden>
      <path d="M4 9a4 4 0 0 1 4-4h14.5l5 5H56a4 4 0 0 1 4 4v4H4z" fill="#4f9ff0" />
      <rect x="4" y="14" width="56" height="34" rx="4" fill="#7dbdfa" />
      <rect x="4" y="14" width="56" height="3" rx="1.5" fill="#a6d3ff" />
    </svg>
  )
}

function DocumentArt({ size, label }: { size: number; label?: string }) {
  return (
    <svg viewBox="0 0 48 60" width={size * 0.8} height={size} aria-hidden>
      <path
        d="M6 2h26l12 12v42a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z"
        fill="#fff"
        stroke="#c3c6cc"
        strokeWidth="1.5"
      />
      <path d="M32 2v10a2 2 0 0 0 2 2h10" fill="#eceef2" stroke="#c3c6cc" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M11 24h22M11 30h26M11 36h18" stroke="#d6d9df" strokeWidth="2.5" strokeLinecap="round" />
      {label && (
        <text x="24" y="51" textAnchor="middle" fontSize="9" fontWeight="700" fill="#e5483c" fontFamily="sans-serif">
          {label}
        </text>
      )}
    </svg>
  )
}

export function FileIcon({ entry, size }: { entry: Entry; size: number }) {
  const app = entry.kind === 'app' ? getApp(entry.appId) : undefined
  return (
    <span className="grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      {entry.kind === 'folder' && <FolderArt size={size} />}
      {app && <AppIcon app={app} size={size} />}
      {entry.kind === 'document' && <DocumentArt size={size} label={entry.extension.toUpperCase()} />}
      {entry.kind === 'project' && <DocumentArt size={size} />}
      {entry.kind === 'text' && <DocumentArt size={size} label="TXT" />}
    </span>
  )
}
