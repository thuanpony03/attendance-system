import React, { useState, useRef, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Camera, Square, CheckCircle, AlertCircle, ArrowLeft } from 'lucide-react'
import { BrowserMultiFormatReader } from '@zxing/library'
import { validateCompanyQR } from '../lib/api'

const AttendanceScanner = () => {
  const [scanning, setScanning] = useState(false)
  const [attendanceType, setAttendanceType] = useState('check-in')
  const [result, setResult] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)
  const videoRef = useRef(null)
  const codeReader = useRef(null)

  useEffect(() => {
    codeReader.current = new BrowserMultiFormatReader()
    
    return () => {
      stopScanning()
    }
  }, [])

  const startScanning = async () => {
    setScanning(true)
    setError('')
    setSuccess('')
    setResult('')

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: 'environment' } // Sử dụng camera sau
      })
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        
        codeReader.current.decodeFromVideoDevice(null, videoRef.current, (result, err) => {
          if (result) {
            setResult(result.getText())
            handleQRResult(result.getText())
            stopScanning()
          }
        })
      }
    } catch (err) {
      setError('Không thể truy cập camera: ' + err.message)
      setScanning(false)
    }
  }

  const stopScanning = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const tracks = videoRef.current.srcObject.getTracks()
      tracks.forEach(track => track.stop())
      videoRef.current.srcObject = null
    }
    
    if (codeReader.current) {
      codeReader.current.reset()
    }
    
    setScanning(false)
  }

  const handleQRResult = async (qrData) => {
    setLoading(true)
    setError('')
    setSuccess('')

    try {
      console.log('Bắt đầu xử lý QR:', qrData)
      
      // Lấy vị trí GPS
      console.log('Đang lấy vị trí GPS...')
      const position = await getCurrentPosition()
      console.log('Vị trí GPS:', position.coords.latitude, position.coords.longitude)
      
      // Validate QR code với backend
      console.log('Gọi API validateCompanyQR...')
      const response = await validateCompanyQR(
        qrData, 
        position.coords.latitude, 
        position.coords.longitude,
        attendanceType
      )
      console.log('Response từ API:', response)
      
      setSuccess(`${response.message}. Khoảng cách: ${response.distance?.toFixed(0)}m`)
      
      // Reset form sau 3 giây
      setTimeout(() => {
        setResult('')
        setSuccess('')
      }, 3000)
      
    } catch (err) {
      console.error('Lỗi khi xử lý QR:', err)
      setError(err.response?.data?.error || err.message)
    } finally {
      setLoading(false)
    }
  }

  const getCurrentPosition = () => {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Trình duyệt không hỗ trợ GPS'))
        return
      }

      navigator.geolocation.getCurrentPosition(
        resolve,
        (error) => {
          reject(new Error('Không thể lấy vị trí GPS: ' + error.message))
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 60000
        }
      )
    })
  }

  const handleManualInput = () => {
    const qrData = prompt('Nhập mã QR thủ công:')
    if (qrData) {
      setResult(qrData)
      handleQRResult(qrData)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Mobile-Optimized Header */}
      <header className="bg-white shadow-sm border-b sticky top-0 z-10">
        <div className="px-3 sm:px-6">
          <div className="flex items-center space-x-3 h-14 sm:h-16">
            <Link to="/">
              <Button variant="outline" size="sm" className="flex items-center space-x-2 px-2 sm:px-3">
                <ArrowLeft className="w-4 h-4" />
                <span className="hidden sm:inline">Về trang chủ</span>
                <span className="sm:hidden">Về</span>
              </Button>
            </Link>
            <h1 className="text-lg sm:text-2xl font-bold">Chấm Công QR</h1>
          </div>
        </div>
      </header>
      
      {/* Mobile-Optimized Main Content */}
      <main className="px-3 sm:px-6 py-4 sm:py-6">
        <p className="text-gray-600 mb-4 sm:mb-6 text-sm sm:text-base">
          Quét mã QR công ty để chấm công vào/ra làm
        </p>

        {error && (
          <Alert className="mb-4 border-red-200 bg-red-50">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription className="text-red-800 text-sm">{error}</AlertDescription>
          </Alert>
        )}

        {success && (
          <Alert className="mb-4 border-green-200 bg-green-50">
            <CheckCircle className="h-4 w-4" />
            <AlertDescription className="text-green-800 text-sm">{success}</AlertDescription>
          </Alert>
        )}

        <div className="grid grid-cols-1 gap-4 sm:gap-6">
          {/* Mobile-Optimized Scanner */}
          <Card>
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-2 text-lg sm:text-xl">
                <Camera className="h-5 w-5" />
                Quét QR Code
              </CardTitle>
              <CardDescription className="text-sm">
                Sử dụng camera để quét mã QR công ty
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {/* Attendance Type Selection */}
                <div>
                  <label className="block text-sm font-medium mb-2">
                    Loại chấm công
                  </label>
                  <Select value={attendanceType} onValueChange={setAttendanceType}>
                    <SelectTrigger className="h-12 sm:h-10 text-base">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                    <SelectItem value="check-in">Vào làm</SelectItem>
                    <SelectItem value="check-out">Tan làm</SelectItem>
                  </SelectContent>
                </Select>
              </div>

                {/* Mobile-Optimized Camera View */}
                <div className="relative">
                  <video
                    ref={videoRef}
                    className={`w-full rounded-lg border ${scanning ? 'block' : 'hidden'}`}
                    autoPlay
                    playsInline
                    style={{ maxHeight: '300px', objectFit: 'cover' }}
                  />
                  
                  {!scanning && (
                    <div className="aspect-video bg-gray-100 rounded-lg border-2 border-dashed border-gray-300 flex items-center justify-center min-h-[200px]">
                      <div className="text-center">
                        <Camera className="h-8 w-8 sm:h-12 sm:w-12 mx-auto text-gray-400 mb-2" />
                        <p className="text-gray-500 text-sm sm:text-base">Camera chưa được bật</p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Mobile-Optimized Controls */}
                <div className="flex flex-col sm:flex-row gap-3 sm:gap-2">
                  {!scanning ? (
                    <Button 
                      onClick={startScanning}
                      className="flex-1 flex items-center justify-center gap-2 h-12 sm:h-10 text-base sm:text-sm"
                      disabled={loading}
                    >
                      <Camera className="h-5 w-5 sm:h-4 sm:w-4" />
                      Bắt đầu quét
                    </Button>
                  ) : (
                    <Button 
                      onClick={stopScanning}
                      variant="outline"
                      className="flex-1 flex items-center justify-center gap-2 h-12 sm:h-10 text-base sm:text-sm"
                    >
                      <Square className="h-5 w-5 sm:h-4 sm:w-4" />
                      Dừng quét
                    </Button>
                  )}
                  
                  <Button 
                    onClick={handleManualInput}
                    variant="outline"
                    disabled={loading}
                    className="h-12 sm:h-10 text-base sm:text-sm px-4 sm:px-3"
                  >
                    <span className="sm:hidden">Nhập mã</span>
                    <span className="hidden sm:inline">Nhập thủ công</span>
                  </Button>
                </div>

                {/* Mobile-Optimized Result Display */}
                {result && (
                  <div className="p-3 bg-blue-50 rounded-lg">
                    <p className="text-sm font-medium text-blue-800">Mã QR đã quét:</p>
                    <p className="text-xs sm:text-sm text-blue-600 font-mono break-all">{result}</p>
                    {loading && (
                      <p className="text-sm text-blue-600 mt-2">
                        Đang xử lý chấm công...
                      </p>
                    )}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Mobile-Optimized Instructions */}
          <Card>
            <CardHeader className="pb-4">
              <CardTitle className="text-lg sm:text-xl">Hướng Dẫn Chấm Công</CardTitle>
              <CardDescription className="text-sm">
                Các bước để chấm công thành công
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3 sm:space-y-4">
                <div className="flex items-start gap-3">
                  <div className="w-7 h-7 sm:w-6 sm:h-6 bg-blue-500 text-white rounded-full flex items-center justify-center text-sm font-bold shrink-0">
                    1
                  </div>
                  <div>
                    <h4 className="font-semibold text-sm">Chọn loại chấm công</h4>
                    <p className="text-xs sm:text-sm text-gray-600">
                      Chọn "Vào làm" khi đến công ty, "Tan làm" khi về
                    </p>
                  </div>
                </div>
                
                <div className="flex items-start gap-3">
                  <div className="w-7 h-7 sm:w-6 sm:h-6 bg-blue-500 text-white rounded-full flex items-center justify-center text-sm font-bold shrink-0">
                    2
                  </div>
                  <div>
                    <h4 className="font-semibold text-sm">Bật camera</h4>
                    <p className="text-xs sm:text-sm text-gray-600">
                      Nhấn "Bắt đầu quét" và cho phép truy cập camera
                    </p>
                  </div>
                </div>
                
                <div className="flex items-start gap-3">
                  <div className="w-7 h-7 sm:w-6 sm:h-6 bg-blue-500 text-white rounded-full flex items-center justify-center text-sm font-bold shrink-0">
                    3
                  </div>
                  <div>
                    <h4 className="font-semibold text-sm">Quét QR code</h4>
                    <p className="text-xs sm:text-sm text-gray-600">
                      Hướng camera vào mã QR công ty đã dán tại văn phòng
                    </p>
                  </div>
                </div>
                
                <div className="flex items-start gap-3">
                  <div className="w-7 h-7 sm:w-6 sm:h-6 bg-blue-500 text-white rounded-full flex items-center justify-center text-sm font-bold shrink-0">
                    4
                  </div>
                  <div>
                    <h4 className="font-semibold text-sm">Xác nhận vị trí</h4>
                    <p className="text-xs sm:text-sm text-gray-600">
                      Hệ thống sẽ kiểm tra bạn có đang ở công ty không (GPS)
                    </p>
                  </div>
                </div>
                
                <div className="bg-yellow-50 p-3 rounded-lg">
                  <h4 className="font-semibold text-sm mb-1 text-yellow-800">Lưu ý:</h4>
                  <ul className="text-xs sm:text-sm text-yellow-700 space-y-1">
                    <li>• Đảm bảo bạn đang ở trong bán kính 100m từ công ty</li>
                    <li>• Bật GPS và cho phép truy cập vị trí</li>
                    <li>• Đảm bảo có ánh sáng đủ để camera quét QR</li>
                    <li>• Nếu không quét được, có thể nhập mã thủ công</li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  )
}

export default AttendanceScanner

