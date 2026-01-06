'use client'

import { qrCodeGenerator, QRCodeOptions } from '@/lib/utils/qr-code'
import { CheckCircle, Download, Loader2 } from 'lucide-react'
import { useState } from 'react'

interface QRDownloadProps {
  url: string
  shortCode: string
  className?: string
}

export function QRDownload({ url, shortCode, className = '' }: QRDownloadProps) {
  const [downloading, setDownloading] = useState(false)
  const [downloaded, setDownloaded] = useState(false)
  const [format, setFormat] = useState<'png' | 'svg'>('png')
  const [size, setSize] = useState(300)

  const handleDownload = async () => {
    try {
      setDownloading(true)
      
      const options: QRCodeOptions = {
        size,
        errorCorrectionLevel: qrCodeGenerator.getOptimalErrorCorrection(url),
      }

      let blob: Blob
      let fileName: string

      if (format === 'svg') {
        const svg = await qrCodeGenerator.generateSVG(url, options)
        blob = new Blob([svg], { type: 'image/svg+xml' })
        fileName = `qrcode-${shortCode}.svg`
      } else {
        const pngBuffer = await qrCodeGenerator.generatePNG(url, options)
        // Convert Uint8Array to regular Buffer for Blob compatibility
        const buffer = Buffer.from(pngBuffer)
        blob = new Blob([buffer], { type: 'image/png' })
        fileName = `qrcode-${shortCode}.png`
      }

      // Create download link
      const downloadUrl = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = downloadUrl
      link.download = fileName
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(downloadUrl)

      setDownloaded(true)
      setTimeout(() => setDownloaded(false), 3000)
    } catch (error) {
      console.error('Failed to download QR code:', error)
    } finally {
      setDownloading(false)
    }
  }

  return (
    <div className={`bg-white rounded-lg shadow-md p-6 ${className}`}>
      <h3 className="text-lg font-semibold mb-4">Download QR Code</h3>
      
      {/* Format Selection */}
      <div className="mb-4">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Format
        </label>
        <div className="flex space-x-2">
          <button
            onClick={() => setFormat('png')}
            className={`px-3 py-2 text-sm rounded-md ${
              format === 'png'
                ? 'bg-blue-100 text-blue-700 border-blue-300'
                : 'bg-white text-gray-700 border-gray-300'
            } border`}
          >
            PNG
          </button>
          <button
            onClick={() => setFormat('svg')}
            className={`px-3 py-2 text-sm rounded-md ${
              format === 'svg'
                ? 'bg-blue-100 text-blue-700 border-blue-300'
                : 'bg-white text-gray-700 border-gray-300'
            } border`}
          >
            SVG
          </button>
        </div>
      </div>

      {/* Size Selection */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Size: {size}x{size}px
        </label>
        <input
          type="range"
          min="100"
          max="1000"
          step="50"
          value={size}
          onChange={(e) => setSize(Number(e.target.value))}
          className="w-full"
        />
        <div className="flex justify-between text-xs text-gray-500 mt-1">
          <span>100px</span>
          <span>1000px</span>
        </div>
      </div>

      {/* Download Button */}
      <button
        onClick={handleDownload}
        disabled={downloading}
        className="w-full inline-flex items-center justify-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {downloading ? (
          <>
            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            Generating...
          </>
        ) : downloaded ? (
          <>
            <CheckCircle className="w-4 h-4 mr-2 text-green-600" />
            Downloaded!
          </>
        ) : (
          <>
            <Download className="w-4 h-4 mr-2" />
            Download QR Code
          </>
        )}
      </button>

      {/* Info */}
      <div className="mt-4 text-xs text-gray-500">
        <p>• PNG: Best for printing and general use</p>
        <p>• SVG: Scalable vector format, best for web</p>
        <p>• Higher sizes may take longer to generate</p>
      </div>
    </div>
  )
}
