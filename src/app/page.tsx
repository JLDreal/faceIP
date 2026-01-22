'use client';

'use client';

import Image from 'next/image';
import { useState } from 'react';
import Link from 'next/link';
import { ThemeToggle } from '@/components/theme-toggle';

export default function Home() {
  const [image, setImage] = useState<string | null>(null);
  const [result, setResult] = useState<{ username: string | null; confidence?: number; message?: string } | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setImage(event.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!image) return;

    setIsProcessing(true);
    setResult(null);

    try {
      // Extract file data from data URL
      const dataUrl = image;
      const arr = dataUrl.split(',');
      const mime = arr[0].match(/:(.*?);/)![1];
      const bstr = atob(arr[1]);
      let n = bstr.length;
      const u8arr = new Uint8Array(n);
      
      while (n--) {
        u8arr[n] = bstr.charCodeAt(n);
      }
      
      const file = new File([u8arr], 'uploaded-image.jpg', { type: mime });
      
      const formData = new FormData();
      formData.append('image', file);
      
      const response = await fetch('/api/detect', {
        method: 'POST',
        body: formData,
      });
      
      const data = await response.json();
      setResult(data);
      
    } catch (error) {
      console.error('Error:', error);
      setResult({ username: null, message: 'Error processing image' });
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-24">
      <div className="z-10 max-w-5xl w-full items-center justify-between font-mono text-sm">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-4xl font-bold flex text-center">
            Face ID Recognition
          </h1>
         
        </div>
        
        <div className="bg-card rounded-lg shadow-md p-6 max-w-md mx-auto border">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                Upload Face Image
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="block w-full text-sm text-muted-foreground
                  file:mr-4 file:py-2 file:px-4
                  file:rounded-full file:border-0
                  file:text-sm file:font-semibold
                  file:bg-primary/10 file:text-primary
                  hover:file:bg-primary/20"
              />
            </div>
            
            {image && (
              <div className="mt-4">
                <Image
                  src={image}
                  alt="Uploaded face"
                  width={300}
                  height={300}
                  className="rounded-lg mx-auto"
                />
              </div>
            )}
            
            <button
              type="submit"
              disabled={!image || isProcessing}
              className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-primary-foreground bg-primary hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-ring disabled:bg-muted disabled:cursor-not-allowed"
            >
              {isProcessing ? 'Processing...' : 'Identify Face'}
            </button>
          </form>
          
          {result && (
            <div className="mt-6 p-4 bg-muted rounded-lg">
              {result.username ? (
                <div>
                  <p className="text-lg">
                    <strong>User:</strong> {result.username}
                  </p>
                  <p>
                    <strong>Confidence:</strong> {result.confidence?.toFixed(2)}%
                  </p>
                </div>
              ) : (
                <p className="text-muted-foreground">{result.message}</p>
              )}
            </div>
          )}
        </div>
        
        <div className="mt-8 text-center space-y-3">
          <Link 
            href="/enroll" 
            className="inline-block px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors"
          >
            Enroll New Face
          </Link>
          <div>
            <Link 
              href="/camera" 
              className="inline-block px-4 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-700 transition-colors"
            >
              Use Camera
            </Link>
          </div>
        </div>
        
        <p className="mt-4 text-center text-sm text-muted-foreground">
          Upload a face image or use the camera to identify the user
        </p>
      </div>
    </main>
  );
}
