import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { 
  ArrowLeft, 
  Calendar, 
  CheckCircle, 
  XCircle,
  AlertCircle,
  Loader2,
  Filter,
  Search
} from 'lucide-react'
import { Input } from '@/components/ui/input'
import { getLeaveRequests, updateLeaveRequestStatus } from '../lib/api'

export default function LeaveManagement() {
  const navigate = useNavigate()
  
  const [leaveRequests, setLeaveRequests] = useState([])
  const [filteredRequests, setFilteredRequests] = useState([])
  const [loading, setLoading] = useState(true)
  const [processingId, setProcessingId] = useState(null)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [filters, setFilters] = useState({
    status: 'all',
    search: ''
  })

  useEffect(() => {
    loadLeaveRequests()
  }, [])

  useEffect(() => {
    filterRequests()
  }, [leaveRequests, filters])

  const loadLeaveRequests = async () => {
    try {
      setLoading(true)
      const response = await getLeaveRequests()
      setLeaveRequests(response.leave_requests || [])
    } catch (error) {
      setError('Lỗi khi tải danh sách yêu cầu xin nghỉ')
      console.error('Error loading leave requests:', error)
    } finally {
      setLoading(false)
    }
  }

  const filterRequests = () => {
    let filtered = [...leaveRequests]

    // Filter by status
    if (filters.status !== 'all') {
      filtered = filtered.filter(request => request.status === filters.status)
    }

    // Filter by search term
    if (filters.search) {
      const searchTerm = filters.search.toLowerCase()
      filtered = filtered.filter(request => 
        request.employee?.full_name.toLowerCase().includes(searchTerm) ||
        request.employee?.employee_code.toLowerCase().includes(searchTerm) ||
        request.leave_type.toLowerCase().includes(searchTerm) ||
        request.reason.toLowerCase().includes(searchTerm)
      )
    }

    setFilteredRequests(filtered)
  }

  const handleStatusUpdate = async (requestId, status) => {
    setProcessingId(requestId)
    setError('')
    setSuccess('')

    try {
      await updateLeaveRequestStatus(requestId, status)
      setSuccess(`Yêu cầu đã được ${status === 'approved' ? 'duyệt' : 'từ chối'} thành công`)
      
      // Reload requests
      await loadLeaveRequests()
    } catch (err) {
      setError(err.response?.data?.error || 'Lỗi khi cập nhật trạng thái yêu cầu')
    } finally {
      setProcessingId(null)
    }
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

  const calculateDays = (startDate, endDate) => {
    const start = new Date(startDate)
    const end = new Date(endDate)
    const diffTime = Math.abs(end - start)
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1
    return diffDays
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center h-16">
            <Button 
              variant="ghost" 
              onClick={() => navigate('/')}
              className="mr-4"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Quay lại
            </Button>
            <h1 className="text-xl font-semibold text-gray-900">
              Quản lý xin nghỉ
            </h1>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Calendar className="w-6 h-6" />
              <span>Danh sách yêu cầu xin nghỉ</span>
            </CardTitle>
            <CardDescription>
              Duyệt và quản lý yêu cầu xin nghỉ của nhân viên
            </CardDescription>
          </CardHeader>
          <CardContent>
            {/* Alerts */}
            {error && (
              <Alert className="mb-4 border-red-200 bg-red-50">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription className="text-red-800">
                  {error}
                </AlertDescription>
              </Alert>
            )}

            {success && (
              <Alert className="mb-4 border-green-200 bg-green-50">
                <CheckCircle className="h-4 w-4" />
                <AlertDescription className="text-green-800">
                  {success}
                </AlertDescription>
              </Alert>
            )}

            {/* Filters */}
            <div className="flex flex-col sm:flex-row gap-4 mb-6">
              <div className="flex items-center space-x-2">
                <Filter className="w-4 h-4 text-gray-500" />
                <select
                  value={filters.status}
                  onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value }))}
                  className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="all">Tất cả trạng thái</option>
                  <option value="pending">Chờ duyệt</option>
                  <option value="approved">Đã duyệt</option>
                  <option value="rejected">Từ chối</option>
                </select>
              </div>
              
              <div className="flex items-center space-x-2 flex-1">
                <Search className="w-4 h-4 text-gray-500" />
                <Input
                  placeholder="Tìm kiếm theo tên, mã NV, loại nghỉ..."
                  value={filters.search}
                  onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
                  className="max-w-md"
                />
              </div>
            </div>

            {/* Requests List */}
            {loading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="w-6 h-6 animate-spin" />
                <span className="ml-2">Đang tải...</span>
              </div>
            ) : filteredRequests.length === 0 ? (
              <p className="text-gray-500 text-center py-8">
                Không có yêu cầu xin nghỉ nào
              </p>
            ) : (
              <div className="space-y-4">
                {filteredRequests.map((request) => (
                  <div key={request.id} className="p-6 border rounded-lg bg-white hover:shadow-md transition-shadow">
                    <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-4 mb-3">
                          <div>
                            <h3 className="font-semibold text-lg">{request.employee?.full_name}</h3>
                            <p className="text-sm text-gray-600">
                              {request.employee?.employee_code} - {request.employee?.department}
                            </p>
                          </div>
                          {getStatusBadge(request.status)}
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                          <div>
                            <p><strong>Loại nghỉ:</strong> {request.leave_type}</p>
                            <p><strong>Thời gian:</strong> {formatDate(request.start_date)} - {formatDate(request.end_date)}</p>
                            <p><strong>Số ngày:</strong> {calculateDays(request.start_date, request.end_date)} ngày</p>
                          </div>
                          <div>
                            <p><strong>Lý do:</strong> {request.reason}</p>
                            <p><strong>Gửi lúc:</strong> {formatDateTime(request.requested_at)}</p>
                            {request.reviewed_at && (
                              <p><strong>Duyệt lúc:</strong> {formatDateTime(request.reviewed_at)}</p>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Action Buttons */}
                      {request.status === 'pending' && (
                        <div className="flex space-x-2 mt-4 lg:mt-0 lg:ml-4">
                          <Button
                            onClick={() => handleStatusUpdate(request.id, 'approved')}
                            disabled={processingId === request.id}
                            className="bg-green-600 hover:bg-green-700"
                          >
                            {processingId === request.id ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <>
                                <CheckCircle className="w-4 h-4 mr-2" />
                                Duyệt
                              </>
                            )}
                          </Button>
                          <Button
                            onClick={() => handleStatusUpdate(request.id, 'rejected')}
                            disabled={processingId === request.id}
                            variant="destructive"
                          >
                            {processingId === request.id ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <>
                                <XCircle className="w-4 h-4 mr-2" />
                                Từ chối
                              </>
                            )}
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  )
}

