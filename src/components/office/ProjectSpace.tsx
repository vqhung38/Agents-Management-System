import { lazy, Suspense, useMemo, useState } from 'react'
import { Box, Loader2 } from 'lucide-react'
import type { SeatRole } from '@/types'
import { Card } from '@/components/ui'
import { useLookups, useStore } from '@/store/AppStore'
import { OfficePanel } from './OfficePanel'
import type { SeatView } from './OfficeScene'

// three.js khá nặng nên tách chunk riêng, chỉ tải khi mở trang
const OfficeScene = lazy(() => import('./OfficeScene'))

export function ProjectSpace() {
  const { state } = useStore()
  const { agentById } = useLookups()
  const [selected, setSelected] = useState<SeatRole | null>(null)

  const seats = useMemo<SeatView[]>(
    () =>
      (Object.keys(state.office.seats) as SeatRole[]).map((role) => {
        const id = state.office.seats[role]
        const agent = id ? agentById.get(id) ?? null : null
        const openTasks = agent ? state.tasks.filter((t) => t.assigneeId === agent.id && t.status !== 'done').length : 0
        return { role, agent, openTasks }
      }),
    [state.office.seats, state.tasks, agentById],
  )

  return (
    <Card className="overflow-hidden">
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_300px]">
        <div className="relative h-[460px] lg:h-[560px]">
          <Suspense
            fallback={
              <div className="flex h-full items-center justify-center gap-2 bg-indigo-50 text-sm text-indigo-500">
                <Loader2 className="animate-spin" size={18} /> Đang dựng không gian 3D...
              </div>
            }
          >
            <OfficeScene projectName={state.office.projectName} seats={seats} selected={selected} onSelect={setSelected} />
          </Suspense>
          <div className="pointer-events-none absolute left-4 top-4 flex items-center gap-2 rounded-lg bg-white/85 px-3 py-1.5 text-xs font-medium text-slate-600 shadow-sm backdrop-blur">
            <Box size={14} className="text-indigo-500" /> Không gian dự án
          </div>
        </div>
        <div className="h-[460px] border-t border-slate-100 lg:h-[560px] lg:border-l lg:border-t-0">
          <OfficePanel seats={seats} selected={selected} onSelect={setSelected} />
        </div>
      </div>
    </Card>
  )
}
