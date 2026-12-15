import { useState } from 'react'
import { Check, Octagon, RotateCcw, Undo2 } from 'lucide-react'
import type { Task } from '@/types'
import { Button, Input } from '@/components/ui'
import { useStore } from '@/store/AppStore'

/** Hành động của PM tại cổng phê duyệt (hoặc khi bị escalate) */
export function ApprovalActions({ task, compact }: { task: Task; compact?: boolean }) {
  const { dispatch } = useStore()
  const [note, setNote] = useState('')
  const status = task.run?.status
  const send = (type: 'run/approve' | 'run/reject' | 'run/extend' | 'run/cancel') => {
    dispatch({ type, taskId: task.id, note: note.trim() || undefined })
    setNote('')
  }
  if (status !== 'awaiting_approval' && status !== 'escalated') return null
  return (
    <div className={compact ? 'flex flex-wrap items-center gap-2' : 'space-y-2'}>
      <Input
        className={compact ? '!w-56 !py-1.5 text-xs' : ''}
        placeholder={status === 'escalated' ? 'Ghi chú quyết định...' : 'Góp ý cho đội...'}
        value={note}
        onChange={(e) => setNote(e.target.value)}
      />
      <div className="flex flex-wrap gap-2">
        {status === 'awaiting_approval' ? (
          <>
            <Button size="sm" onClick={() => send('run/approve')}><Check size={14} /> Phê duyệt</Button>
            <Button size="sm" variant="secondary" className="text-rose-600" onClick={() => send('run/reject')}><Undo2 size={14} /> Yêu cầu làm lại</Button>
          </>
        ) : (
          <>
            <Button size="sm" onClick={() => send('run/extend')}><RotateCcw size={14} /> Cho làm lại thêm</Button>
            <Button size="sm" variant="secondary" className="text-rose-600" onClick={() => send('run/cancel')}><Octagon size={14} /> Dừng quy trình</Button>
          </>
        )}
      </div>
    </div>
  )
}
