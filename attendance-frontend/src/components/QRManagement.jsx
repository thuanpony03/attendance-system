import React, { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { QrCode, Download, RefreshCw, User } from 'lucide-react'
import { getAllQRCodes, generateQRCode, getEmployeeQRCode } from '../lib/api'

const QRManagement = () => {
  const [qrCodes, setQrCodes] = useState([])
  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState({})
  const [selectedQR, setSelectedQR] = useState(null)

  useEffect(() => {
    loadQRCodes()
  }, [])

  const loadQRCodes = async () => {
    try {
      setLoading(true)
      const response = await getAllQRCodes()
      setQrCodes(response.qr_codes)
    } catch (error) {
      console.error('Lỗi khi tải danh sách QR codes:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleGenerateQR = async (employeeId) => {
    try {
      setGenerating(prev => ({ ...prev, [employeeId]: true }))
      await generateQRCode(employeeId)
      await loadQRCodes() // Reload list
    } catch (error) {
      console.error('Lỗi khi tạo QR code:', error)
      alert('Lỗi khi tạo QR code: ' + error.message)
    } finally {
      setGenerating(prev => ({ ...prev, [employeeId]: false }))
    }
  }

  const handleViewQR = async (employeeId) => {
    try {
      const response = await getEmployeeQRCode(employeeId)
      setSelectedQR(response)
    } catch (error) {
      console.error('Lỗi khi xem QR code:', error)
      alert('Lỗi khi xem QR code: ' + error.message)
    }
  }

  const handleDownloadQR = (qrImage, employeeCode) => {
    const link = document.createElement('a')
    link.href = qrImage
    link.download = `QR_${employeeCode}.png`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <RefreshCw className="h-6 w-6 animate-spin mr-2" />
        <span>Đang tải danh sách QR codes...</span>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Quản lý QR Codes</h2>
          <p className="text-gray-600">Tạo và quản lý QR codes cho nhân viên</p>
        </div>
        <Button onClick={loadQRCodes} variant="outline">
          <RefreshCw className="h-4 w-4 mr-2" />
          Làm mới
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {qrCodes.map((employee) => (
          <Card key={employee.employee_id} className="hover:shadow-md transition-shadow">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <User className="h-5 w-5 text-blue-600" />
                  <div>
                    <CardTitle className="text-lg">{employee.full_name}</CardTitle>
                    <CardDescription>{employee.employee_code}</CardDescription>
                  </div>
                </div>
                <Badge variant={employee.has_qr_code ? "default" : "secondary"}>
                  {employee.has_qr_code ? "Có QR" : "Chưa có"}
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <p className="text-sm text-gray-600">
                  <strong>Phòng ban:</strong> {employee.department}
                </p>
                {employee.qr_code_data && (
                  <p className="text-xs text-gray-500 font-mono bg-gray-100 p-2 rounded">
                    {employee.qr_code_data}
                  </p>
                )}
                <div className="flex space-x-2 pt-2">
                  {employee.has_qr_code ? (
                    <>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleViewQR(employee.employee_id)}
                        className="flex-1"
                      >
                        <QrCode className="h-4 w-4 mr-1" />
                        Xem
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => handleGenerateQR(employee.employee_id)}
                        disabled={generating[employee.employee_id]}
                        className="flex-1"
                      >
                        {generating[employee.employee_id] ? (
                          <RefreshCw className="h-4 w-4 mr-1 animate-spin" />
                        ) : (
                          <RefreshCw className="h-4 w-4 mr-1" />
                        )}
                        Tạo lại
                      </Button>
                    </>
                  ) : (
                    <Button
                      size="sm"
                      onClick={() => handleGenerateQR(employee.employee_id)}
                      disabled={generating[employee.employee_id]}
                      className="w-full"
                    >
                      {generating[employee.employee_id] ? (
                        <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                      ) : (
                        <QrCode className="h-4 w-4 mr-2" />
                      )}
                      Tạo QR Code
                    </Button>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* QR Code Modal */}
      {selectedQR && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <div className="text-center space-y-4">
              <h3 className="text-lg font-semibold">
                QR Code - {selectedQR.employee.full_name}
              </h3>
              <div className="flex justify-center">
                <img
                  src={selectedQR.qr_image}
                  alt="QR Code"
                  className="w-64 h-64 border rounded-lg"
                />
              </div>
              <p className="text-sm text-gray-600">
                Mã nhân viên: {selectedQR.employee.employee_code}
              </p>
              <p className="text-xs text-gray-500 font-mono bg-gray-100 p-2 rounded">
                {selectedQR.qr_data}
              </p>
              <div className="flex space-x-2">
                <Button
                  onClick={() => handleDownloadQR(selectedQR.qr_image, selectedQR.employee.employee_code)}
                  className="flex-1"
                >
                  <Download className="h-4 w-4 mr-2" />
                  Tải xuống
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setSelectedQR(null)}
                  className="flex-1"
                >
                  Đóng
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default QRManagement

