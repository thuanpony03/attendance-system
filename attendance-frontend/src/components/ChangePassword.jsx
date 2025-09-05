import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { 
  Key,
  Loader2,
  CheckCircle,
  AlertCircle,
  Eye,
  EyeOff
} from 'lucide-react'
import { changePassword } from '../lib/api'

export default function ChangePassword() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [showDialog, setShowDialog] = useState(false)
  const [showPasswords, setShowPasswords] = useState({
    old: false,
    new: false,
    confirm: false
  })
  
  const [formData, setFormData] = useState({
    old_password: '',
    new_password: '',
    confirm_password: ''
  })

  const togglePasswordVisibility = (field) => {
    setShowPasswords(prev => ({
      ...prev,
      [field]: !prev[field]
    }))
  }

  const handleSubmit = async () => {
    setError('')
    setSuccess('')
    
    // Validation
    if (!formData.old_password || !formData.new_password || !formData.confirm_password) {
      setError('Vui lòng điền đầy đủ thông tin')
      return
    }
    
    if (formData.new_password !== formData.confirm_password) {
      setError('Mật khẩu mới và xác nhận mật khẩu không khớp')
      return
    }
    
    if (formData.new_password.length < 6) {
      setError('Mật khẩu mới phải có ít nhất 6 ký tự')
      return
    }
    
    if (formData.old_password === formData.new_password) {
      setError('Mật khẩu mới phải khác mật khẩu cũ')
      return
    }
    
    setLoading(true)
    
    try {
      await changePassword({
        old_password: formData.old_password,
        new_password: formData.new_password
      })
      
      setSuccess('Đổi mật khẩu thành công!')
      setFormData({
        old_password: '',
        new_password: '',
        confirm_password: ''
      })
      
      // Close dialog after 2 seconds
      setTimeout(() => {
        setShowDialog(false)
        setSuccess('')
      }, 2000)
      
    } catch (err) {
      setError(err.response?.data?.error || 'Có lỗi xảy ra khi đổi mật khẩu')
    } finally {
      setLoading(false)
    }
  }

  const handleDialogChange = (open) => {
    setShowDialog(open)
    if (!open) {
      // Reset form when closing
      setFormData({
        old_password: '',
        new_password: '',
        confirm_password: ''
      })
      setError('')
      setSuccess('')
      setShowPasswords({
        old: false,
        new: false,
        confirm: false
      })
    }
  }

  return (
    <Dialog open={showDialog} onOpenChange={handleDialogChange}>
      <DialogTrigger asChild>
        <Button variant="outline" className="flex items-center space-x-2">
          <Key className="w-4 h-4" />
          <span>Đổi mật khẩu</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <Key className="w-5 h-5" />
            <span>Đổi mật khẩu</span>
          </DialogTitle>
          <DialogDescription>
            Thay đổi mật khẩu của bạn. Vui lòng nhập mật khẩu cũ và mật khẩu mới.
          </DialogDescription>
        </DialogHeader>
        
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
        
        <div className="grid gap-4 py-4">
          {/* Old Password */}
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="old_password" className="text-right">
              Mật khẩu cũ *
            </Label>
            <div className="col-span-3 relative">
              <Input
                id="old_password"
                type={showPasswords.old ? "text" : "password"}
                value={formData.old_password}
                onChange={(e) => setFormData(prev => ({ ...prev, old_password: e.target.value }))}
                placeholder="Nhập mật khẩu hiện tại"
                className="pr-10"
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                onClick={() => togglePasswordVisibility('old')}
              >
                {showPasswords.old ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </Button>
            </div>
          </div>
          
          {/* New Password */}
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="new_password" className="text-right">
              Mật khẩu mới *
            </Label>
            <div className="col-span-3 relative">
              <Input
                id="new_password"
                type={showPasswords.new ? "text" : "password"}
                value={formData.new_password}
                onChange={(e) => setFormData(prev => ({ ...prev, new_password: e.target.value }))}
                placeholder="Ít nhất 6 ký tự"
                className="pr-10"
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                onClick={() => togglePasswordVisibility('new')}
              >
                {showPasswords.new ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </Button>
            </div>
          </div>
          
          {/* Confirm Password */}
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="confirm_password" className="text-right">
              Xác nhận *
            </Label>
            <div className="col-span-3 relative">
              <Input
                id="confirm_password"
                type={showPasswords.confirm ? "text" : "password"}
                value={formData.confirm_password}
                onChange={(e) => setFormData(prev => ({ ...prev, confirm_password: e.target.value }))}
                placeholder="Nhập lại mật khẩu mới"
                className="pr-10"
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                onClick={() => togglePasswordVisibility('confirm')}
              >
                {showPasswords.confirm ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </Button>
            </div>
          </div>
        </div>
        
        <DialogFooter>
          <Button variant="outline" onClick={() => setShowDialog(false)}>
            Hủy
          </Button>
          <Button onClick={handleSubmit} disabled={loading}>
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Đang đổi...
              </>
            ) : (
              'Đổi mật khẩu'
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
