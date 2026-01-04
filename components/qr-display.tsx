'use client'

import { qrCodeGenerator, QRCodeOptions } from '@/lib/utils/qr-code'
import { Check, Copy, Download } from 'lucide-react'
import Image from 'next/image'
import { useEffect, useState } from 'react'

interface QRDisplayProps {
  url: string
  shortCode: string
  size?: number
  showDownload?: boolean
  showCopyLink?: boolean
  className?: string
}

export function QRDisplay({
  url,
  shortCode,
  size = 200,
  showDownload = true,
  showCopyLink = true,
  className = '',
}: QRDisplayProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string>('')
  const [copied, setCopied] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    generateQR()
  }, [url, size])

  const generateQR = async () => {
    try {
      setLoading(true)
      const options: QRCodeOptions = {
        size,
        errorCorrectionLevel: qrCodeGenerator.getOptimalErrorCorrection(url),
      }
      // Generate QR code as data URL
      const dataUrl = await qrCodeGenerator.generateDataURL(url, options)
      setQrDataUrl(dataUrl)
    } catch (error) {
      console.error('Failed to generate QR code:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (error) {
      console.error('Failed to copy link:', error)
    }
  }

  const handleDownload = async () => {
    try {
      // Generate PNG for download
      const pngBuffer = await qrCodeGenerator.generatePNG(url, { size })
      // Convert Uint8Array to regular Buffer for Blob compatibility
      const buffer = Buffer.from(pngBuffer)
      const blob = new Blob([buffer], { type: 'image/png' })
      const downloadUrl = URL.createObjectURL(blob)
      
      const link = document.createElement('a')
      link.href = downloadUrl
      link.download = `qrcode-${shortCode}.png`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(downloadUrl)
    } catch (error) {
      console.error('Failed to download QR code:', error)
    }
  }

  return (
    <div className={`flex flex-col items-center space-y-4 ${className}`}>
      {/* QR Code Image */}
      <div className="relative bg-white p-4 rounded-lg shadow-lg">
        {loading ? (
          <div 
            className="flex items-center justify-center bg-gray-100 rounded"
            style={{ width: size, height: size }}
          >
            <div className="animate-pulse text-gray-400">Loading...</div>
          </div>
        ) : (
          <Image
            src={qrDataUrl}
            alt={`QR code for ${shortCode}`}
            width={size}
            height={size}
            className="rounded"
          />
        )}
      </div>

      {/* Short URL Display */}
      <div className="text-center">
        <p className="text-sm text-gray-600 mb-1">Short URL:</p>
        <p className="font-mono text-lg font-semibold text-gray-900">{url}</p>
      </div>

      {/* Action Buttons */}
      <div className="flex space-x-2">
        {showCopyLink && (
          <button
            onClick={handleCopyLink}
            className="inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 mr-2 text-green-600" />
                Copied!
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 mr-2" />
                Copy Link
              </>
            )}
          </button>
        )}

        {showDownload && (
          <button
            onClick={handleDownload}
            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          >
            <Download className="w-4 h-4 mr-2" />
            Download QR
          </button>
        )}
      </div>

      {/* Instructions */}
      <div className="text-center text-sm text-gray-500 max-w-xs">
        <p>Scan this QR code with your phone camera to instantly visit the link.</p>
      </div>
    </div>
  )
}
