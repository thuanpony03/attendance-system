import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Label } from '@/components/ui/label'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Loader2, User, Shield } from 'lucide-react'
import { loginEmployee, loginHR } from '../lib/api'
import { setAuthToken, setUserType, setUserProfile } from '../lib/auth'

export default function Login({ onLogin }) {
  const [employeeForm, setEmployeeForm] = useState({
    employeeCode: '',
    password: ''
  })
  const [hrForm, setHrForm] = useState({
    username: '',
    password: ''
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleEmployeeLogin = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      const response = await loginEmployee(employeeForm.employeeCode, employeeForm.password)
      
      // Store auth data
      setAuthToken(response.access_token)
      setUserType('employee')
      setUserProfile(response.employee)
      
      // Call parent callback
      onLogin(response.access_token, 'employee')
    } catch (err) {
      setError(err.response?.data?.error || 'Đăng nhập thất bại')
    } finally {
      setLoading(false)
    }
  }

  const handleHRLogin = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      const response = await loginHR(hrForm.username, hrForm.password)
      
      // Store auth data
      setAuthToken(response.access_token)
      setUserType('hr')
      setUserProfile(response.hr_user)
      
      // Call parent callback
      onLogin(response.access_token, 'hr')
    } catch (err) {
      setError(err.response?.data?.error || 'Đăng nhập thất bại')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold text-gray-900">
            Hệ thống chấm công
          </CardTitle>
          <CardDescription>
            Đăng nhập để sử dụng hệ thống
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="employee" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="employee" className="flex items-center gap-2">
                <User className="w-4 h-4" />
                Nhân viên
              </TabsTrigger>
              <TabsTrigger value="hr" className="flex items-center gap-2">
                <Shield className="w-4 h-4" />
                HR
              </TabsTrigger>
            </TabsList>
            
            {error && (
              <Alert className="mt-4 border-red-200 bg-red-50">
                <AlertDescription className="text-red-800">
                  {error}
                </AlertDescription>
              </Alert>
            )}

            <TabsContent value="employee">
              <form onSubmit={handleEmployeeLogin} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="employeeCode">Mã nhân viên</Label>
                  <Input
                    id="employeeCode"
                    type="text"
                    placeholder="Nhập mã nhân viên"
                    value={employeeForm.employeeCode}
                    onChange={(e) => setEmployeeForm(prev => ({
                      ...prev,
                      employeeCode: e.target.value
                    }))}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="employeePassword">Mật khẩu</Label>
                  <Input
                    id="employeePassword"
                    type="password"
                    placeholder="Nhập mật khẩu"
                    value={employeeForm.password}
                    onChange={(e) => setEmployeeForm(prev => ({
                      ...prev,
                      password: e.target.value
                    }))}
                    required
                  />
                </div>
                <Button 
                  type="submit" 
                  className="w-full" 
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Đang đăng nhập...
                    </>
                  ) : (
                    'Đăng nhập'
                  )}
                </Button>
              </form>
            </TabsContent>

            <TabsContent value="hr">
              <form onSubmit={handleHRLogin} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="hrUsername">Tên đăng nhập</Label>
                  <Input
                    id="hrUsername"
                    type="text"
                    placeholder="Nhập tên đăng nhập"
                    value={hrForm.username}
                    onChange={(e) => setHrForm(prev => ({
                      ...prev,
                      username: e.target.value
                    }))}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="hrPassword">Mật khẩu</Label>
                  <Input
                    id="hrPassword"
                    type="password"
                    placeholder="Nhập mật khẩu"
                    value={hrForm.password}
                    onChange={(e) => setHrForm(prev => ({
                      ...prev,
                      password: e.target.value
                    }))}
                    required
                  />
                </div>
                <Button 
                  type="submit" 
                  className="w-full" 
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Đang đăng nhập...
                    </>
                  ) : (
                    'Đăng nhập'
                  )}
                </Button>
              </form>
            </TabsContent>
          </Tabs>

          <div className="mt-6 text-center text-sm text-gray-600">
            <p className="mb-2">Tài khoản demo:</p>
            <p><strong>Nhân viên:</strong> NV001 / 123456</p>
            <p><strong>HR:</strong> admin / admin123</p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

