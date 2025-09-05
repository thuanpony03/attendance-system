import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { 
  Clock, 
  Calendar, 
  QrCode, 
  FileText, 
  LogOut, 
  User,
  CheckCircle,
  XCircle
} from 'lucide-react'
import { getUserProfile } from '../lib/auth'
import { getTodayAttendance, getLeaveRequests } from '../lib/api'
import ChangePassword from './ChangePassword'

export default function EmployeeDashboard({ onLogout }) {
  const [profile, setProfile] = useState(null)
  const [todayAttendance, setTodayAttendance] = useState([])
  const [leaveRequests, setLeaveRequests] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const loadData = async () => {
      try {
        // Get user profile
        const userProfile = getUserProfile()
        setProfile(userProfile)

        // Get today's attendance
        const attendanceResponse = await getTodayAttendance()
        setTodayAttendance(attendanceResponse.today_attendances || [])

        // Get recent leave requests
        const leaveResponse = await getLeaveRequests()
        setLeaveRequests(leaveResponse.leave_requests?.slice(0, 3) || [])
      } catch (error) {
        console.error('Error loading dashboard data:', error)
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [])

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
      {/* Mobile-Optimized Header */}
      <header className="bg-white shadow-sm border-b sticky top-0 z-10">
        <div className="px-3 sm:px-6">
          <div className="flex items-center justify-between h-14 sm:h-16">
            {/* Left spacer - smaller for more title space */}
            <div className="w-8 sm:w-12"></div>
            
            {/* Center title */}
            <h1 className="text-lg sm:text-xl font-bold text-gray-900 text-center flex-1 px-2">
              Chấm công
            </h1>
            
            {/* Right controls - compact */}
            <div className="flex items-center space-x-0.5 sm:space-x-1">
              <div className="scale-75 sm:scale-100">
                <ChangePassword />
              </div>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={onLogout}
                className="flex items-center px-1.5 py-1 text-xs h-7 sm:h-8"
              >
                <LogOut className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                <span className="ml-0.5 sm:ml-1">Thoát</span>
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile-Optimized Main Content */}
      <main className="px-3 sm:px-6 py-4 sm:py-8">
        {/* Mobile-Optimized Welcome Section */}
        <div className="mb-6 sm:mb-8">
          <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mb-2">
            Chào mừng, {profile?.full_name}!
          </h2>
          <p className="text-sm sm:text-base text-gray-600">
            Mã NV: {profile?.employee_code} | {profile?.department}
          </p>
        </div>

        {/* Mobile-Optimized Quick Actions */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6 mb-6 sm:mb-8">
          <Card className="hover:shadow-lg transition-shadow cursor-pointer">
            <Link to="/attendance">
              <CardHeader className="flex flex-row items-center space-y-0 pb-3 sm:pb-2">
                <div className="flex items-center space-x-3">
                  <QrCode className="w-8 h-8 sm:w-6 sm:h-6 text-blue-600" />
                  <CardTitle className="text-lg sm:text-lg font-medium">Chấm công</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                <CardDescription className="text-sm">
                  Quét mã QR để chấm công vào/ra
                </CardDescription>
              </CardContent>
            </Link>
          </Card>

          <Card className="hover:shadow-lg transition-shadow cursor-pointer">
            <Link to="/leave-request">
              <CardHeader className="flex flex-row items-center space-y-0 pb-3 sm:pb-2">
                <div className="flex items-center space-x-3">
                  <Calendar className="w-8 h-8 sm:w-6 sm:h-6 text-green-600" />
                  <CardTitle className="text-lg sm:text-lg font-medium">Xin nghỉ</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                <CardDescription className="text-sm">
                  Gửi yêu cầu xin nghỉ phép
                </CardDescription>
              </CardContent>
            </Link>
          </Card>
        </div>

        {/* Mobile-Optimized Recent Activity */}
        <div className="grid grid-cols-1 gap-4 sm:gap-6">
          {/* Today's Attendance */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2 text-base sm:text-lg">
                <Clock className="w-5 h-5" />
                <span>Chấm công hôm nay</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {todayAttendance.length === 0 ? (
                <p className="text-gray-500 text-center py-4 text-sm">
                  Chưa có dữ liệu chấm công hôm nay
                </p>
              ) : (
                <div className="space-y-3">
                  {todayAttendance.map((attendance, index) => (
                    <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div className="flex items-center space-x-3">
                        {attendance.type === 'check-in' ? (
                          <CheckCircle className="w-5 h-5 text-green-600" />
                        ) : (
                          <XCircle className="w-5 h-5 text-red-600" />
                        )}
                        <span className="font-medium text-sm sm:text-base">
                          {attendance.type === 'check-in' ? 'Vào làm' : 'Tan làm'}
                        </span>
                      </div>
                      <span className="text-sm text-gray-600">
                        {formatTime(attendance.timestamp)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Recent Leave Requests */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2 text-base sm:text-lg">
                <FileText className="w-5 h-5" />
                <span>Yêu cầu xin nghỉ gần đây</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {leaveRequests.length === 0 ? (
                <p className="text-gray-500 text-center py-4 text-sm">
                  Chưa có yêu cầu xin nghỉ nào
                </p>
              ) : (
                <div className="space-y-3">
                  {leaveRequests.map((request) => (
                    <div key={request.id} className="p-3 bg-gray-50 rounded-lg">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-medium text-sm sm:text-base">{request.leave_type}</span>
                        {getStatusBadge(request.status)}
                      </div>
                      <div className="text-xs sm:text-sm text-gray-600">
                        <p>{formatDate(request.start_date)} - {formatDate(request.end_date)}</p>
                        <p className="truncate">{request.reason}</p>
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

