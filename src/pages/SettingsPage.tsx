import { KeyRound, Plug, RotateCcw, ShieldCheck, Users } from 'lucide-react'
import { Button, Card, CardHeader, ComingSoon, PageHeader } from '@/components/ui'
import { useStore } from '@/store/AppStore'

const SECTIONS = [
  { icon: KeyRound, title: 'API keys & Models', desc: 'Kết nối nhà cung cấp LLM, chọn model mặc định, giới hạn chi phí.' },
  { icon: Plug, title: 'Tích hợp', desc: 'GitHub, Slack, Email, Database... để agents sử dụng làm tools.' },
  { icon: Users, title: 'Người dùng & Phân quyền', desc: 'Quản lý thành viên con người, vai trò Admin / Manager / Viewer.' },
  { icon: ShieldCheck, title: 'Bảo mật & Giám sát', desc: 'Audit log, chính sách phê duyệt hành động nhạy cảm của agent.' },
]

export function SettingsPage() {
  const { reset } = useStore()
  return (
    <>
      <PageHeader title="Cài đặt" description="Cấu hình hệ thống." />
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {SECTIONS.map(({ icon: Icon, title, desc }) => (
          <Card key={title} className="p-5">
            <div className="flex items-start gap-4">
              <div className="rounded-lg bg-slate-100 p-2.5 text-slate-600"><Icon size={20} /></div>
              <div className="flex-1">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-semibold">{title}</h3>
                  <ComingSoon />
                </div>
                <p className="mt-1 text-sm text-slate-500">{desc}</p>
              </div>
            </div>
          </Card>
        ))}
      </div>

      <Card className="mt-6">
        <CardHeader title="Dữ liệu demo" subtitle="Dữ liệu hiện được lưu trong localStorage của trình duyệt." />
        <div className="flex items-center justify-between gap-4 p-5">
          <p className="text-sm text-slate-600">Khôi phục toàn bộ dữ liệu về bộ mẫu ban đầu.</p>
          <Button variant="danger" onClick={() => confirm('Khôi phục dữ liệu mẫu? Mọi thay đổi sẽ mất.') && reset()}>
            <RotateCcw size={15} /> Khôi phục
          </Button>
        </div>
      </Card>
    </>
  )
}
