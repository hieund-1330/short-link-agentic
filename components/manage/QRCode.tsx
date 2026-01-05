'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Download, QrCode } from 'lucide-react';
import { useState } from 'react';

interface QRCodeProps {
  shortCode: string;
  title?: string;
}

export function QRCodeDisplay({ shortCode, title }: QRCodeProps) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  
  const shortUrl = typeof window !== 'undefined' 
    ? `${window.location.origin}/${shortCode}` 
    : `https://your-domain.com/${shortCode}`;

  const generateQRCode = async () => {
    if (qrDataUrl) return;

    setIsGenerating(true);
    try {
      // Using a simple QR code API (you can replace with any QR code library)
      const response = await fetch(
        `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(shortUrl)}`
      );
      const blob = await response.blob();
      const dataUrl = URL.createObjectURL(blob);
      setQrDataUrl(dataUrl);
    } catch (error) {
      console.error('Failed to generate QR code:', error);
    } finally {
      setIsGenerating(false);
    }
  };

  const downloadQRCode = () => {
    if (!qrDataUrl) return;

    const link = document.createElement('a');
    link.href = qrDataUrl;
    link.download = `qrcode-${shortCode}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <Card className="w-full max-w-sm">
      <CardHeader className="text-center">
        <CardTitle className="flex items-center justify-center gap-2">
          <QrCode className="h-5 w-5" />
          QR Code
        </CardTitle>
        <CardDescription>
          Scan to visit {title || shortCode}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {!qrDataUrl ? (
          <div className="aspect-square bg-gray-100 rounded-lg flex items-center justify-center">
            <Button
              onClick={generateQRCode}
              disabled={isGenerating}
              variant="outline"
              className="h-16 w-16 rounded-full"
            >
              {isGenerating ? (
                <div className="h-6 w-6 animate-spin rounded-full border-2 border-gray-300 border-t-current" />
              ) : (
                <QrCode className="h-8 w-8" />
              )}
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="aspect-square bg-white p-4 rounded-lg border">
              <img
                src={qrDataUrl}
                alt={`QR code for ${shortCode}`}
                className="w-full h-full object-contain"
              />
            </div>
            <div className="flex gap-2">
              <Button
                onClick={downloadQRCode}
                size="sm"
                className="flex-1"
              >
                <Download className="h-4 w-4 mr-1" />
                Download
              </Button>
              <Button
                onClick={() => setQrDataUrl('')}
                size="sm"
                variant="outline"
              >
                Regenerate
              </Button>
            </div>
          </div>
        )}
        
        <div className="text-center">
          <p className="text-sm font-mono text-gray-600 break-all">
            {shortUrl}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

interface QRCodeGeneratorProps {
  onGenerate: (shortCode: string, title?: string) => Promise<void>;
}

export function QRCodeGenerator({ onGenerate }: QRCodeGeneratorProps) {
  const [shortCode, setShortCode] = useState('');
  const [title, setTitle] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);

  const handleGenerate = async () => {
    if (!shortCode.trim()) return;

    setIsGenerating(true);
    try {
      await onGenerate(shortCode.trim(), title.trim() || undefined);
      setShortCode('');
      setTitle('');
    } catch (error) {
      console.error('Failed to generate QR code:', error);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <QrCode className="h-5 w-5" />
          Generate QR Code
        </CardTitle>
        <CardDescription>
          Create a QR code for any short link
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <label className="text-sm font-medium text-gray-700">Short Code</label>
          <input
            type="text"
            value={shortCode}
            onChange={(e) => setShortCode(e.target.value)}
            placeholder="e.g., abc123"
            className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
          />
        </div>
        
        <div>
          <label className="text-sm font-medium text-gray-700">Title (Optional)</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., My Website"
            className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
          />
        </div>

        <Button
          onClick={handleGenerate}
          disabled={!shortCode.trim() || isGenerating}
          className="w-full"
        >
          {isGenerating ? (
            <>
              <div className="h-4 w-4 mr-2 animate-spin rounded-full border-2 border-white border-t-transparent" />
              Generating...
            </>
          ) : (
            <>
              <QrCode className="h-4 w-4 mr-2" />
              Generate QR Code
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  );
}
