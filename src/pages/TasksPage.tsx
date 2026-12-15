import { useState } from 'react'
import { Plus } from 'lucide-react'
import type { Task, TaskStatus } from '@/types'
import { Button, PageHeader, Select } from '@/components/ui'
import { TaskCard } from '@/components/shared'
import { TaskFormModal } from '@/components/forms/TaskFormModal'
import { TASK_STATUS, TASK_STATUS_ORDER } from '@/lib/constants'
import { cn } from '@/lib/utils'
import { useStore } from '@/store/AppStore'

export function TasksPage() {
  const { state, dispatch } = useStore()
  const [team, setTeam] = useState('')
  const [modal, setModal] = useState<{ task?: Task; status?: TaskStatus } | null>(null)
  const [dragId, setDragId] = useState<string | null>(null)
  const [overCol, setOverCol] = useState<TaskStatus | null>(null)

  const tasks = state.tasks.filter((t) => (team === '__none' ? !t.teamId : !team || t.teamId === team))

  const drop = (status: TaskStatus) => {
    const t = state.tasks.find((x) => x.id === dragId)
    if (t && t.status !== status) dispatch({ type: 'task/upsert', task: { ...t, status } })
    setDragId(null)
    setOverCol(null)
  }

  return (
    <>
      <PageHeader
        title="Công việc"
        description="Bảng Kanban — kéo thả thẻ để đổi trạng thái."
        actions={
          <>
            <Select className="!w-48" value={team} onChange={(e) => setTeam(e.target.value)}>
              <option value="">Mọi team</option>
              <option value="__none">Không thuộc team</option>
              {state.teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </Select>
            <Button onClick={() => setModal({})}><Plus size={16} /> Tạo task</Button>
          </>
        }
      />

      <div className="flex gap-4 overflow-x-auto pb-4">
        {TASK_STATUS_ORDER.map((s) => {
          const col = tasks.filter((t) => t.status === s)
          return (
            <div
              key={s}
              onDragOver={(e) => { e.preventDefault(); setOverCol(s) }}
              onDragLeave={() => setOverCol((c) => (c === s ? null : c))}
              onDrop={() => drop(s)}
              className={cn('flex min-w-52 flex-1 flex-col rounded-xl bg-slate-100/70 p-3 transition', overCol === s && 'bg-indigo-50 ring-2 ring-indigo-300')}
            >
              <div className="mb-3 flex items-center justify-between px-1">
                <div className="flex items-center gap-2 text-sm font-medium">
                  <span className={cn('h-2 w-2 rounded-full', TASK_STATUS[s].color)} />
                  {TASK_STATUS[s].label}
                  <span className="text-xs text-slate-400">{col.length}</span>
                </div>
                <button className="rounded p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-600 cursor-pointer" onClick={() => setModal({ status: s })} aria-label="Thêm task">
                  <Plus size={14} />
                </button>
              </div>
              <div className="min-h-24 space-y-2">
                {col.map((t) => (
                  <div key={t.id} draggable onDragStart={() => setDragId(t.id)} onDragEnd={() => setDragId(null)} className={cn(dragId === t.id && 'opacity-40')}>
                    <TaskCard task={t} onClick={() => setModal({ task: t })} />
                  </div>
                ))}
              </div>
            </div>
          )
        })}
      </div>

      {modal && (
        <TaskFormModal
          open
          task={modal.task}
          defaults={{ status: modal.status, teamId: team && team !== '__none' ? team : null }}
          onClose={() => setModal(null)}
        />
      )}
    </>
  )
}
