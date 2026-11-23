import Files from '@/apps/files/Files'
import { TRASH_ID } from '@/apps/files/store'

export default function Trash() {
  return <Files start={TRASH_ID} />
}
