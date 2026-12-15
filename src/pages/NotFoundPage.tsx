import { Link } from 'react-router-dom'
import { Button, Card, EmptyState } from '@/components/ui'

export function NotFoundPage() {
  return (
    <Card>
      <EmptyState title="Không tìm thấy trang" description="Mục bạn tìm không tồn tại hoặc đã bị xoá." action={<Link to="/"><Button variant="secondary">Về trang tổng quan</Button></Link>} />
    </Card>
  )
}
