import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Crown, Wrench } from 'lucide-react'
import type { SeatRole } from '@/types'
import { Avatar, Badge, Select } from '@/components/ui'
import { StatusBadge } from '@/components/shared'
import { AGENT_STATUS, SEAT_ROLES, TASK_STATUS, TEAM_SEAT_ORDER } from '@/lib/constants'
import { cn } from '@/lib/utils'
import { useLookups, useStore } from '@/store/AppStore'
import type { SeatView } from './OfficeScene'

/** Panel cạnh không gian 3D: sơ đồ tổ chức (khi chưa chọn) hoặc chi tiết vị trí (khi đã chọn) */
export function OfficePanel({ seats, selected, onSelect }: {
  seats: SeatView[]
  selected: SeatRole | null
  onSelect: (r: SeatRole | null) => void
}) {
  const seat = selected ? seats.find((s) => s.role === selected) : null
  return seat ? <SeatDetail seat={seat} onBack={() => onSelect(null)} /> : <OrgChart seats={seats} onSelect={onSelect} />
}

function SeatRow({ seat, onClick, lead }: { seat: SeatView; onClick: () => void; lead?: boolean }) {
  const role = SEAT_ROLES[seat.role]
  return (
    <button onClick={onClick} className="flex w-full cursor-pointer items-center gap-3 rounded-lg px-2.5 py-2 text-left hover:bg-slate-50">
      <span className="h-8 w-1 shrink-0 rounded-full" style={{ background: role.hex }} />
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide" style={{ color: role.hex }}>
          {lead && <Crown size={11} />} {role.label}
        </p>
        <p className="truncate text-sm font-medium text-slate-800">{seat.agent?.name ?? <span className="text-slate-400">Vị trí trống</span>}</p>
      </div>
      {seat.agent && <span className={cn('h-2 w-2 rounded-full', AGENT_STATUS[seat.agent.status].dot)} title={AGENT_STATUS[seat.agent.status].label} />}
      {seat.openTasks > 0 && <span className="text-xs text-slate-400">{seat.openTasks}</span>}
    </button>
  )
}

function OrgChart({ seats, onSelect }: { seats: SeatView[]; onSelect: (r: SeatRole) => void }) {
  const pm = seats.find((s) => s.role === 'pm')!
  const filled = seats.filter((s) => s.agent).length
  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-slate-100 px-4 py-3">
        <h3 className="text-sm font-semibold">Sơ đồ đội dự án</h3>
        <p className="text-xs text-slate-500">{filled}/{seats.length} vị trí đã có agent · bấm để xem chi tiết</p>
      </div>
      <div className="flex-1 overflow-y-auto p-2">
        <SeatRow seat={pm} lead onClick={() => onSelect('pm')} />
        <div className="ml-3.5 border-l-2 border-dashed border-slate-200 pl-2">
          {TEAM_SEAT_ORDER.map((r) => {
            const s = seats.find((x) => x.role === r)!
            return <SeatRow key={r} seat={s} onClick={() => onSelect(r)} />
          })}
        </div>
      </div>
      <div className="border-t border-slate-100 px-4 py-2.5 text-[11px] text-slate-400">
        Kéo để xoay · cuộn để phóng to/thu nhỏ
      </div>
    </div>
  )
}

function SeatDetail({ seat, onBack }: { seat: SeatView; onBack: () => void }) {
  const { state, dispatch } = useStore()
  const { teamById } = useLookups()
  const role = SEAT_ROLES[seat.role]
  const agent = seat.agent
  const tasks = agent ? state.tasks.filter((t) => t.assigneeId === agent.id && t.status !== 'done') : []
  const seatOf = (agentId: string) => (Object.keys(state.office.seats) as SeatRole[]).find((r) => state.office.seats[r] === agentId)

  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-slate-100 px-4 py-3">
        <button onClick={onBack} className="mb-2 flex cursor-pointer items-center gap-1 text-xs text-slate-500 hover:text-slate-900">
          <ArrowLeft size={14} /> Sơ đồ đội
        </button>
        <p className="text-[11px] font-semibold uppercase tracking-wide" style={{ color: role.hex }}>{role.label}</p>
        <p className="text-xs text-slate-500">{role.description}</p>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto p-4">
        {agent ? (
          <div className="flex items-center gap-3">
            <Avatar name={agent.name} size="lg" dot={AGENT_STATUS[agent.status].dot} />
            <div className="min-w-0">
              <p className="font-semibold">{agent.name}</p>
              <p className="text-xs text-slate-500">{agent.role}</p>
              <div className="mt-1 flex flex-wrap gap-1.5">
                <StatusBadge status={agent.status} />
                <Badge className="bg-slate-100 font-mono text-slate-600 ring-slate-500/20">{agent.model}</Badge>
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-lg border border-dashed border-slate-300 p-4 text-center text-sm text-slate-500">Vị trí này chưa có agent</div>
        )}

        <label className="block">
          <span className="mb-1 block text-xs font-medium text-slate-600">Agent đảm nhận</span>
          <Select
            value={agent?.id ?? ''}
            onChange={(e) => dispatch({ type: 'office/assign', role: seat.role, agentId: e.target.value || null })}
          >
            <option value="">— Để trống —</option>
            {state.agents.map((a) => {
              const other = seatOf(a.id)
              return (
                <option key={a.id} value={a.id}>
                  {a.name} · {a.role}{other && other !== seat.role ? ` (đang ở ${SEAT_ROLES[other].label})` : ''}
                </option>
              )
            })}
          </Select>
        </label>

        {agent && (
          <>
            {agent.teamId && (
              <p className="text-xs text-slate-500">Team: <span className="font-medium text-slate-700">{teamById.get(agent.teamId)?.name}</span></p>
            )}
            <div>
              <p className="mb-1.5 text-xs font-medium text-slate-600">Công việc đang mở ({tasks.length})</p>
              {tasks.length === 0 ? (
                <p className="text-xs text-slate-400">Không có</p>
              ) : (
                <ul className="space-y-1.5">
                  {tasks.map((t) => (
                    <li key={t.id} className="flex items-center gap-2 rounded-md bg-slate-50 px-2.5 py-1.5 text-xs">
                      <span className={cn('h-1.5 w-1.5 shrink-0 rounded-full', TASK_STATUS[t.status].color)} />
                      <span className="flex-1 truncate">{t.title}</span>
                      <span className="text-slate-400">{TASK_STATUS[t.status].label}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            {agent.tools.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {agent.tools.map((t) => <Badge key={t} className="bg-indigo-50 text-indigo-700 ring-indigo-600/20"><Wrench size={10} /> {t}</Badge>)}
              </div>
            )}
          </>
        )}
      </div>

      {agent && (
        <div className="border-t border-slate-100 p-3">
          <Link to={`/agents/${agent.id}`} className="flex items-center justify-center gap-1 rounded-lg bg-indigo-600 px-3 py-2 text-sm font-medium text-white hover:bg-indigo-500">
            Xem hồ sơ agent <ArrowRight size={14} />
          </Link>
        </div>
      )}
    </div>
  )
}
