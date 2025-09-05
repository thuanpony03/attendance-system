import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { 
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { 
  Plus, 
  Search, 
  Edit, 
  Trash2, 
  Eye,
  RotateCcw,
  Users,
  Loader2,
  CheckCircle,
  AlertCircle
} from 'lucide-react'
import { getEmployees, createEmployee, updateEmployee, deleteEmployee } from '../lib/api'

export default function EmployeeManagement() {
  const [employees, setEmployees] = useState([])
  const [departments, setDepartments] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  
  // Pagination state
  const [pagination, setPagination] = useState({
    page: 1,
    per_page: 20,
    total: 0,
    pages: 0
  })
  
  // Filter state
  const [filters, setFilters] = useState({
    search: '',
    department: 'all'
  })
  
  // Dialog states
  const [showCreateDialog, setShowCreateDialog] = useState(false)
  const [showEditDialog, setShowEditDialog] = useState(false)
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)
  const [selectedEmployee, setSelectedEmployee] = useState(null)
  
  // Form state
  const [formData, setFormData] = useState({
    employee_code: '',
    full_name: '',
    department: '',
    position: ''
  })

  // Load employees
  const loadEmployees = async () => {
    setLoading(true)
    setError('')
    
    try {
      const response = await getEmployees({
        page: pagination.page,
        per_page: pagination.per_page,
        search: filters.search,
        department: filters.department === 'all' ? '' : filters.department
      })
      
      setEmployees(response.employees || [])
      setPagination(response.pagination || {})
      setDepartments(response.departments || [])
    } catch (err) {
      setError('Lỗi khi tải danh sách nhân viên')
      console.error('Error loading employees:', err)
    } finally {
      setLoading(false)
    }
  }

  // Create employee
  const handleCreateEmployee = async () => {
    if (!formData.full_name || !formData.department || !formData.position) {
      setError('Vui lòng điền đầy đủ thông tin bắt buộc')
      return
    }
    
    setLoading(true)
    setError('')
    
    try {
      const response = await createEmployee(formData)
      setSuccess(`${response.message}`)
      setShowCreateDialog(false)
      setFormData({ employee_code: '', full_name: '', department: '', position: '' })
      loadEmployees()
    } catch (err) {
      setError(err.response?.data?.error || 'Lỗi khi tạo nhân viên')
    } finally {
      setLoading(false)
    }
  }

  // Update employee
  const handleUpdateEmployee = async () => {
    if (!formData.full_name || !formData.department || !formData.position) {
      setError('Vui lòng điền đầy đủ thông tin bắt buộc')
      return
    }
    
    setLoading(true)
    setError('')
    
    try {
      const response = await updateEmployee(selectedEmployee.id, formData)
      setSuccess('Cập nhật nhân viên thành công')
      if (response.new_password) {
        setSuccess(`Cập nhật thành công! Mật khẩu mới: ${response.new_password}`)
      }
      setShowEditDialog(false)
      setSelectedEmployee(null)
      loadEmployees()
    } catch (err) {
      setError(err.response?.data?.error || 'Lỗi khi cập nhật nhân viên')
    } finally {
      setLoading(false)
    }
  }

  // Delete employee
  const handleDeleteEmployee = async () => {
    setLoading(true)
    setError('')
    
    try {
      await deleteEmployee(selectedEmployee.id)
      setSuccess('Xóa nhân viên thành công')
      setShowDeleteDialog(false)
      setSelectedEmployee(null)
      loadEmployees()
    } catch (err) {
      setError(err.response?.data?.error || 'Lỗi khi xóa nhân viên')
    } finally {
      setLoading(false)
    }
  }

  // Reset password
  const handleResetPassword = async (employee) => {
    setLoading(true)
    setError('')
    
    try {
      const response = await updateEmployee(employee.id, { reset_password: true })
      setSuccess(`Reset mật khẩu thành công! Mật khẩu mới: ${response.new_password}`)
    } catch (err) {
      setError(err.response?.data?.error || 'Lỗi khi reset mật khẩu')
    } finally {
      setLoading(false)
    }
  }

  // Handle search
  const handleSearch = () => {
    setPagination(prev => ({ ...prev, page: 1 }))
    loadEmployees()
  }

  // Handle pagination
  const goToPage = (page) => {
    setPagination(prev => ({ ...prev, page }))
  }

  // Open edit dialog
  const openEditDialog = (employee) => {
    setSelectedEmployee(employee)
    setFormData({
      employee_code: employee.employee_code,
      full_name: employee.full_name,
      department: employee.department,
      position: employee.position
    })
    setShowEditDialog(true)
  }

  // Open delete dialog
  const openDeleteDialog = (employee) => {
    setSelectedEmployee(employee)
    setShowDeleteDialog(true)
  }

  useEffect(() => {
    loadEmployees()
  }, [pagination.page])

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Quản lý nhân viên</h1>
          <p className="text-gray-600">Thêm, sửa, xóa thông tin nhân viên</p>
        </div>
        
        <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
          <DialogTrigger asChild>
            <Button className="flex items-center space-x-2">
              <Plus className="w-4 h-4" />
              <span>Thêm nhân viên</span>
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Thêm nhân viên mới</DialogTitle>
              <DialogDescription>
                Điền thông tin nhân viên mới. Mã nhân viên sẽ được tự động tạo nếu không nhập.
              </DialogDescription>
            </DialogHeader>
            
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="employee_code" className="text-right">
                  Mã NV
                </Label>
                <Input
                  id="employee_code"
                  value={formData.employee_code}
                  onChange={(e) => setFormData(prev => ({ ...prev, employee_code: e.target.value }))}
                  className="col-span-3"
                  placeholder="Tự động tạo nếu để trống"
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="full_name" className="text-right">
                  Họ tên *
                </Label>
                <Input
                  id="full_name"
                  value={formData.full_name}
                  onChange={(e) => setFormData(prev => ({ ...prev, full_name: e.target.value }))}
                  className="col-span-3"
                  placeholder="Nhập họ và tên"
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="department" className="text-right">
                  Phòng ban *
                </Label>
                <Input
                  id="department"
                  value={formData.department}
                  onChange={(e) => setFormData(prev => ({ ...prev, department: e.target.value }))}
                  className="col-span-3"
                  placeholder="VD: IT, HR, Sales"
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="position" className="text-right">
                  Chức vụ *
                </Label>
                <Input
                  id="position"
                  value={formData.position}
                  onChange={(e) => setFormData(prev => ({ ...prev, position: e.target.value }))}
                  className="col-span-3"
                  placeholder="VD: Developer, Manager"
                />
              </div>
            </div>
            
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowCreateDialog(false)}>
                Hủy
              </Button>
              <Button onClick={handleCreateEmployee} disabled={loading}>
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Đang tạo...
                  </>
                ) : (
                  'Tạo nhân viên'
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Alerts */}
      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      
      {success && (
        <Alert>
          <CheckCircle className="h-4 w-4" />
          <AlertDescription>{success}</AlertDescription>
        </Alert>
      )}

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Search className="w-5 h-5" />
            <span>Tìm kiếm và lọc</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <Label htmlFor="search">Tìm kiếm theo tên hoặc mã NV</Label>
              <Input
                id="search"
                value={filters.search}
                onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
                placeholder="Nhập tên hoặc mã nhân viên..."
              />
            </div>
            <div>
              <Label htmlFor="department-filter">Phòng ban</Label>
              <Select 
                value={filters.department} 
                onValueChange={(value) => setFilters(prev => ({ ...prev, department: value === 'all' ? '' : value }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Tất cả phòng ban" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tất cả phòng ban</SelectItem>
                  {departments.map(dept => (
                    <SelectItem key={dept} value={dept}>{dept}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-end">
              <Button onClick={handleSearch} disabled={loading}>
                <Search className="w-4 h-4 mr-2" />
                Tìm kiếm
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Employee Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Users className="w-5 h-5" />
              <span>Danh sách nhân viên</span>
            </div>
            <div className="text-sm text-gray-500">
              Trang {pagination.page} / {pagination.pages} - Tổng: {pagination.total} nhân viên
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin" />
            </div>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Mã NV</TableHead>
                    <TableHead>Họ tên</TableHead>
                    <TableHead>Phòng ban</TableHead>
                    <TableHead>Chức vụ</TableHead>
                    <TableHead className="text-center">Thao tác</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {employees.map((employee) => (
                    <TableRow key={employee.id}>
                      <TableCell className="font-medium">{employee.employee_code}</TableCell>
                      <TableCell>{employee.full_name}</TableCell>
                      <TableCell>{employee.department}</TableCell>
                      <TableCell>{employee.position}</TableCell>
                      <TableCell>
                        <div className="flex justify-center space-x-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openEditDialog(employee)}
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleResetPassword(employee)}
                            title="Reset mật khẩu"
                          >
                            <RotateCcw className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openDeleteDialog(employee)}
                            className="text-red-600 hover:text-red-800"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              {/* Pagination */}
              {pagination.pages > 1 && (
                <div className="flex justify-center space-x-2 mt-4">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => goToPage(pagination.page - 1)}
                    disabled={!pagination.has_prev}
                  >
                    Trước
                  </Button>
                  
                  {[...Array(pagination.pages)].map((_, i) => (
                    <Button
                      key={i + 1}
                      variant={pagination.page === i + 1 ? "default" : "outline"}
                      size="sm"
                      onClick={() => goToPage(i + 1)}
                    >
                      {i + 1}
                    </Button>
                  ))}
                  
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => goToPage(pagination.page + 1)}
                    disabled={!pagination.has_next}
                  >
                    Sau
                  </Button>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {/* Edit Dialog */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Chỉnh sửa nhân viên</DialogTitle>
            <DialogDescription>
              Cập nhật thông tin nhân viên {selectedEmployee?.full_name}
            </DialogDescription>
          </DialogHeader>
          
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="edit_employee_code" className="text-right">
                Mã NV
              </Label>
              <Input
                id="edit_employee_code"
                value={formData.employee_code}
                onChange={(e) => setFormData(prev => ({ ...prev, employee_code: e.target.value }))}
                className="col-span-3"
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="edit_full_name" className="text-right">
                Họ tên *
              </Label>
              <Input
                id="edit_full_name"
                value={formData.full_name}
                onChange={(e) => setFormData(prev => ({ ...prev, full_name: e.target.value }))}
                className="col-span-3"
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="edit_department" className="text-right">
                Phòng ban *
              </Label>
              <Input
                id="edit_department"
                value={formData.department}
                onChange={(e) => setFormData(prev => ({ ...prev, department: e.target.value }))}
                className="col-span-3"
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="edit_position" className="text-right">
                Chức vụ *
              </Label>
              <Input
                id="edit_position"
                value={formData.position}
                onChange={(e) => setFormData(prev => ({ ...prev, position: e.target.value }))}
                className="col-span-3"
              />
            </div>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEditDialog(false)}>
              Hủy
            </Button>
            <Button onClick={handleUpdateEmployee} disabled={loading}>
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Đang cập nhật...
                </>
              ) : (
                'Cập nhật'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Dialog */}
      <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Xác nhận xóa nhân viên</DialogTitle>
            <DialogDescription>
              Bạn có chắc chắn muốn xóa nhân viên <strong>{selectedEmployee?.full_name}</strong>?
              Thao tác này không thể hoàn tác.
            </DialogDescription>
          </DialogHeader>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDeleteDialog(false)}>
              Hủy
            </Button>
            <Button variant="destructive" onClick={handleDeleteEmployee} disabled={loading}>
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Đang xóa...
                </>
              ) : (
                'Xóa nhân viên'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
