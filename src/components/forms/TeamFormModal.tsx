import { useState } from 'react'
import type { Team, TeamColor } from '@/types'
import { Button, Field, Input, Modal, Select, Textarea } from '@/components/ui'
import { TEAM_COLORS } from '@/lib/constants'
import { cn, now, uid } from '@/lib/utils'
import { useStore } from '@/store/AppStore'

export function TeamFormModal({ open, onClose, team }: { open: boolean; onClose: () => void; team?: Team }) {
  const { state, dispatch } = useStore()
  const [form, setForm] = useState<Team>(
    () => team ?? { id: uid('team'), name: '', description: '', color: 'indigo', leadAgentId: null, createdAt: now() },
  )
  const members = state.agents.filter((a) => a.teamId === form.id)

  const save = () => {
    if (!form.name.trim()) return
    dispatch({ type: 'team/upsert', team: { ...form, name: form.name.trim() } })
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={team ? 'Chỉnh sửa team' : 'Tạo team mới'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Huỷ</Button>
          <Button onClick={save} disabled={!form.name.trim()}>{team ? 'Lưu thay đổi' : 'Tạo team'}</Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Tên team">
          <Input autoFocus value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="VD: Research Team" />
        </Field>
        <Field label="Mô tả">
          <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Nhiệm vụ chính của team..." />
        </Field>
        <Field label="Màu nhận diện">
          <div className="flex gap-2">
            {(Object.keys(TEAM_COLORS) as TeamColor[]).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setForm({ ...form, color: c })}
                className={cn('h-8 w-8 rounded-full cursor-pointer', TEAM_COLORS[c].bg, form.color === c && 'ring-2 ring-offset-2 ring-slate-900')}
                aria-label={c}
              />
            ))}
          </div>
        </Field>
        <Field label="Trưởng nhóm (Lead agent)" hint={team ? undefined : 'Thêm thành viên vào team trước để chọn lead.'}>
          <Select value={form.leadAgentId ?? ''} onChange={(e) => setForm({ ...form, leadAgentId: e.target.value || null })} disabled={!members.length}>
            <option value="">— Chưa chọn —</option>
            {members.map((a) => (
              <option key={a.id} value={a.id}>{a.name} · {a.role}</option>
            ))}
          </Select>
        </Field>
      </div>
    </Modal>
  )
}
