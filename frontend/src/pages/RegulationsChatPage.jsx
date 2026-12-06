import { useState } from 'react'

import { reloadRegulationsApi } from '../api/ai'
import RegulationsChatPanel from '../components/RegulationsChatPanel'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'

export default function RegulationsChatPage() {
  const { user } = useAuth()
  const toast = useToast()
  const [reloading, setReloading] = useState(false)

  const handleReload = async () => {
    setReloading(true)
    try {
      const res = await reloadRegulationsApi()
      toast.success(
        res.updated
          ? `Đã cập nhật kho nội quy: ${res.clauses_count} điều khoản từ ${res.files_processed.length} tệp.`
          : `Kho nội quy hiện đã mới nhất (${res.clauses_count} điều khoản).`
      )
    } catch (err) {
      toast.error(err?.message || 'Không thể tái nạp kho nội quy.')
    } finally {
      setReloading(false)
    }
  }

  return (
    <section>
      <div className="page-header">
        <h1 className="page-title">Hỏi đáp nội quy khu đô thị</h1>

        {user?.role === 'manager' && (
          <button
            type="button"
            className="btn btn-secondary"
            disabled={reloading}
            onClick={handleReload}
          >
            {reloading ? 'Đang tái nạp...' : '↻ Tái nạp kho nội quy'}
          </button>
        )}
      </div>

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <RegulationsChatPanel />
      </div>
    </section>
  )
}
