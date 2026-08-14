
import React, { useRef, useEffect, useState, useCallback } from 'react';
import { Shield, CheckCircle, AlertCircle, Maximize, Target, UserCheck, Video } from 'lucide-react';

interface CalibrationProps {
  onComplete: (calibrationData: any) => void;
  gameConfig: any;
}

export const CalibrationScreen: React.FC<CalibrationProps> = ({ onComplete, gameConfig }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isMounted = useRef(true);
  const poseInstance = useRef<any>(null);
  const requestRef = useRef<number>(0);
  const streamRef = useRef<MediaStream | null>(null);
  const isProcessing = useRef(false);

  const [status, setStatus] = useState<'initializing' | 'detecting' | 'calibrating' | 'done'>('initializing');
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [landmarks, setLandmarks] = useState<any>(null);
  const [feedback, setFeedback] = useState<string>("Warming up the camera...");

  const drawResults = useCallback((results: any) => {
    const canvas = canvasRef.current;
    if (!canvas || !results.image) return;
    const canvasCtx = canvas.getContext('2d');
    if (!canvasCtx) return;

    canvasCtx.save();
    canvasCtx.clearRect(0, 0, canvas.width, canvas.height);
    
    canvasCtx.scale(-1, 1);
    canvasCtx.translate(-canvas.width, 0);
    // Draw using intrinsic dimensions to preserve aspect ratio
    canvasCtx.drawImage(results.image, 0, 0, canvas.width, canvas.height);
    
    if (window.drawConnectors && window.POSE_CONNECTIONS && results.poseLandmarks) {
      canvasCtx.setTransform(1, 0, 0, 1, 0, 0);
      const mirroredLandmarks = results.poseLandmarks.map((lm: any) => ({
        ...lm,
        x: 1 - lm.x
      }));
      
      window.drawConnectors(canvasCtx, mirroredLandmarks, window.POSE_CONNECTIONS, { color: '#0d9488', lineWidth: 6 });
      window.drawLandmarks(canvasCtx, mirroredLandmarks, { color: '#f43f5e', lineWidth: 4, radius: 6 });
    }
    canvasCtx.restore();
  }, []);

  const validatePose = useCallback((lm: any) => {
    if (!isMounted.current) return;
    
    const ls = lm[11], rs = lm[12];
    const lh = lm[23], rh = lm[24];
    const lw = lm[15], rw = lm[16];

    if (!ls || !rs || !lh || !rh) {
      setFeedback("Can't see you! Step into the frame.");
      return;
    }

    const upperVisible = ls.visibility > 0.6 && rs.visibility > 0.6;

    if (!upperVisible) {
      setFeedback("I need to see your whole body!");
      if (status === 'calibrating') setStatus('detecting');
      setProgress(p => Math.max(0, p - 2));
      return;
    }

    const yMargin = 0.15; 
    const armsLevel = lw && rw &&
      Math.abs(lw.y - ls.y) < yMargin && 
      Math.abs(rw.y - rs.y) < yMargin;

    const armsExtended = lw && rw && rw.x < rs.x && lw.x > ls.x;

    if (armsLevel && armsExtended) {
      setFeedback("PERFECT! HOLD THAT T-POSE!");
      setStatus('calibrating');
      setProgress(prev => Math.min(prev + 5, 100)); 
    } else {
      setFeedback("Show me a T-Pose to start!");
      setStatus(curr => curr === 'calibrating' ? 'detecting' : curr);
      setProgress(prev => Math.max(prev - 2, 0));
    }
  }, [status]);

  useEffect(() => {
    isMounted.current = true;
    
    const onResults = (results: any) => {
      if (!isMounted.current) return;
      isProcessing.current = false;
      if (!results || !results.poseLandmarks) {
        if (status !== 'initializing') setStatus('detecting');
        return;
      }
      setLandmarks(results.poseLandmarks);
      drawResults(results);
      validatePose(results.poseLandmarks);
    };

    const initVision = async () => {
      try {
        if (!window.Pose) throw new Error("Vision library missing.");

        const pose = new window.Pose({
          locateFile: (file: string) => `https://cdn.jsdelivr.net/npm/@mediapipe/pose@0.5.1675469404/${file}`,
        });
        pose.setOptions({
          modelComplexity: 0,
          smoothLandmarks: false,
          enableSegmentation: false,
          minDetectionConfidence: 0.5,
          minTrackingConfidence: 0.5,
        });
        pose.onResults(onResults);
        poseInstance.current = pose;

        const stream = await navigator.mediaDevices.getUserMedia({
          video: { 
            width: { ideal: 640 }, 
            height: { ideal: 480 }, 
            frameRate: { ideal: 30 } 
          }
        });
        streamRef.current = stream;
        
        if (videoRef.current && isMounted.current) {
          videoRef.current.srcObject = stream;
          await new Promise((resolve) => {
            if (videoRef.current) {
              videoRef.current.onloadedmetadata = () => {
                // Resize canvas to match the actual video stream dimensions
                if (canvasRef.current) {
                  canvasRef.current.width = videoRef.current!.videoWidth;
                  canvasRef.current.height = videoRef.current!.videoHeight;
                }
                resolve(true);
              };
            }
          });

          if (isMounted.current && videoRef.current) {
            videoRef.current.play().catch(() => {});
            setStatus('detecting');
            const processFrame = async () => {
              if (!isMounted.current || !poseInstance.current || !videoRef.current) return;
              if (!isProcessing.current && videoRef.current.readyState >= 2) {
                isProcessing.current = true;
                try {
                  await poseInstance.current.send({ image: videoRef.current });
                } catch (e) {
                  isProcessing.current = false;
                }
              }
              requestRef.current = requestAnimationFrame(processFrame);
            };
            requestRef.current = requestAnimationFrame(processFrame);
          }
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Camera access denied.');
      }
    };

    initVision();

    return () => {
      isMounted.current = false;
      cancelAnimationFrame(requestRef.current);
      if (streamRef.current) streamRef.current.getTracks().forEach(track => track.stop());
      if (poseInstance.current) poseInstance.current.close();
    };
  }, []);

  useEffect(() => {
    if (progress >= 100 && status === 'calibrating' && landmarks) {
      setStatus('done');
      const ls = landmarks[11], lh = landmarks[23];
      const torsoLength = Math.sqrt(Math.pow(ls.x - lh.x, 2) + Math.pow(ls.y - lh.y, 2));
      const floorY = (landmarks[27].y + landmarks[28].y) / 2;
      
      onComplete({ torsoLength, floorY, landmarks });
    }
  }, [progress, status, landmarks, onComplete]);

  return (
    <div className="flex flex-col items-center gap-6 animate-in fade-in duration-700 pb-20 px-4">
      <div className="text-center space-y-4">
        <h2 className="text-4xl md:text-5xl font-black text-slate-800 tracking-tight flex items-center justify-center gap-4">
          <Video className="text-teal-600" size={48} /> Final Calibration
        </h2>
        <div className="bg-white px-8 py-3 rounded-full border-4 border-yellow-100 inline-block shadow-lg">
          <p className="text-rose-500 font-black text-lg uppercase tracking-wide">{feedback}</p>
        </div>
      </div>

      <div className="relative rounded-[2.5rem] border-[16px] border-white bg-slate-900 shadow-2xl overflow-hidden w-full max-w-lg ring-8 ring-teal-50 aspect-auto min-h-[480px] flex items-center justify-center">
        <video ref={videoRef} className="hidden" playsInline muted />
        <canvas ref={canvasRef} className="w-full h-full object-contain" />
        
        <div className="absolute inset-0 flex items-end p-12 bg-gradient-to-t from-black/60 via-transparent to-transparent pointer-events-none">
          <div className="w-full space-y-4">
            <div className="flex justify-between items-end text-white">
              <span className="text-5xl font-black tabular-nums">{progress}%</span>
              <span className="text-xs font-black text-yellow-400 uppercase tracking-widest bg-black/40 px-3 py-1 rounded-lg">Saving Progress...</span>
            </div>
            <div className="h-6 w-full bg-slate-800/50 rounded-full overflow-hidden border-2 border-white/20">
              <div 
                className="h-full bg-gradient-to-r from-teal-400 to-rose-500 transition-all duration-300" 
                style={{ width: `${progress}%` }} 
              />
            </div>
          </div>
        </div>

        {error && (
          <div className="absolute inset-0 bg-white flex flex-col items-center justify-center text-center p-12 z-50">
            <AlertCircle size={80} className="text-rose-500 mb-6" />
            <h4 className="text-3xl font-black text-slate-800 mb-4">Vision Blocked</h4>
            <p className="text-slate-500 mb-8 font-medium">{error}</p>
            <button onClick={() => window.location.reload()} className="px-10 py-4 bg-slate-900 text-white font-black rounded-2xl">Retry Camera Access</button>
          </div>
        )}
      </div>
    </div>
  );
};
