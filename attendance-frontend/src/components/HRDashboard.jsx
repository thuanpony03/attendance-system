import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { 
  BarChart3, 
  FileText, 
  Users, 
  Calendar, 
  LogOut, 
  Shield,
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle,
  QrCode
} from 'lucide-react'
import { getUserProfile } from '../lib/auth'
import { getLeaveRequests, getAttendanceReport } from '../lib/api'
import ChangePassword from './ChangePassword'

export default function HRDashboard({ onLogout }) {
  const [profile, setProfile] = useState(null)
  const [pendingLeaveRequests, setPendingLeaveRequests] = useState([])
  const [todayAttendance, setTodayAttendance] = useState([])
  const [stats, setStats] = useState({
    totalEmployees: 0,
    todayPresent: 0,
    pendingLeaves: 0
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const loadData = async () => {
      try {
        // Get user profile
        const userProfile = getUserProfile()
        setProfile(userProfile)

        // Get pending leave requests
        const leaveResponse = await getLeaveRequests({ status: 'pending' })
        setPendingLeaveRequests(leaveResponse.leave_requests?.slice(0, 5) || [])

        // Get today's attendance report
        const today = new Date().toISOString().split('T')[0]
        const attendanceResponse = await getAttendanceReport({
          start_date: today,
          end_date: today
        })
        setTodayAttendance(attendanceResponse.report_data || [])

        // Calculate stats
        const uniqueEmployees = new Set(attendanceResponse.report_data?.map(item => item.employee.id) || [])
        setStats({
          totalEmployees: 4, // From sample data
          todayPresent: uniqueEmployees.size,
          pendingLeaves: leaveResponse.leave_requests?.filter(req => req.status === 'pending').length || 0
        })
      } catch (error) {
        console.error('Error loading dashboard data:', error)
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [])

  const formatTime = (timestamp) => {
    return new Date(timestamp).toLocaleTimeString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('vi-VN')
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-lg">Đang tải...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <h1 className="text-xl font-semibold text-gray-900">
                Hệ thống chấm công - HR
              </h1>
            </div>
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <Shield className="w-5 h-5 text-gray-500" />
                <span className="text-sm text-gray-700">
                  {profile?.full_name}
                </span>
              </div>
              <ChangePassword />
              <Button 
                variant="outline" 
                size="sm" 
                onClick={onLogout}
                className="flex items-center space-x-2"
              >
                <LogOut className="w-4 h-4" />
                <span>Đăng xuất</span>
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome Section */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">
            Chào mừng, {profile?.full_name}!
          </h2>
          <p className="text-gray-600">
            Quản lý chấm công và nhân sự
          </p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Tổng nhân viên</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalEmployees}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Có mặt hôm nay</CardTitle>
              <CheckCircle className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">{stats.todayPresent}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Yêu cầu chờ duyệt</CardTitle>
              <AlertCircle className="h-4 w-4 text-yellow-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-yellow-600">{stats.pendingLeaves}</div>
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card className="hover:shadow-lg transition-shadow cursor-pointer">
            <Link to="/leave-management">
              <CardHeader className="flex flex-row items-center space-y-0 pb-2">
                <div className="flex items-center space-x-2">
                  <Calendar className="w-6 h-6 text-blue-600" />
                  <CardTitle className="text-lg">Quản lý xin nghỉ</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <CardDescription>
                  Duyệt và quản lý yêu cầu xin nghỉ của nhân viên
                </CardDescription>
              </CardContent>
            </Link>
          </Card>

          <Card className="hover:shadow-lg transition-shadow cursor-pointer">
            <Link to="/reports">
              <CardHeader className="flex flex-row items-center space-y-0 pb-2">
                <div className="flex items-center space-x-2">
                  <BarChart3 className="w-6 h-6 text-green-600" />
                  <CardTitle className="text-lg">Báo cáo</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <CardDescription>
                  Xem và xuất báo cáo chấm công, xin nghỉ
                </CardDescription>
              </CardContent>
            </Link>
          </Card>
          <Card className="hover:shadow-md transition-shadow">
            <Link to="/company-qr-management" className="block">
              <CardHeader className="flex flex-row items-center space-y-0 pb-2">
                <div className="flex items-center space-x-2">
                  <QrCode className="w-6 h-6 text-purple-600" />
                  <CardTitle className="text-lg">Quản lý QR Code Công ty</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <CardDescription>
                  Tạo và quản lý mã QR chung cho toàn bộ công ty
                </CardDescription>
              </CardContent>
            </Link>
          </Card>

          <Card className="hover:shadow-md transition-shadow cursor-pointer">
            <Link to="/employee-management" className="block">
              <CardHeader className="flex flex-row items-center space-y-0 pb-2">
                <div className="flex items-center space-x-2">
                  <Users className="w-6 h-6 text-green-600" />
                  <CardTitle className="text-lg">Quản lý nhân viên</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <CardDescription>
                  Thêm, sửa, xóa thông tin nhân viên và reset mật khẩu
                </CardDescription>
              </CardContent>
            </Link>
          </Card>
        </div>

        {/* Recent Activity */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Pending Leave Requests */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <FileText className="w-5 h-5" />
                <span>Yêu cầu xin nghỉ chờ duyệt</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {pendingLeaveRequests.length === 0 ? (
                <p className="text-gray-500 text-center py-4">
                  Không có yêu cầu nào chờ duyệt
                </p>
              ) : (
                <div className="space-y-3">
                  {pendingLeaveRequests.map((request) => (
                    <div key={request.id} className="p-3 bg-gray-50 rounded-lg">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-medium">{request.employee?.full_name}</span>
                        <Badge variant="outline" className="text-yellow-600 border-yellow-600">
                          Chờ duyệt
                        </Badge>
                      </div>
                      <div className="text-sm text-gray-600">
                        <p><strong>Loại:</strong> {request.leave_type}</p>
                        <p><strong>Thời gian:</strong> {formatDate(request.start_date)} - {formatDate(request.end_date)}</p>
                        <p className="truncate"><strong>Lý do:</strong> {request.reason}</p>
                      </div>
                    </div>
                  ))}
                  {pendingLeaveRequests.length > 0 && (
                    <Link to="/leave-management">
                      <Button variant="outline" className="w-full mt-3">
                        Xem tất cả
                      </Button>
                    </Link>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Today's Attendance */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Clock className="w-5 h-5" />
                <span>Chấm công hôm nay</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {todayAttendance.length === 0 ? (
                <p className="text-gray-500 text-center py-4">
                  Chưa có dữ liệu chấm công hôm nay
                </p>
              ) : (
                <div className="space-y-3 max-h-64 overflow-y-auto">
                  {todayAttendance.slice(0, 10).map((item, index) => (
                    <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div className="flex items-center space-x-3">
                        {item.attendance.type === 'check-in' ? (
                          <CheckCircle className="w-5 h-5 text-green-600" />
                        ) : (
                          <XCircle className="w-5 h-5 text-red-600" />
                        )}
                        <div>
                          <p className="font-medium">{item.employee.full_name}</p>
                          <p className="text-sm text-gray-600">
                            {item.attendance.type === 'check-in' ? 'Vào làm' : 'Tan làm'}
                          </p>
                        </div>
                      </div>
                      <span className="text-sm text-gray-600">
                        {formatTime(item.attendance.timestamp)}
                      </span>
                    </div>
                  ))}
                  <Link to="/reports">
                    <Button variant="outline" className="w-full mt-3">
                      Xem báo cáo chi tiết
                    </Button>
                  </Link>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  )
}

