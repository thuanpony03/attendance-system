import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { 
  ArrowLeft, 
  Calendar, 
  FileText,
  CheckCircle,
  AlertCircle,
  Loader2,
  Clock
} from 'lucide-react'
import { createLeaveRequest, getLeaveRequests } from '../lib/api'

export default function LeaveRequest() {
  const navigate = useNavigate()
  
  const [formData, setFormData] = useState({
    startDate: '',
    endDate: '',
    leaveType: 'nghỉ phép',
    reason: ''
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [leaveRequests, setLeaveRequests] = useState([])
  const [loadingRequests, setLoadingRequests] = useState(true)

  const leaveTypes = [
    'nghỉ phép',
    'nghỉ ốm',
    'nghỉ không lương',
    'nghỉ thai sản',
    'nghỉ khác'
  ]

  useEffect(() => {
    loadLeaveRequests()
  }, [])

  const loadLeaveRequests = async () => {
    try {
      const response = await getLeaveRequests()
      setLeaveRequests(response.leave_requests || [])
    } catch (error) {
      console.error('Error loading leave requests:', error)
    } finally {
      setLoadingRequests(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    setSuccess('')

    try {
      const response = await createLeaveRequest({
        start_date: formData.startDate,
        end_date: formData.endDate,
        leave_type: formData.leaveType,
        reason: formData.reason
      })

      setSuccess('Yêu cầu xin nghỉ đã được gửi thành công!')
      
      // Reset form
      setFormData({
        startDate: '',
        endDate: '',
        leaveType: 'nghỉ phép',
        reason: ''
      })

      // Reload requests
      loadLeaveRequests()
    } catch (err) {
      setError(err.response?.data?.error || 'Lỗi khi gửi yêu cầu xin nghỉ')
    } finally {
      setLoading(false)
    }
  }

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }))
  }

  const getStatusBadge = (status) => {
    switch (status) {
      case 'pending':
        return <Badge variant="outline" className="text-yellow-600 border-yellow-600">Chờ duyệt</Badge>
      case 'approved':
        return <Badge variant="outline" className="text-green-600 border-green-600">Đã duyệt</Badge>
      case 'rejected':
        return <Badge variant="outline" className="text-red-600 border-red-600">Từ chối</Badge>
      default:
        return <Badge variant="outline">{status}</Badge>
    }
  }

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('vi-VN')
  }

  const formatDateTime = (dateString) => {
    return new Date(dateString).toLocaleString('vi-VN')
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Mobile-Optimized Header */}
      <header className="bg-white shadow-sm border-b sticky top-0 z-10">
        <div className="px-3 sm:px-6">
          <div className="flex items-center h-14 sm:h-16">
            <Button 
              variant="ghost" 
              onClick={() => navigate('/')}
              className="mr-3 sm:mr-4 p-2"
              size="sm"
            >
              <ArrowLeft className="w-4 h-4 sm:mr-2" />
              <span className="hidden sm:inline">Quay lại</span>
            </Button>
            <h1 className="text-lg sm:text-xl font-semibold text-gray-900">
              Xin nghỉ
            </h1>
          </div>
        </div>
      </header>

      {/* Mobile-Optimized Main Content */}
      <main className="px-3 sm:px-6 py-4 sm:py-8">
        <div className="grid grid-cols-1 gap-4 sm:gap-8">
          {/* Mobile-Optimized Leave Request Form */}
          <Card>
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center space-x-2 text-lg sm:text-xl">
                <Calendar className="w-5 h-5 sm:w-6 sm:h-6" />
                <span>Gửi yêu cầu xin nghỉ</span>
              </CardTitle>
              <CardDescription className="text-sm">
                Điền thông tin để gửi yêu cầu xin nghỉ
              </CardDescription>
            </CardHeader>
            <CardContent>
              {error && (
                <Alert className="mb-4 border-red-200 bg-red-50">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription className="text-red-800 text-sm">
                    {error}
                  </AlertDescription>
                </Alert>
              )}

              {success && (
                <Alert className="mb-4 border-green-200 bg-green-50">
                  <CheckCircle className="h-4 w-4" />
                  <AlertDescription className="text-green-800 text-sm">
                    {success}
                  </AlertDescription>
                </Alert>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="startDate" className="text-sm font-medium">Ngày bắt đầu</Label>
                    <Input
                      id="startDate"
                      type="date"
                      value={formData.startDate}
                      onChange={(e) => handleInputChange('startDate', e.target.value)}
                      className="h-12 sm:h-10 text-base"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="endDate" className="text-sm font-medium">Ngày kết thúc</Label>
                    <Input
                      id="endDate"
                      type="date"
                      value={formData.endDate}
                      onChange={(e) => handleInputChange('endDate', e.target.value)}
                      className="h-12 sm:h-10 text-base"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="leaveType" className="text-sm font-medium">Loại nghỉ</Label>
                  <select
                    id="leaveType"
                    value={formData.leaveType}
                    onChange={(e) => handleInputChange('leaveType', e.target.value)}
                    className="w-full px-3 py-3 sm:py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-base"
                    required
                  >
                    {leaveTypes.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="reason" className="text-sm font-medium">Lý do</Label>
                  <Textarea
                    id="reason"
                    placeholder="Nhập lý do xin nghỉ..."
                    value={formData.reason}
                    onChange={(e) => handleInputChange('reason', e.target.value)}
                    rows={4}
                    className="text-base resize-none"
                    required
                  />
                </div>

                <Button 
                  type="submit" 
                  className="w-full h-12 sm:h-10 text-base sm:text-sm"
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Đang gửi...
                    </>
                  ) : (
                    <>
                      <FileText className="mr-2 h-4 w-4" />
                      Gửi yêu cầu
                    </>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Mobile-Optimized Leave Requests History */}
          <Card>
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center space-x-2 text-lg sm:text-xl">
                <Clock className="w-5 h-5 sm:w-6 sm:h-6" />
                <span>Lịch sử yêu cầu</span>
              </CardTitle>
              <CardDescription className="text-sm">
                Danh sách các yêu cầu xin nghỉ của bạn
              </CardDescription>
            </CardHeader>
            <CardContent>
              {loadingRequests ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="w-6 h-6 animate-spin" />
                  <span className="ml-2 text-sm">Đang tải...</span>
                </div>
              ) : leaveRequests.length === 0 ? (
                <p className="text-gray-500 text-center py-8 text-sm">
                  Chưa có yêu cầu xin nghỉ nào
                </p>
              ) : (
                <div className="space-y-3 sm:space-y-4 max-h-96 overflow-y-auto">
                  {leaveRequests.map((request) => (
                    <div key={request.id} className="p-3 sm:p-4 border rounded-lg bg-white">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-medium text-sm sm:text-base">{request.leave_type}</span>
                        {getStatusBadge(request.status)}
                      </div>
                      <div className="text-xs sm:text-sm text-gray-600 space-y-1">
                        <p>
                          <strong>Thời gian:</strong> {formatDate(request.start_date)} - {formatDate(request.end_date)}
                        </p>
                        <p>
                          <strong>Lý do:</strong> <span className="break-words">{request.reason}</span>
                        </p>
                        <p>
                          <strong>Gửi lúc:</strong> {formatDateTime(request.requested_at)}
                        </p>
                        {request.reviewed_at && (
                          <p>
                            <strong>Duyệt lúc:</strong> {formatDateTime(request.reviewed_at)}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  )
}

