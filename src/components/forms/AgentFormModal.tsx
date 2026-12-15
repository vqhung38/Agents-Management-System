import { useState } from 'react'
import type { Agent, AgentStatus } from '@/types'
import { Button, Field, Input, Modal, Select, Textarea } from '@/components/ui'
import { AGENT_STATUS, AVAILABLE_TOOLS, MODELS } from '@/lib/constants'
import { cn, now, uid } from '@/lib/utils'
import { useStore } from '@/store/AppStore'

export function AgentFormModal({ open, onClose, agent, defaultTeamId = null }: {
  open: boolean
  onClose: () => void
  agent?: Agent
  defaultTeamId?: string | null
}) {
  const { state, dispatch } = useStore()
  const [form, setForm] = useState<Agent>(
    () =>
      agent ?? {
        id: uid('agent'),
        name: '',
        role: '',
        model: MODELS[1]!,
        status: 'idle',
        teamId: defaultTeamId,
        description: '',
        systemPrompt: '',
        tools: [],
        stats: { tasksCompleted: 0, successRate: 0 },
        createdAt: now(),
      },
  )
  const set = <K extends keyof Agent>(k: K, v: Agent[K]) => setForm((f) => ({ ...f, [k]: v }))
  const toggleTool = (t: string) => set('tools', form.tools.includes(t) ? form.tools.filter((x) => x !== t) : [...form.tools, t])

  const valid = form.name.trim() && form.role.trim()
  const save = () => {
    if (!valid) return
    dispatch({ type: 'agent/upsert', agent: { ...form, name: form.name.trim(), role: form.role.trim() } })
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      wide
      title={agent ? `Chỉnh sửa ${agent.name}` : 'Tạo agent mới'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Huỷ</Button>
          <Button onClick={save} disabled={!valid}>{agent ? 'Lưu thay đổi' : 'Tạo agent'}</Button>
        </>
      }
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Tên agent">
          <Input autoFocus value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="VD: Atlas" />
        </Field>
        <Field label="Vai trò">
          <Input value={form.role} onChange={(e) => set('role', e.target.value)} placeholder="VD: Research Lead" />
        </Field>
        <Field label="Model">
          <Select value={form.model} onChange={(e) => set('model', e.target.value)}>
            {MODELS.map((m) => <option key={m}>{m}</option>)}
          </Select>
        </Field>
        <Field label="Trạng thái">
          <Select value={form.status} onChange={(e) => set('status', e.target.value as AgentStatus)}>
            {(Object.keys(AGENT_STATUS) as AgentStatus[]).map((s) => <option key={s} value={s}>{AGENT_STATUS[s].label}</option>)}
          </Select>
        </Field>
        <div className="sm:col-span-2">
          <Field label="Team">
            <Select value={form.teamId ?? ''} onChange={(e) => set('teamId', e.target.value || null)}>
              <option value="">— Chưa phân công —</option>
              {state.teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </Select>
          </Field>
        </div>
        <div className="sm:col-span-2">
          <Field label="Mô tả">
            <Textarea rows={2} value={form.description} onChange={(e) => set('description', e.target.value)} />
          </Field>
        </div>
        <div className="sm:col-span-2">
          <Field label="System prompt" hint="Chỉ lưu cấu hình — chưa kết nối runtime.">
            <Textarea rows={4} className="font-mono text-xs" value={form.systemPrompt} onChange={(e) => set('systemPrompt', e.target.value)} placeholder="Bạn là..." />
          </Field>
        </div>
        <div className="sm:col-span-2">
          <span className="mb-1.5 block text-sm font-medium text-slate-700">Tools</span>
          <div className="flex flex-wrap gap-2">
            {AVAILABLE_TOOLS.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => toggleTool(t)}
                className={cn(
                  'rounded-full px-3 py-1 text-xs font-medium ring-1 ring-inset cursor-pointer',
                  form.tools.includes(t) ? 'bg-indigo-600 text-white ring-indigo-600' : 'bg-white text-slate-600 ring-slate-300 hover:bg-slate-50',
                )}
              >
                {t}
              </button>
            ))}
          </div>
        </div>
      </div>
    </Modal>
  )
}
