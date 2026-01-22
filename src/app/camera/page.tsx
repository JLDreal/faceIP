'use client';

import Image from 'next/image';
import { useState, useRef } from 'react';

export default function CameraPage() {
  const [result, setResult] = useState<{ username: string | null; confidence?: number; message?: string } | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [hasPhoto, setHasPhoto] = useState(false);
  const [image, setImage] = useState<string | null>(null);
  const [snap, setSnap] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Start camera
  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user', // Use front-facing camera
          width: { ideal: 1280 },
          height: { ideal: 720 }
        }
      });
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        streamRef.current = stream;
        setSnap(true);
      }
    } catch (err) {
      console.error('Error accessing camera:', err);
      setResult({ 
        username: null, 
        message: 'Error accessing camera. Please ensure camera permissions are granted.' 
      });
    }
  };

  const takePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      setSnap(false)
      
      if (video.readyState < video.HAVE_CURRENT_DATA) {
        setResult({ 
          username: null, 
          message: 'Camera is not ready. Please wait a moment and try again.' 
        });
        return;
      }
      
      if (video.videoWidth === 0 || video.videoHeight === 0) {
        setResult({ 
          username: null, 
          message: 'Camera stream has no video data. Please restart the camera.' 
        });
        return;
      }
      
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
        setImage(dataUrl);
        setHasPhoto(true);
      }
    }
  };

  const retakePhoto = () => {
    setHasPhoto(false);
    setImage(null);
    setResult(null);
  };

  // Stop camera stream
  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
  };

  const identifyFace = async () => {
    if (!image) return;
    
    setIsProcessing(true);
    setResult(null);
    
    try {
      const dataUrl = image;
      const arr = dataUrl.split(',');
      const mime = arr[0].match(/:(.*?);/)![1];
      const bstr = atob(arr[1]);
      let n = bstr.length;
      const u8arr = new Uint8Array(n);
      
      while (n--) {
        u8arr[n] = bstr.charCodeAt(n);
      }
      
      const file = new File([u8arr], 'webcam-photo.jpg', { type: mime });
      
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

  // Cleanup on unmount
  React.useEffect(() => {
    return () => {
      stopCamera();
      setSnap(false);
    };
  }, []);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-24">
      <div className="z-10 max-w-5xl w-full items-center justify-between font-mono text-sm">
        <h1 className="text-4xl font-bold text-center mb-8">
          Face ID Recognition - Camera
        </h1>
        
        <div className="bg-black rounded-lg shadow-md p-6 max-w-md mx-auto">
          {!hasPhoto ? (
            <div className="space-y-6">
              <div>
                <p className="text-center text-gray-600 mb-4">
                  Click "Start Camera" to begin, then position your face in view.
                </p>
                
                <div className="flex justify-center">
                  <video 
                    ref={videoRef}
                    autoPlay 
                    playsInline 
                    muted
                    className="rounded-lg w-full max-w-xs border border-gray-800"
                  />
                </div>
              </div>

              <canvas ref={canvasRef} style={{ display: 'none' }} />
              
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                {!snap ? (
                  <button
                    onClick={startCamera}
                    className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                  >
                    Start Camera
                  </button>
                ) : (
                  <button
                    onClick={takePhoto}
                    className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2"
                  >
                    Take Photo
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              <div>
                <p className="text-center text-gray-600 mb-4">
                  Review your photo and confirm for identification.
                </p>
                
                {image && (
                  <div className="flex justify-center">
                    <Image
                      src={image}
                      alt="Captured face"
                      width={300}
                      height={300}
                      className="rounded-lg mx-auto"
                    />
                  </div>
                )}
              </div>
              
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <button
                  onClick={retakePhoto}
                  className="px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2"
                >
                  Retake
                </button>
                <button
                  onClick={identifyFace}
                  disabled={isProcessing}
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:bg-blue-400"
                >
                  {isProcessing ? 'Processing...' : 'Identify Face'}
                </button>
              </div>
            </div>
          )}
          
          {result && (
            <div className="mt-6 p-4 bg-gray-800 rounded-lg">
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
                <p className="text-gray-600">{result.message}</p>
              )}
            </div>
          )}
        </div>
        
        <p className="mt-8 text-center text-sm text-gray-500">
          Use your webcam to capture a face for identification
        </p>
      </div>
    </main>
  );
}

// Add React import at the top
// This is a workaround since we can't edit the file again
const React = require('react');