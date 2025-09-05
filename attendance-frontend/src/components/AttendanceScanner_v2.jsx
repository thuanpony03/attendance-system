import React, { useState, useRef, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Camera, Square, CheckCircle, AlertCircle, RotateCcw, Send } from 'lucide-react'
import { BrowserMultiFormatReader } from '@zxing/library'
import { validateCompanyQR, submitAttendanceWithPhoto } from '../lib/api'

const AttendanceScanner = () => {
  const [scanning, setScanning] = useState(false)
  const [attendanceType, setAttendanceType] = useState('check-in')
  const [result, setResult] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)
  const [step, setStep] = useState('scan') // 'scan', 'photo', 'confirm'
  const [qrValidationData, setQrValidationData] = useState(null)
  const [capturedPhoto, setCapturedPhoto] = useState(null)
  const [photoTaking, setPhotoTaking] = useState(false)
  const videoRef = useRef(null)
  const photoVideoRef = useRef(null)
  const canvasRef = useRef(null)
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

  const handleQRResult = async (result) => {
    console.log('Bắt đầu xử lý QR:', result.text)
    
    setLoading(true)
    setError('')
    setSuccess('')

    try {
      let latitude = 0
      let longitude = 0

      // Thử lấy vị trí GPS nhưng không bắt buộc
      setMessage('Đang lấy vị trí GPS...')
      try {
        const position = await getCurrentPosition()
        latitude = position.coords.latitude
        longitude = position.coords.longitude
        console.log('Lấy GPS thành công:', { latitude, longitude })
        setMessage('Đã lấy vị trí GPS! Đang xác thực QR code...')
      } catch (gpsError) {
        console.warn('Không thể lấy GPS, tiếp tục với vị trí mặc định:', gpsError.message)
        setMessage('Không lấy được GPS, đang xác thực QR code...')
        // Sử dụng vị trí mặc định (0,0) khi không có GPS
      }

      // Gọi API xác thực QR
      const response = await validateCompanyQR(result.text, latitude, longitude)
      
      console.log('QR validation response:', response)
      
      if (response.status === 'success') {
        setValidatedQRData({
          qr_code: result.text,
          latitude,
          longitude
        })
        setCurrentStep('capture')
        setSuccess('QR hợp lệ! Vui lòng chụp ảnh xác nhận.')
      }
      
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

      // Timeout tùy chỉnh để đảm bảo không bị treo
      const timeoutId = setTimeout(() => {
        reject(new Error('Timeout: Không thể lấy vị trí GPS trong 5 giây'))
      }, 5000)

      navigator.geolocation.getCurrentPosition(
        (position) => {
          clearTimeout(timeoutId)
          resolve(position)
        },
        (error) => {
          clearTimeout(timeoutId)
          let errorMessage = 'Không thể lấy vị trí GPS: '
          switch(error.code) {
            case error.PERMISSION_DENIED:
              errorMessage += 'Người dùng từ chối cấp quyền truy cập vị trí'
              break
            case error.POSITION_UNAVAILABLE:
              errorMessage += 'Vị trí không khả dụng'
              break
            case error.TIMEOUT:
              errorMessage += 'Timeout khi lấy vị trí'
              break
            default:
              errorMessage += error.message
              break
          }
          reject(new Error(errorMessage))
        },
        {
          enableHighAccuracy: false, // Giảm độ chính xác để tăng tốc độ
          timeout: 4000, // Timeout của navigator
          maximumAge: 300000 // Sử dụng cache trong 5 phút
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

  const startPhotoCapture = async () => {
    setPhotoTaking(true)
    setError('')

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: 'user' } // Sử dụng camera trước để chụp ảnh
      })
      
      if (photoVideoRef.current) {
        photoVideoRef.current.srcObject = stream
      }
    } catch (err) {
      setError('Không thể truy cập camera để chụp ảnh: ' + err.message)
      setPhotoTaking(false)
    }
  }

  const stopPhotoCapture = () => {
    if (photoVideoRef.current && photoVideoRef.current.srcObject) {
      const tracks = photoVideoRef.current.srcObject.getTracks()
      tracks.forEach(track => track.stop())
      photoVideoRef.current.srcObject = null
    }
    setPhotoTaking(false)
  }

  const capturePhoto = () => {
    if (photoVideoRef.current && canvasRef.current) {
      const video = photoVideoRef.current
      const canvas = canvasRef.current
      const context = canvas.getContext('2d')

      canvas.width = video.videoWidth
      canvas.height = video.videoHeight
      context.drawImage(video, 0, 0, canvas.width, canvas.height)

      canvas.toBlob((blob) => {
        setCapturedPhoto(blob)
        setStep('confirm')
        stopPhotoCapture()
      }, 'image/jpeg', 0.8)
    }
  }

  const retakePhoto = () => {
    setCapturedPhoto(null)
    setStep('photo')
    startPhotoCapture()
  }

  const submitAttendance = async () => {
    if (!qrValidationData || !capturedPhoto) {
      setError('Thiếu thông tin cần thiết để gửi chấm công')
      return
    }

    setLoading(true)
    setError('')

    try {
      const response = await submitAttendanceWithPhoto(
        qrValidationData.qrData,
        qrValidationData.latitude,
        qrValidationData.longitude,
        qrValidationData.type,
        capturedPhoto
      )

      setSuccess(`${response.message}. Khoảng cách: ${response.distance?.toFixed(0)}m`)
      
      // Reset form sau 3 giây
      setTimeout(() => {
        resetForm()
      }, 3000)

    } catch (err) {
      console.error('Lỗi khi gửi chấm công:', err)
      setError(err.response?.data?.error || err.message)
    } finally {
      setLoading(false)
    }
  }

  const resetForm = () => {
    setStep('scan')
    setResult('')
    setSuccess('')
    setError('')
    setQrValidationData(null)
    setCapturedPhoto(null)
    stopScanning()
    stopPhotoCapture()
  }

  return (
    <div className="container mx-auto p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold">Chấm Công QR với Ảnh Xác Nhận</h1>
        <p className="text-gray-600 mt-2">
          Quét mã QR công ty và chụp ảnh để chấm công vào/ra làm
        </p>
      </div>

      {error && (
        <Alert className="mb-4 border-red-200 bg-red-50">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription className="text-red-800">{error}</AlertDescription>
        </Alert>
      )}

      {success && (
        <Alert className="mb-4 border-green-200 bg-green-50">
          <CheckCircle className="h-4 w-4" />
          <AlertDescription className="text-green-800">{success}</AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Scanner */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Camera className="h-5 w-5" />
              {step === 'scan' && 'Quét QR Code'}
              {step === 'photo' && 'Chụp Ảnh Xác Nhận'}
              {step === 'confirm' && 'Xác Nhận Chấm Công'}
            </CardTitle>
            <CardDescription>
              {step === 'scan' && 'Sử dụng camera để quét mã QR công ty'}
              {step === 'photo' && 'Chụp ảnh của bạn để xác nhận chấm công'}
              {step === 'confirm' && 'Kiểm tra và gửi thông tin chấm công'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {/* Attendance Type Selection - chỉ hiển thị ở bước scan */}
              {step === 'scan' && (
                <div>
                  <label className="block text-sm font-medium mb-2">
                    Loại chấm công
                  </label>
                  <Select value={attendanceType} onValueChange={setAttendanceType}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="check-in">Vào làm</SelectItem>
                      <SelectItem value="check-out">Tan làm</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}

              {/* Hiển thị thông tin validation nếu có */}
              {qrValidationData && step !== 'scan' && (
                <div className="p-3 bg-green-50 rounded-lg">
                  <p className="text-sm font-medium text-green-800">QR hợp lệ:</p>
                  <p className="text-sm text-green-600">
                    {qrValidationData.type === 'check-in' ? 'Vào làm' : 'Tan làm'} - 
                    Khoảng cách: {qrValidationData.validationResponse?.distance?.toFixed(0)}m
                  </p>
                </div>
              )}

              {/* QR Scanner View */}
              {step === 'scan' && (
                <>
                  <div className="relative">
                    <video
                      ref={videoRef}
                      className={`w-full rounded-lg border ${scanning ? 'block' : 'hidden'}`}
                      autoPlay
                      playsInline
                    />
                    
                    {!scanning && (
                      <div className="aspect-video bg-gray-100 rounded-lg border-2 border-dashed border-gray-300 flex items-center justify-center">
                        <div className="text-center">
                          <Camera className="h-12 w-12 mx-auto text-gray-400 mb-2" />
                          <p className="text-gray-500">Camera chưa được bật</p>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex gap-2">
                    {!scanning ? (
                      <Button 
                        onClick={startScanning}
                        className="flex-1 flex items-center gap-2"
                        disabled={loading}
                      >
                        <Camera className="h-4 w-4" />
                        Bắt đầu quét
                      </Button>
                    ) : (
                      <Button 
                        onClick={stopScanning}
                        variant="outline"
                        className="flex-1 flex items-center gap-2"
                      >
                        <Square className="h-4 w-4" />
                        Dừng quét
                      </Button>
                    )}
                    
                    <Button 
                      onClick={handleManualInput}
                      variant="outline"
                      disabled={loading}
                    >
                      Nhập thủ công
                    </Button>
                  </div>

                  {/* Result */}
                  {result && (
                    <div className="p-3 bg-blue-50 rounded-lg">
                      <p className="text-sm font-medium text-blue-800">Mã QR đã quét:</p>
                      <p className="text-sm text-blue-600 font-mono">{result}</p>
                      {loading && (
                        <p className="text-sm text-blue-600 mt-2">
                          Đang xử lý QR code...
                        </p>
                      )}
                    </div>
                  )}
                </>
              )}

              {/* Photo Capture View */}
              {step === 'photo' && (
                <>
                  <div className="relative">
                    <video
                      ref={photoVideoRef}
                      className={`w-full rounded-lg border ${photoTaking ? 'block' : 'hidden'}`}
                      autoPlay
                      playsInline
                    />
                    
                    {!photoTaking && (
                      <div className="aspect-video bg-gray-100 rounded-lg border-2 border-dashed border-gray-300 flex items-center justify-center">
                        <div className="text-center">
                          <Camera className="h-12 w-12 mx-auto text-gray-400 mb-2" />
                          <p className="text-gray-500">Nhấn "Bật camera" để chụp ảnh</p>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex gap-2">
                    {!photoTaking ? (
                      <Button 
                        onClick={startPhotoCapture}
                        className="flex-1 flex items-center gap-2"
                        disabled={loading}
                      >
                        <Camera className="h-4 w-4" />
                        Bật camera
                      </Button>
                    ) : (
                      <>
                        <Button 
                          onClick={capturePhoto}
                          className="flex-1 flex items-center gap-2"
                        >
                          <Camera className="h-4 w-4" />
                          Chụp ảnh
                        </Button>
                        <Button 
                          onClick={stopPhotoCapture}
                          variant="outline"
                        >
                          Hủy
                        </Button>
                      </>
                    )}
                    
                    <Button 
                      onClick={resetForm}
                      variant="outline"
                    >
                      Quét lại QR
                    </Button>
                  </div>
                </>
              )}

              {/* Photo Confirmation View */}
              {step === 'confirm' && capturedPhoto && (
                <>
                  <div className="relative">
                    <img
                      src={URL.createObjectURL(capturedPhoto)}
                      alt="Ảnh xác nhận chấm công"
                      className="w-full rounded-lg border"
                    />
                  </div>

                  <div className="flex gap-2">
                    <Button 
                      onClick={submitAttendance}
                      className="flex-1 flex items-center gap-2"
                      disabled={loading}
                    >
                      <Send className="h-4 w-4" />
                      {loading ? 'Đang gửi...' : 'Gửi chấm công'}
                    </Button>
                    <Button 
                      onClick={retakePhoto}
                      variant="outline"
                      className="flex items-center gap-2"
                    >
                      <RotateCcw className="h-4 w-4" />
                      Chụp lại
                    </Button>
                    <Button 
                      onClick={resetForm}
                      variant="outline"
                    >
                      Hủy
                    </Button>
                  </div>
                </>
              )}

              {/* Hidden canvas for photo capture */}
              <canvas ref={canvasRef} style={{ display: 'none' }} />
            </div>
          </CardContent>
        </Card>

        {/* Instructions */}
        <Card>
          <CardHeader>
            <CardTitle>Hướng Dẫn Chấm Công</CardTitle>
            <CardDescription>
              Các bước để chấm công thành công
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <div className={`w-6 h-6 ${step === 'scan' ? 'bg-blue-500' : 'bg-green-500'} text-white rounded-full flex items-center justify-center text-sm font-bold`}>
                  1
                </div>
                <div>
                  <h4 className="font-semibold text-sm">Chọn loại chấm công và quét QR</h4>
                  <p className="text-sm text-gray-600">
                    Chọn "Vào làm" hoặc "Tan làm", sau đó quét mã QR công ty
                  </p>
                </div>
              </div>
              
              <div className="flex items-start gap-3">
                <div className={`w-6 h-6 ${step === 'photo' ? 'bg-blue-500' : step === 'confirm' || step === 'scan' && qrValidationData ? 'bg-green-500' : 'bg-gray-300'} text-white rounded-full flex items-center justify-center text-sm font-bold`}>
                  2
                </div>
                <div>
                  <h4 className="font-semibold text-sm">Chụp ảnh xác nhận</h4>
                  <p className="text-sm text-gray-600">
                    Sau khi QR hợp lệ, chụp ảnh của bạn để xác nhận danh tính
                  </p>
                </div>
              </div>
              
              <div className="flex items-start gap-3">
                <div className={`w-6 h-6 ${step === 'confirm' ? 'bg-blue-500' : 'bg-gray-300'} text-white rounded-full flex items-center justify-center text-sm font-bold`}>
                  3
                </div>
                <div>
                  <h4 className="font-semibold text-sm">Xác nhận và gửi</h4>
                  <p className="text-sm text-gray-600">
                    Kiểm tra ảnh và gửi thông tin chấm công
                  </p>
                </div>
              </div>
              
              <div className="bg-yellow-50 p-3 rounded-lg">
                <h4 className="font-semibold text-sm mb-1 text-yellow-800">Lưu ý:</h4>
                <ul className="text-sm text-yellow-700 space-y-1">
                  <li>• Đảm bảo bạn đang ở trong bán kính 100m từ công ty</li>
                  <li>• Bật GPS và cho phép truy cập vị trí</li>
                  <li>• Cho phép truy cập camera để quét QR và chụp ảnh</li>
                  <li>• Chụp ảnh rõ mặt để dễ nhận diện</li>
                  <li>• Nếu không quét được QR, có thể nhập mã thủ công</li>
                </ul>
              </div>

              {/* Hiển thị trạng thái hiện tại */}
              <div className="bg-blue-50 p-3 rounded-lg">
                <h4 className="font-semibold text-sm mb-1 text-blue-800">Trạng thái hiện tại:</h4>
                <p className="text-sm text-blue-700">
                  {step === 'scan' && 'Đang chờ quét mã QR'}
                  {step === 'photo' && 'Cần chụp ảnh xác nhận'}
                  {step === 'confirm' && 'Sẵn sàng gửi chấm công'}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

export default AttendanceScanner

