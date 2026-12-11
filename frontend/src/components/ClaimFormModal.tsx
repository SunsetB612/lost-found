import { Alert, App, Button, Form, Input, Modal, Spin, Typography } from 'antd'
import { useEffect, useState } from 'react'
import { api, getApiErrorMessage } from '../api/client'
import type { Claim, ClaimQuestion } from '../types'

const { Paragraph } = Typography

interface ClaimFormValues {
  note?: string
  answers: Record<string, string>
}

interface ClaimFormModalProps {
  claim?: Claim
  itemId: number
  itemTitle: string
  onClose: () => void
  onSubmitted: (claim: Claim) => void
}

function ClaimFormModal({
  claim,
  itemId,
  itemTitle,
  onClose,
  onSubmitted,
}: ClaimFormModalProps) {
  const { message } = App.useApp()
  const [form] = Form.useForm<ClaimFormValues>()
  const editing = Boolean(claim)
  const [questions, setQuestions] = useState<ClaimQuestion[]>(
    () =>
      claim?.answers.map((answer) => ({
        id: answer.questionId,
        questionText: answer.questionText,
      })) ?? [],
  )
  const [loading, setLoading] = useState(!claim)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (claim) {
      return
    }

    let active = true
    api
      .get<ClaimQuestion[]>(`/items/${itemId}/claim-questions`)
      .then(({ data }) => {
        if (active) {
          setQuestions(data)
        }
      })
      .catch((requestError) => {
        if (active) {
          setError(getApiErrorMessage(requestError, '验证问题加载失败'))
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
  }, [claim, itemId])

  const submit = async (values: ClaimFormValues) => {
    setSubmitting(true)
    try {
      const payload = {
        note: values.note?.trim() || null,
        answers: questions.map((question) => ({
          questionId: question.id,
          answerText: values.answers[question.id].trim(),
        })),
      }
      const request = claim
        ? api.put<Claim>(`/claims/${claim.id}`, payload)
        : api.post<Claim>(`/items/${itemId}/claims`, payload)
      const { data } = await request
      message.success(editing ? '认领申请已更新' : '认领申请已提交')
      onSubmitted(data)
    } catch (requestError) {
      message.error(
        getApiErrorMessage(
          requestError,
          editing ? '认领申请修改失败' : '认领申请提交失败',
        ),
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal
      centered
      footer={null}
      onCancel={onClose}
      open
      title={editing ? '修改认领申请' : '申请认领'}
      width={620}
    >
      <Paragraph type="secondary">
        申请物品：{itemTitle}
      </Paragraph>
      <Paragraph type="secondary">
        {editing
          ? '修改后仍保持等待审核状态。答案仅提交给招领发布者审核，不会公开展示。'
          : '请根据真实细节回答问题。答案仅提交给招领发布者审核，不会公开展示。'}
      </Paragraph>

      {loading ? (
        <div className="claim-form-loading">
          <Spin />
        </div>
      ) : error ? (
        <Alert message={error} showIcon type="error" />
      ) : (
        <Form
          form={form}
          initialValues={{
            note: claim?.note,
            answers: Object.fromEntries(
              claim?.answers.map((answer) => [
                answer.questionId,
                answer.answerText,
              ]) ?? [],
            ),
          }}
          layout="vertical"
          onFinish={submit}
        >
          {questions.map((question, index) => (
            <Form.Item
              key={question.id}
              label={`问题 ${index + 1}：${question.questionText}`}
              name={['answers', question.id]}
              rules={[{ required: true, message: '请回答该验证问题' }]}
            >
              <Input.TextArea
                autoSize={{ minRows: 2, maxRows: 5 }}
                maxLength={500}
                placeholder="填写只有真正失主知道的细节"
                showCount
              />
            </Form.Item>
          ))}

          <Form.Item label="补充说明" name="note">
            <Input.TextArea
              autoSize={{ minRows: 3, maxRows: 6 }}
              maxLength={500}
              placeholder="可以补充丢失时间、地点或其他情况"
              showCount
            />
          </Form.Item>

          <Button
            block
            htmlType="submit"
            loading={submitting}
            size="large"
            type="primary"
          >
            {editing ? '保存修改' : '提交认领申请'}
          </Button>
        </Form>
      )}
    </Modal>
  )
}

export default ClaimFormModal
