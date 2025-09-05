import React, { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { QrCode, Download, RefreshCw } from 'lucide-react'
import { generateCompanyQR, downloadCompanyQR, getCompanyQRInfo } from '../lib/api'

const CompanyQRManagement = () => {
  const [qrData, setQrData] = useState(null)
  const [qrImage, setQrImage] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    loadQRInfo()
  }, [])

  const loadQRInfo = async () => {
    try {
      const info = await getCompanyQRInfo()
      setQrData(info.qr_data)
    } catch (err) {
      console.error('Lỗi khi tải thông tin QR:', err)
    }
  }

  const handleGenerateQR = async () => {
    setLoading(true)
    setError('')
    setSuccess('')
    
    try {
      const result = await generateCompanyQR()
      setQrData(result.qr_data)
      setQrImage(result.qr_image)
      setSuccess('QR code công ty đã được tạo thành công!')
    } catch (err) {
      setError('Lỗi khi tạo QR code: ' + (err.response?.data?.error || err.message))
    } finally {
      setLoading(false)
    }
  }

  const handleDownloadQR = async () => {
    setLoading(true)
    setError('')
    
    try {
      const blob = await downloadCompanyQR()
      
      // Tạo URL để download
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = 'company_qr_code.png'
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      window.URL.revokeObjectURL(url)
      
      setSuccess('QR code đã được tải về thành công!')
    } catch (err) {
      setError('Lỗi khi tải QR code: ' + (err.response?.data?.error || err.message))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="container mx-auto p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold">Quản Lý QR Code Công Ty</h1>
        <p className="text-gray-600 mt-2">
          Tạo và quản lý mã QR chung cho toàn bộ công ty
        </p>
      </div>

      {error && (
        <Alert className="mb-4 border-red-200 bg-red-50">
          <AlertDescription className="text-red-800">{error}</AlertDescription>
        </Alert>
      )}

      {success && (
        <Alert className="mb-4 border-green-200 bg-green-50">
          <AlertDescription className="text-green-800">{success}</AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* QR Code Display */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <QrCode className="h-5 w-5" />
              QR Code Công Ty
            </CardTitle>
            <CardDescription>
              Mã QR chung để nhân viên chấm công
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-center">
              {qrImage ? (
                <div className="mb-4">
                  <img 
                    src={qrImage} 
                    alt="Company QR Code" 
                    className="mx-auto border rounded-lg shadow-sm"
                    style={{ maxWidth: '300px', width: '100%' }}
                  />
                  <p className="text-sm text-gray-600 mt-2">
                    Dữ liệu QR: {qrData}
                  </p>
                </div>
              ) : (
                <div className="mb-4 p-8 border-2 border-dashed border-gray-300 rounded-lg">
                  <QrCode className="h-16 w-16 mx-auto text-gray-400 mb-2" />
                  <p className="text-gray-500">Chưa có QR code</p>
                  {qrData && (
                    <p className="text-sm text-gray-600 mt-2">
                      Dữ liệu QR: {qrData}
                    </p>
                  )}
                </div>
              )}
              
              <div className="flex gap-2 justify-center">
                <Button 
                  onClick={handleGenerateQR}
                  disabled={loading}
                  className="flex items-center gap-2"
                >
                  <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                  {qrImage ? 'Tạo lại QR' : 'Tạo QR Code'}
                </Button>
                
                {qrImage && (
                  <Button 
                    onClick={handleDownloadQR}
                    disabled={loading}
                    variant="outline"
                    className="flex items-center gap-2"
                  >
                    <Download className="h-4 w-4" />
                    Tải về
                  </Button>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Instructions */}
        <Card>
          <CardHeader>
            <CardTitle>Hướng Dẫn Sử Dụng</CardTitle>
            <CardDescription>
              Cách triển khai và sử dụng QR code công ty
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <h4 className="font-semibold text-sm mb-2">1. Tạo QR Code</h4>
                <p className="text-sm text-gray-600">
                  Nhấn nút "Tạo QR Code" để sinh mã QR chung cho công ty
                </p>
              </div>
              
              <div>
                <h4 className="font-semibold text-sm mb-2">2. Tải về và In</h4>
                <p className="text-sm text-gray-600">
                  Tải file PNG về máy và in ra giấy với kích thước phù hợp
                </p>
              </div>
              
              <div>
                <h4 className="font-semibold text-sm mb-2">3. Dán tại Công Ty</h4>
                <p className="text-sm text-gray-600">
                  Dán QR code tại các vị trí chấm công (cổng vào, phòng làm việc)
                </p>
              </div>
              
              <div>
                <h4 className="font-semibold text-sm mb-2">4. Hướng Dẫn Nhân Viên</h4>
                <p className="text-sm text-gray-600">
                  Nhân viên đăng nhập vào hệ thống, quét QR code để chấm công
                </p>
              </div>
              
              <div className="bg-blue-50 p-3 rounded-lg">
                <h4 className="font-semibold text-sm mb-1 text-blue-800">Lưu ý:</h4>
                <ul className="text-sm text-blue-700 space-y-1">
                  <li>• Chỉ cần một mã QR duy nhất cho toàn bộ công ty</li>
                  <li>• Nhân viên phải đăng nhập trước khi quét QR</li>
                  <li>• Hệ thống sẽ kiểm tra vị trí GPS khi chấm công</li>
                  <li>• Bán kính cho phép: 100m từ vị trí công ty</li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

export default CompanyQRManagement

