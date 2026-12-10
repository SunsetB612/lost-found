import { Alert, Card, Empty, Spin, Tag } from 'antd'
import dayjs from 'dayjs'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api, getApiErrorMessage } from '../api/client'
import PageHeading from '../components/PageHeading'
import { claimStatusColors, claimStatusLabels } from '../constants'
import type { Claim } from '../types'

interface ClaimsPageProps {
  mode: 'mine' | 'received'
}

function ClaimsPage({ mode }: ClaimsPageProps) {
  const navigate = useNavigate()
  const [claims, setClaims] = useState<Claim[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    api
      .get<Claim[]>(`/claims/${mode}`)
      .then(({ data }) => {
        if (active) {
          setClaims(data)
        }
      })
      .catch((requestError) => {
        if (active) {
          setError(getApiErrorMessage(requestError, '认领记录加载失败'))
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [mode])

  return (
    <>
      <PageHeading
        description={
          mode === 'mine'
            ? '查看你提交的认领申请和处理进度。'
            : '审核其他用户对你发布的招领信息提交的认领申请。'
        }
        title={mode === 'mine' ? '我的认领' : '收到的认领申请'}
      />

      {error && <Alert message={error} showIcon type="error" />}

      {loading ? (
        <div className="loading-panel">
          <Spin size="large" />
        </div>
      ) : claims.length === 0 ? (
        <Card className="empty-panel">
          <Empty
            description={
              mode === 'mine'
                ? '还没有提交过认领申请'
                : '暂时没有收到认领申请'
            }
          />
        </Card>
      ) : (
        <div className="claim-list">
          {claims.map((claim) => (
            <Card
              className="claim-row-card"
              hoverable
              key={claim.id}
              onClick={() => navigate(`/claims/${claim.id}`)}
            >
              <div className="claim-row-main">
                <div>
                  <h3>{claim.itemTitle}</h3>
                  <p>
                    {mode === 'mine'
                      ? `发布者：${claim.ownerUsername}`
                      : `申请人：${claim.claimantUsername}`}
                    <span> · </span>
                    {dayjs(claim.createdAt).format('YYYY-MM-DD HH:mm')}
                  </p>
                  {claim.note && <div className="claim-note">{claim.note}</div>}
                </div>
                <Tag color={claimStatusColors[claim.status]}>
                  {claimStatusLabels[claim.status]}
                </Tag>
              </div>
            </Card>
          ))}
        </div>
      )}
    </>
  )
}

export default ClaimsPage
