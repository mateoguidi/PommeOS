import { create } from 'zustand'
import { launchApp } from '@/core/apps/launch'

export const useTextEdit = create<{ fileId: string | null }>()(() => ({ fileId: null }))

export function openTextFile(id: string) {
  useTextEdit.setState({ fileId: id })
  launchApp('textedit')
}
