import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { 
  ArrowLeft, 
  BarChart3, 
  Download, 
  Calendar,
  Clock,
  FileText,
  Loader2,
  AlertCircle,
  CheckCircle,
  XCircle
} from 'lucide-react'
import { getAttendanceReport, getLeaveReport, exportAttendanceReport, exportLeaveReport, exportAttendanceExcel } from '../lib/api'

export default function Reports() {
  const navigate = useNavigate()
  
  const [attendanceData, setAttendanceData] = useState([])
  const [leaveData, setLeaveData] = useState([])
  const [loading, setLoading] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  
  const [filters, setFilters] = useState({
    startDate: '',
    endDate: '',
    department: '',
    employeeId: ''
  })

  useEffect(() => {
    // Set default date range (last 7 days)
    const today = new Date()
    const lastWeek = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000)
    
    setFilters({
      startDate: lastWeek.toISOString().split('T')[0],
      endDate: today.toISOString().split('T')[0],
      department: '',
      employeeId: ''
    })
  }, [])

  const loadAttendanceReport = async () => {
    setLoading(true)
    setError('')
    
    try {
      const response = await getAttendanceReport(filters)
      setAttendanceData(response.report_data || [])
    } catch (err) {
      setError('Lỗi khi tải báo cáo chấm công')
      console.error('Error loading attendance report:', err)
    } finally {
      setLoading(false)
    }
  }

  const loadLeaveReport = async () => {
    setLoading(true)
    setError('')
    
    try {
      const response = await getLeaveReport(filters)
      setLeaveData(response.report_data || [])
    } catch (err) {
      setError('Lỗi khi tải báo cáo xin nghỉ')
      console.error('Error loading leave report:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleExportAttendance = async () => {
    setExporting(true)
    setError('')
    setSuccess('')
    
    try {
      const blob = await exportAttendanceReport(filters)
      
      // Create download link
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `attendance_report_${new Date().toISOString().split('T')[0]}.csv`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      window.URL.revokeObjectURL(url)
      
      setSuccess('Xuất báo cáo chấm công thành công!')
    } catch (err) {
      setError('Lỗi khi xuất báo cáo chấm công')
      console.error('Error exporting attendance report:', err)
    } finally {
      setExporting(false)
    }
  }

  const handleExportLeave = async () => {
    setExporting(true)
    setError('')
    setSuccess('')
    
    try {
      const blob = await exportLeaveReport(filters)
      
      // Create download link
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `leave_report_${new Date().toISOString().split('T')[0]}.csv`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      window.URL.revokeObjectURL(url)
      
      setSuccess('Xuất báo cáo xin nghỉ thành công!')
    } catch (err) {
      setError('Lỗi khi xuất báo cáo xin nghỉ')
      console.error('Error exporting leave report:', err)
    } finally {
      setExporting(false)
    }
  }

  const handleExportExcel = async (exportType = 'daily', page = 1) => {
    setExporting(true)
    setError('')
    setSuccess('')
    
    try {
      const result = await exportAttendanceExcel({
        start_date: filters.startDate,
        end_date: filters.endDate,
        department: filters.department,
        employee_id: filters.employeeId,
        type: exportType,
        page: page,
        per_page: 500
      })
      
      setSuccess(`Đã xuất file Excel thành công: ${result.filename}`)
    } catch (err) {
      setError('Lỗi khi xuất báo cáo Excel')
      console.error('Error exporting Excel report:', err)
    } finally {
      setExporting(false)
    }
  }

  const formatDateTime = (dateString) => {
    return new Date(dateString).toLocaleString('vi-VN')
  }

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('vi-VN')
  }

  const getStatusBadge = (status) => {
    switch (status) {
      case 'pending':
        return <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">Chờ duyệt</span>
      case 'approved':
        return <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">Đã duyệt</span>
      case 'rejected':
        return <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">Từ chối</span>
      default:
        return <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800">{status}</span>
    }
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
              Báo cáo
            </h1>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <BarChart3 className="w-6 h-6" />
              <span>Báo cáo và thống kê</span>
            </CardTitle>
            <CardDescription>
              Xem và xuất báo cáo chấm công, xin nghỉ của nhân viên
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
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6 p-4 bg-gray-50 rounded-lg">
              <div className="space-y-2">
                <Label htmlFor="startDate">Từ ngày</Label>
                <Input
                  id="startDate"
                  type="date"
                  value={filters.startDate}
                  onChange={(e) => setFilters(prev => ({ ...prev, startDate: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="endDate">Đến ngày</Label>
                <Input
                  id="endDate"
                  type="date"
                  value={filters.endDate}
                  onChange={(e) => setFilters(prev => ({ ...prev, endDate: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="department">Phòng ban</Label>
                <Input
                  id="department"
                  placeholder="Nhập tên phòng ban"
                  value={filters.department}
                  onChange={(e) => setFilters(prev => ({ ...prev, department: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="employeeId">ID nhân viên</Label>
                <Input
                  id="employeeId"
                  placeholder="Nhập ID nhân viên"
                  value={filters.employeeId}
                  onChange={(e) => setFilters(prev => ({ ...prev, employeeId: e.target.value }))}
                />
              </div>
            </div>

            {/* Reports Tabs */}
            <Tabs defaultValue="attendance" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="attendance" className="flex items-center space-x-2">
                  <Clock className="w-4 h-4" />
                  <span>Báo cáo chấm công</span>
                </TabsTrigger>
                <TabsTrigger value="leave" className="flex items-center space-x-2">
                  <Calendar className="w-4 h-4" />
                  <span>Báo cáo xin nghỉ</span>
                </TabsTrigger>
              </TabsList>

              {/* Attendance Report */}
              <TabsContent value="attendance" className="space-y-4">
                <div className="flex justify-between items-center">
                  <h3 className="text-lg font-semibold">Báo cáo chấm công</h3>
                  <div className="space-x-2">
                    <Button onClick={loadAttendanceReport} disabled={loading}>
                      {loading ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Đang tải...
                        </>
                      ) : (
                        'Tải báo cáo'
                      )}
                    </Button>
                    <Button 
                      onClick={handleExportAttendance} 
                      disabled={exporting || attendanceData.length === 0}
                      variant="outline"
                    >
                      {exporting ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Đang xuất...
                        </>
                      ) : (
                        <>
                          <Download className="mr-2 h-4 w-4" />
                          Xuất CSV
                        </>
                      )}
                    </Button>
                    <Button 
                      onClick={() => handleExportExcel('daily')} 
                      disabled={exporting}
                      variant="outline"
                      className="bg-green-50 hover:bg-green-100 text-green-700 border-green-200"
                    >
                      {exporting ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Đang xuất...
                        </>
                      ) : (
                        <>
                          <FileText className="mr-2 h-4 w-4" />
                          Xuất Excel (Ngày)
                        </>
                      )}
                    </Button>
                    <Button 
                      onClick={() => handleExportExcel('monthly')} 
                      disabled={exporting}
                      variant="outline"
                      className="bg-blue-50 hover:bg-blue-100 text-blue-700 border-blue-200"
                    >
                      {exporting ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Đang xuất...
                        </>
                      ) : (
                        <>
                          <FileText className="mr-2 h-4 w-4" />
                          Xuất Excel (Tháng)
                        </>
                      )}
                    </Button>
                  </div>
                </div>

                {attendanceData.length === 0 ? (
                  <p className="text-gray-500 text-center py-8">
                    Chưa có dữ liệu báo cáo. Vui lòng nhấn "Tải báo cáo" để xem dữ liệu.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Nhân viên
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Phòng ban
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Thời gian
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Loại
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Vị trí
                          </th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {attendanceData.map((item, index) => (
                          <tr key={index}>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div>
                                <div className="text-sm font-medium text-gray-900">
                                  {item.employee.full_name}
                                </div>
                                <div className="text-sm text-gray-500">
                                  {item.employee.employee_code}
                                </div>
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                              {item.employee.department}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                              {formatDateTime(item.attendance.timestamp)}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="flex items-center">
                                {item.attendance.type === 'check-in' ? (
                                  <>
                                    <CheckCircle className="w-4 h-4 text-green-600 mr-2" />
                                    <span className="text-green-600">Vào làm</span>
                                  </>
                                ) : (
                                  <>
                                    <XCircle className="w-4 h-4 text-red-600 mr-2" />
                                    <span className="text-red-600">Tan làm</span>
                                  </>
                                )}
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                              {item.attendance.latitude.toFixed(6)}, {item.attendance.longitude.toFixed(6)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </TabsContent>

              {/* Leave Report */}
              <TabsContent value="leave" className="space-y-4">
                <div className="flex justify-between items-center">
                  <h3 className="text-lg font-semibold">Báo cáo xin nghỉ</h3>
                  <div className="space-x-2">
                    <Button onClick={loadLeaveReport} disabled={loading}>
                      {loading ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Đang tải...
                        </>
                      ) : (
                        'Tải báo cáo'
                      )}
                    </Button>
                    <Button 
                      onClick={handleExportLeave} 
                      disabled={exporting || leaveData.length === 0}
                      variant="outline"
                    >
                      {exporting ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Đang xuất...
                        </>
                      ) : (
                        <>
                          <Download className="mr-2 h-4 w-4" />
                          Xuất CSV
                        </>
                      )}
                    </Button>
                  </div>
                </div>

                {leaveData.length === 0 ? (
                  <p className="text-gray-500 text-center py-8">
                    Chưa có dữ liệu báo cáo. Vui lòng nhấn "Tải báo cáo" để xem dữ liệu.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Nhân viên
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Loại nghỉ
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Thời gian nghỉ
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Trạng thái
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Lý do
                          </th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {leaveData.map((item, index) => (
                          <tr key={index}>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div>
                                <div className="text-sm font-medium text-gray-900">
                                  {item.employee.full_name}
                                </div>
                                <div className="text-sm text-gray-500">
                                  {item.employee.employee_code}
                                </div>
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                              {item.leave_request.leave_type}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                              {formatDate(item.leave_request.start_date)} - {formatDate(item.leave_request.end_date)}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              {getStatusBadge(item.leave_request.status)}
                            </td>
                            <td className="px-6 py-4 text-sm text-gray-900 max-w-xs truncate">
                              {item.leave_request.reason}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </main>
    </div>
  )
}

