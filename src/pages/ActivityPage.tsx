import { useState } from 'react'
import { Activity as ActivityIcon, Bot, ClipboardList, Settings, Users, Workflow } from 'lucide-react'
import type { ActivityKind } from '@/types'
import { Card, EmptyState, PageHeader, Select } from '@/components/ui'
import { cn, timeAgo } from '@/lib/utils'
import { useStore } from '@/store/AppStore'

const KIND: Record<ActivityKind, { label: string; icon: React.ElementType; tone: string }> = {
  team: { label: 'Team', icon: Users, tone: 'bg-indigo-50 text-indigo-600' },
  agent: { label: 'Agent', icon: Bot, tone: 'bg-emerald-50 text-emerald-600' },
  task: { label: 'Công việc', icon: ClipboardList, tone: 'bg-amber-50 text-amber-600' },
  workflow: { label: 'Workflow', icon: Workflow, tone: 'bg-violet-50 text-violet-600' },
  system: { label: 'Hệ thống', icon: Settings, tone: 'bg-slate-100 text-slate-600' },
}

export function ActivityPage() {
  const { state } = useStore()
  const [kind, setKind] = useState<ActivityKind | ''>('')
  const list = state.activities.filter((a) => !kind || a.kind === kind)

  return (
    <>
      <PageHeader
        title="Nhật ký hoạt động"
        description="Lịch sử thay đổi trong hệ thống."
        actions={
          <Select className="!w-44" value={kind} onChange={(e) => setKind(e.target.value as ActivityKind | '')}>
            <option value="">Tất cả</option>
            {(Object.keys(KIND) as ActivityKind[]).map((k) => <option key={k} value={k}>{KIND[k].label}</option>)}
          </Select>
        }
      />
      <Card>
        {list.length === 0 ? (
          <EmptyState icon={<ActivityIcon />} title="Chưa có hoạt động" />
        ) : (
          <ul className="divide-y divide-slate-100">
            {list.map((a) => {
              const k = KIND[a.kind]
              return (
                <li key={a.id} className="flex items-center gap-4 px-5 py-3">
                  <div className={cn('rounded-lg p-2', k.tone)}><k.icon size={16} /></div>
                  <p className="flex-1 text-sm text-slate-700">{a.message}</p>
                  <span className="text-xs text-slate-400" title={new Date(a.timestamp).toLocaleString('vi-VN')}>{timeAgo(a.timestamp)}</span>
                </li>
              )
            })}
          </ul>
        )}
      </Card>
    </>
  )
}
