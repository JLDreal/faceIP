'use client';

import Image from 'next/image';
import React, { useState, useRef, useEffect } from 'react';

export default function EnrollPage() {
  const [image, setImage] = useState<string | null>(null);
  const [username, setUsername] = useState('');
  const [result, setResult] = useState<{ success: boolean; message: string } | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [hasPhoto, setHasPhoto] = useState(false);
  const [uploadMethod, setUploadMethod] = useState<'file' | 'camera'>('file');
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Handle file upload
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

  // Start camera
  const startCamera = async () => {
    try {
      console.log('Starting camera...');
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 1280 },
          height: { ideal: 720 }
        }
      });
      
      console.log('Camera stream obtained:', stream);
      console.log('Stream active:', stream.active);
      console.log('Stream tracks:', stream.getTracks());
      
      if (videoRef.current) {
        console.log('Setting video srcObject');
        videoRef.current.srcObject = stream;
        streamRef.current = stream;
        
        // Try to play the video explicitly
        try {
          await videoRef.current.play();
          console.log('Video playback started');
        } catch (playError) {
          console.error('Error playing video:', playError);
        }
        
        // Add event listener for when video starts playing
        videoRef.current.onloadedmetadata = () => {
          console.log('Video metadata loaded');
          console.log('Video dimensions:', videoRef.current?.videoWidth, 'x', videoRef.current?.videoHeight);
        };
        
        // Add error listener
        videoRef.current.onerror = (error) => {
          console.error('Video element error:', error);
        };
      } else {
        console.error('videoRef.current is null');
      }
    } catch (err) {
      console.error('Error accessing camera:', err);
      setResult({ 
        success: false, 
        message: 'Error accessing camera. Please ensure camera permissions are granted.' 
      });
    }
  };

  // Take photo from camera
  const takePhoto = async () => {
    console.log('takePhoto called');
    console.log('videoRef.current:', videoRef.current);
    console.log('canvasRef.current:', canvasRef.current);
    
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      
      console.log('Video dimensions:', video.videoWidth, 'x', video.videoHeight);
      console.log('Video readyState:', video.readyState);
      console.log('Video srcObject:', video.srcObject);
      console.log('Video currentTime:', video.currentTime);
      console.log('Video paused:', video.paused);
      console.log('Video ended:', video.ended);
      
      // Check if video is ready to be captured
      if (video.readyState < video.HAVE_CURRENT_DATA) {
        console.error('Video is not ready for capture. readyState:', video.readyState);
        setResult({
          success: false,
          message: 'Camera is not ready. Please wait a moment and try again.'
        });
        return;
      }
      
      // Check if video has valid dimensions
      if (video.videoWidth === 0 || video.videoHeight === 0) {
        console.error('Video has invalid dimensions:', video.videoWidth, 'x', video.videoHeight);
        setResult({
          success: false,
          message: 'Camera stream has no video data. Please restart the camera.'
        });
        return;
      }
      
      // Check if video has a valid stream
      if (!video.srcObject) {
        console.error('Video has no srcObject');
        setResult({
          success: false,
          message: 'Camera stream is not connected. Please restart the camera.'
        });
        return;
      }
      
      // Check if video is paused
      if (video.paused) {
        console.error('Video is paused');
        try {
          await video.play();
          console.log('Video resumed playback');
        } catch (playError) {
          console.error('Error resuming video playback:', playError);
          setResult({
            success: false,
            message: 'Error resuming camera. Please restart the camera.'
          });
          return;
        }
      }
      
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      
      const ctx = canvas.getContext('2d');
      if (ctx) {
        console.log('Drawing image to canvas');
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        
        // Convert canvas to data URL and set as image
        const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
        console.log('Data URL created, length:', dataUrl.length);
        setImage(dataUrl);
        setHasPhoto(true);
      } else {
        console.error('Could not get canvas context');
      }
    } else {
      console.error('Video or canvas ref is null');
    }
  };

  // Retake photo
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

const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!image || !username) return;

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
      
      const file = new File([u8arr], 'enroll-image.jpg', { type: mime });
      
      const formData = new FormData();
      formData.append('image', file);
      formData.append('username', username);
      
      const response = await fetch('/api/enroll', {
        method: 'POST',
        body: formData,
      });
      
      const data = await response.json();
      setResult(data);
      
      if (data.success) {
        setImage(null);
        setUsername('');
        setHasPhoto(false);
        if (streamRef.current) {
          stopCamera();
        }
      }
      
    } catch (error) {
      console.error('Error:', error);
      setResult({ 
        success: false, 
        message: 'Error enrolling face' 
      });
    } finally {
      setIsProcessing(false);
    }
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-24">
      <div className="z-10 max-w-5xl w-full items-center justify-between font-mono text-sm">
        <h1 className="text-4xl font-bold text-center mb-8">
          Enroll New Face
        </h1>
        
        <div className="bg-black rounded-lg shadow-md p-6 max-w-md mx-auto">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Username
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter username"
                className="block w-full px-3 py-2 border border-gray-700 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                required
              />
            </div>
            
            {/* Upload method selection */}
            <div className="flex border-b">
              <button
                type="button"
                className={`flex-1 py-2 text-center ${uploadMethod === 'file' ? 'border-b-2 border-blue-500 text-blue-600' : 'text-gray-500'}`}
                onClick={() => setUploadMethod('file')}
              >
                Upload Image
              </button>
              <button
                type="button"
                className={`flex-1 py-2 text-center ${uploadMethod === 'camera' ? 'border-b-2 border-blue-500 text-blue-600' : 'text-gray-500'}`}
                onClick={() => setUploadMethod('camera')}
              >
                Use Camera
              </button>
            </div>
            
            {uploadMethod === 'file' ? (
              // File upload section
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Face Image
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="block w-full text-sm text-gray-500
                    file:mr-4 file:py-2 file:px-4
                    file:rounded-full file:border-0
                    file:text-sm file:font-semibold
                    file:bg-blue-50 file:text-blue-700
                    hover:file:bg-blue-100"
                  required
                />
                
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
              </div>
            ) : (
              // Camera section
              <div>
                {!hasPhoto ? (
                  <div className="space-y-4">
                    <div>
                      <p className="text-center text-gray-600 mb-2">
                        Position your face in view
                      </p>
                      
                      <div className="flex justify-center">
                        <video 
                          ref={videoRef}
                          autoPlay 
                          playsInline 
                          muted
                          className="rounded-lg w-full max-w-xs border border-gray-600"
                          style={{ display: 'block', visibility: 'visible', width: '100%', height: 'auto' }}
                          onCanPlay={() => console.log('Video can play')}
                          onPlaying={() => console.log('Video is playing')}
                          onError={(e) => console.error('Video error:', e)}
                        />
                      </div>
                    </div>

                    {/* Canvas for photo capture - not hidden, conditionally displayed */}
                    <canvas 
                      ref={canvasRef}
                      style={{ display: 'none' }}
                    />
                    
                    <div className="flex flex-col sm:flex-row gap-3 justify-center">
                      {!streamRef.current ? (
                        <button
                          type="button"
                          onClick={startCamera}
                          className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                        >
                          Start Camera
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={takePhoto}
                          className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2"
                        >
                          Capture Photo
                        </button>
                      )}
                    </div>
                  </div>
                ) : (
<div className="space-y-4">
                    <div>
                      <p className="text-center text-gray-600 mb-2">
                        Review your photo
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
                        type="button"
                        onClick={retakePhoto}
                        className="px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2"
                      >
                        Retake
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
            
            <button
              type="submit"
              disabled={(!image && uploadMethod === 'file') || (!hasPhoto && uploadMethod === 'camera') || !username || isProcessing}
              className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:bg-gray-400 disabled:cursor-not-allowed"
            >
              {isProcessing ? 'Processing...' : 'Enroll Face'}
            </button>
          </form>
          
          {result && (
            <div className={`mt-6 p-4 rounded-lg ${result.success ? 'bg-green-100 text-green-800' : 'bg-red-50 text-red-800'}`}>
              <p>{result.message}</p>
            </div>
          )}
        </div>
        
        <p className="mt-8 text-center text-sm text-gray-500">
          Upload a clear face image or use the camera to enroll a new user
        </p>
      </div>
    </main>
  );
}

