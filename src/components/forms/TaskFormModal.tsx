import { useEffect, useState } from 'react'
import type { Task, TaskPriority, TaskStatus } from '@/types'
import { Button, Field, Input, Modal, Select, Textarea } from '@/components/ui'
import { TASK_PRIORITY, TASK_STATUS, TASK_STATUS_ORDER } from '@/lib/constants'
import { now, uid } from '@/lib/utils'
import { useStore } from '@/store/AppStore'
import { TaskRunPanel, WorkflowPicker } from '@/components/workflow/TaskRunPanel'

export function TaskFormModal({ open, onClose, task, defaults }: {
  open: boolean
  onClose: () => void
  task?: Task
  defaults?: Partial<Task>
}) {
  const { state, dispatch } = useStore()
  const [form, setForm] = useState<Task>(
    () =>
      task ?? {
        id: uid('task'),
        title: '',
        description: '',
        status: 'todo',
        priority: 'medium',
        teamId: null,
        assigneeId: null,
        createdAt: now(),
        ...defaults,
      },
  )
  const [workflowId, setWorkflowId] = useState('')
  // Đồng bộ các trường do quy trình điều khiển (trạng thái, người phụ trách) từ store vào form
  const live = task ? state.tasks.find((t) => t.id === task.id) : undefined
  useEffect(() => {
    if (live) setForm((f) => ({ ...f, run: live.run, status: live.status, assigneeId: live.assigneeId }))
  }, [live?.run, live?.status, live?.assigneeId]) // eslint-disable-line react-hooks/exhaustive-deps
  const set = <K extends keyof Task>(k: K, v: Task[K]) => setForm((f) => ({ ...f, [k]: v }))
  // Chỉ cho phép giao task cho agent thuộc team đã chọn (nếu có)
  const assignable = form.teamId ? state.agents.filter((a) => a.teamId === form.teamId) : state.agents

  const save = () => {
    if (!form.title.trim()) return
    dispatch({ type: 'task/upsert', task: { ...form, title: form.title.trim() } })
    if (!task && workflowId) dispatch({ type: 'run/start', taskId: form.id, workflowId })
    onClose()
  }
  const remove = () => {
    if (task && confirm(`Xoá task "${task.title}"?`)) {
      dispatch({ type: 'task/delete', id: task.id })
      onClose()
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      wide={!!task}
      title={task ? 'Chi tiết công việc' : 'Tạo công việc mới'}
      footer={
        <>
          {task && <Button variant="ghost" className="mr-auto text-rose-600" onClick={remove}>Xoá</Button>}
          <Button variant="secondary" onClick={onClose}>Huỷ</Button>
          <Button onClick={save} disabled={!form.title.trim()}>{task ? 'Lưu' : 'Tạo'}</Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Tiêu đề">
          <Input autoFocus value={form.title} onChange={(e) => set('title', e.target.value)} />
        </Field>
        <Field label="Mô tả">
          <Textarea value={form.description} onChange={(e) => set('description', e.target.value)} />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Trạng thái">
            <Select value={form.status} onChange={(e) => set('status', e.target.value as TaskStatus)}>
              {TASK_STATUS_ORDER.map((s) => <option key={s} value={s}>{TASK_STATUS[s].label}</option>)}
            </Select>
          </Field>
          <Field label="Độ ưu tiên">
            <Select value={form.priority} onChange={(e) => set('priority', e.target.value as TaskPriority)}>
              {(Object.keys(TASK_PRIORITY) as TaskPriority[]).map((p) => <option key={p} value={p}>{TASK_PRIORITY[p].label}</option>)}
            </Select>
          </Field>
          <Field label="Team">
            <Select
              value={form.teamId ?? ''}
              onChange={(e) => {
                const teamId = e.target.value || null
                const stillValid = !teamId || state.agents.find((a) => a.id === form.assigneeId)?.teamId === teamId
                setForm((f) => ({ ...f, teamId, assigneeId: stillValid ? f.assigneeId : null }))
              }}
            >
              <option value="">— Không —</option>
              {state.teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </Select>
          </Field>
          <Field label="Giao cho">
            <Select value={form.assigneeId ?? ''} onChange={(e) => set('assigneeId', e.target.value || null)}>
              <option value="">— Chưa giao —</option>
              {assignable.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </Select>
          </Field>
        </div>
        {task ? (
          <div className="border-t border-slate-100 pt-4">
            <p className="mb-3 text-sm font-semibold text-slate-900">Quy trình</p>
            <TaskRunPanel taskId={task.id} />
          </div>
        ) : (
          <Field label="Quy trình (tuỳ chọn)" hint="Chọn quy trình để hệ thống tự giao việc cho agent phù hợp và đưa qua các cổng PM.">
            <WorkflowPicker value={workflowId} onChange={setWorkflowId} teamId={form.teamId} />
          </Field>
        )}
      </div>
    </Modal>
  )
}
