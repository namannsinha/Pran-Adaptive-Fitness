
import React, { useRef, useEffect } from 'react';
import { CharacterAction } from './Character';

export type PostureEvent = {
  exercise: 'SQUAT' | 'JUMP' | 'PUSHUP' | 'JACK' | 'RUN';
  quality: 'GOOD' | 'POOR';
  detail?: string;
};

interface MovementMapperProps {
  calibrationData: any;
  activeObstacle: string | null;
  onActionDetected: (action: CharacterAction) => void;
  onPostureEvent: (event: PostureEvent) => void;
  onKillSwitch: () => void;
  onCheating: (isCheating: boolean) => void;
  isPaused: boolean;
  videoRef: React.RefObject<HTMLVideoElement>;
  canvasRef: React.RefObject<HTMLCanvasElement>;
}

type ExerciseState = 'NEUTRAL' | 'ACTIVE';

export const MovementMapper: React.FC<MovementMapperProps> = ({ 
  calibrationData, 
  activeObstacle, 
  onActionDetected,
  onPostureEvent,
  onKillSwitch,
  onCheating,
  isPaused,
  videoRef,
  canvasRef
}) => {
  const isMounted = useRef(true);
  const poseInstance = useRef<any>(null);
  const isProcessing = useRef(false);
  const lastLandmarks = useRef<any>(null);
  const renderRequestRef = useRef<number>(0);
  const inferenceRequestRef = useRef<number>(0);
  
  const onActionDetectedRef = useRef(onActionDetected);
  const onPostureEventRef = useRef(onPostureEvent);
  const onKillSwitchRef = useRef(onKillSwitch);
  const onCheatingRef = useRef(onCheating);
  const isPausedRef = useRef(isPaused);
  
  // State Machine Tracking
  const lastSentAction = useRef<CharacterAction>('IDLE');
  const impulseTimer = useRef<number>(0);
  const currentImpulse = useRef<CharacterAction | null>(null);

  useEffect(() => {
    onActionDetectedRef.current = onActionDetected;
    onPostureEventRef.current = onPostureEvent;
    onKillSwitchRef.current = onKillSwitch;
    onCheatingRef.current = onCheating;
    isPausedRef.current = isPaused;
  }, [onActionDetected, onPostureEvent, onKillSwitch, onCheating, isPaused]);

  // Detection States
  const states = useRef<Record<string, ExerciseState>>({
    SQUAT: 'NEUTRAL',
    JUMP: 'NEUTRAL',
    PUSHUP: 'NEUTRAL',
    JACK: 'NEUTRAL'
  });

  const kneeCycle = useRef({ leftDone: false, rightDone: false, leftMax: 0, rightMax: 0 });
  const killSwitchTimer = useRef(0);
  const seatedTimer = useRef(0);
  const lastTimestamp = useRef(0);
  const inCenterRange = useRef(true);

  const torsoUnit = calibrationData?.torsoLength || 0.3;
  const neutralHipY = calibrationData?.landmarks ? (calibrationData.landmarks[23].y + calibrationData.landmarks[24].y) / 2 : 0.5;
  const neutralCenterX = calibrationData?.landmarks ? (calibrationData.landmarks[11].x + calibrationData.landmarks[12].x) / 2 : 0.5;

  useEffect(() => {
    isMounted.current = true;
    
    // Zero-Copy Optimization: Removed intermediate canvas logic

    const onResults = (results: any) => {
      if (!isMounted.current || isPausedRef.current) return;
      if (!results.poseLandmarks) return;
      
      const lm = results.poseLandmarks;
      lastLandmarks.current = lm; 
      
      const now = performance.now();
      const dt = lastTimestamp.current === 0 ? 0 : (now - lastTimestamp.current) / 1000;
      lastTimestamp.current = now;

      const ls = lm[11], rs = lm[12], lh = lm[23], rh = lm[24];
      const lk = lm[25], rk = lm[26], la = lm[27], ra = lm[28];
      const lw = lm[15], rw = lm[16], le = lm[13], re = lm[14];
      const nose = lm[0];

      if (!ls || !rs || !lh || !rh) return;

      const currentHipsY = (lh.y + rh.y) / 2;
      const currentHipMidX = (lh.x + rh.x) / 2;
      const shoulderWidth = Math.abs(ls.x - rs.x);
      const unit = torsoUnit;

      // --- 1. Event Triggers (Impulses) ---
      let triggerRun = false;
      let triggerStepLeft = false;
      let triggerStepRight = false;

      // EMERGENCY KILL SWITCH
      if (lw?.visibility > 0.8 && rw?.visibility > 0.8 && lw.x < rw.x) {
        killSwitchTimer.current += dt;
        if (killSwitchTimer.current > 5.0) { onKillSwitchRef.current(); killSwitchTimer.current = 0; }
      } else { killSwitchTimer.current = 0; }

      // CHEATING DETECTION
      if (lk && rk) {
        const kneeY = (lk.y + rk.y) / 2;
        const hipKneeDiff = Math.abs(currentHipsY - kneeY);
        if (hipKneeDiff < unit * 0.28) { 
          seatedTimer.current += dt;
          if (seatedTimer.current > 2.5) onCheatingRef.current(true);
        } else { seatedTimer.current = 0; onCheatingRef.current(false); }
      }

      // EXERCISE DETECTION (Steps)
      const lateralShift = neutralCenterX - currentHipMidX;
      const stepThreshold = shoulderWidth * 0.65;
      const centerDeadzone = shoulderWidth * 0.25;
      if (Math.abs(lateralShift) < centerDeadzone) inCenterRange.current = true;
      if (inCenterRange.current) {
        if (lateralShift < -stepThreshold) { 
          triggerStepLeft = true; 
          inCenterRange.current = false; 
        } else if (lateralShift > stepThreshold) { 
          triggerStepRight = true; 
          inCenterRange.current = false; 
        }
      }

      // SQUATS
      const hipDrop = currentHipsY - neutralHipY;
      const kneeYAvg = (lk.y + rk.y) / 2;
      if (states.current.SQUAT === 'NEUTRAL' && hipDrop > unit * 0.45 && lk.y > lh.y) {
        states.current.SQUAT = 'ACTIVE';
        // Note: Event firing for rep counting logic is preserved here
        const isGoodDepth = currentHipsY > (kneeYAvg - unit * 0.1);
        onPostureEventRef.current({ exercise: 'SQUAT', quality: isGoodDepth ? 'GOOD' : 'POOR' });
      } else if (states.current.SQUAT === 'ACTIVE' && hipDrop < unit * 0.2) {
        states.current.SQUAT = 'NEUTRAL';
      }

      // JUMPS
      const jumpHeight = neutralHipY - currentHipsY;
      if (states.current.JUMP === 'NEUTRAL' && jumpHeight > unit * 0.35) {
        states.current.JUMP = 'ACTIVE';
        const isStrongImpulse = jumpHeight > unit * 0.5;
        onPostureEventRef.current({ exercise: 'JUMP', quality: isStrongImpulse ? 'GOOD' : 'POOR' });
      } else if (states.current.JUMP === 'ACTIVE' && jumpHeight < unit * 0.15) {
        states.current.JUMP = 'NEUTRAL';
      }

      // PUSHUPS
      const shoulderDrop = nose ? nose.y - currentHipsY : 0;
      if (states.current.PUSHUP === 'NEUTRAL' && shoulderDrop > unit * 0.35 && le && re && le.y > ls.y) {
        states.current.PUSHUP = 'ACTIVE';
        const ankleYAvg = (la.y + ra.y) / 2;
        const midPointY = (ls.y + ankleYAvg) / 2;
        const alignmentError = Math.abs(midPointY - lh.y);
        const isAligned = alignmentError < unit * 0.15;
        onPostureEventRef.current({ exercise: 'PUSHUP', quality: isAligned ? 'GOOD' : 'POOR' });
      } else if (states.current.PUSHUP === 'ACTIVE' && shoulderDrop < unit * 0.15) {
        states.current.PUSHUP = 'NEUTRAL';
      }

      // JUMPING JACKS
      const handsAboveHead = lw && rw && lw.y < ls.y && rw.y < rs.y;
      const legsWide = lk && rk && Math.abs(lk.x - rk.x) > shoulderWidth * 1.5;
      if (states.current.JACK === 'NEUTRAL' && handsAboveHead && legsWide && (neutralHipY - currentHipsY > unit * 0.2)) {
        states.current.JACK = 'ACTIVE';
        const handHeight = (lw.y + rw.y) / 2;
        const isFullExtension = handHeight < nose.y; 
        onPostureEventRef.current({ exercise: 'JACK', quality: isFullExtension ? 'GOOD' : 'POOR' });
      } else if (states.current.JACK === 'ACTIVE' && !handsAboveHead && !legsWide) {
        states.current.JACK = 'NEUTRAL';
      }

      // RUNNING (Impulse)
      const leftLift = neutralHipY - lk.y;
      const rightLift = neutralHipY - rk.y;
      if (leftLift > unit * 0.1) kneeCycle.current.leftMax = Math.max(kneeCycle.current.leftMax, leftLift);
      if (rightLift > unit * 0.1) kneeCycle.current.rightMax = Math.max(kneeCycle.current.rightMax, rightLift);
      if (leftLift > unit * 0.3 && !kneeCycle.current.leftDone) kneeCycle.current.leftDone = true;
      if (rightLift > unit * 0.3 && kneeCycle.current.leftDone && !kneeCycle.current.rightDone) kneeCycle.current.rightDone = true;
      if (kneeCycle.current.leftDone && kneeCycle.current.rightDone) {
        triggerRun = true;
        const symmetryError = Math.abs(kneeCycle.current.leftMax - kneeCycle.current.rightMax);
        const isSymmetric = symmetryError < unit * 0.15;
        onPostureEventRef.current({ exercise: 'RUN', quality: isSymmetric ? 'GOOD' : 'POOR' });
        kneeCycle.current = { leftDone: false, rightDone: false, leftMax: 0, rightMax: 0 };
      }

      // --- 2. Action Consolidation Logic (Fixes Rubberbanding/Stutter) ---
      
      // Update Impulse Timer (Holds state for quick actions)
      if (triggerRun) {
        impulseTimer.current = 0.5; // Sustain RUN for 500ms
        currentImpulse.current = 'RUN';
      } else if (triggerStepLeft) {
        impulseTimer.current = 0.3;
        currentImpulse.current = 'STEP_LEFT';
      } else if (triggerStepRight) {
        impulseTimer.current = 0.3;
        currentImpulse.current = 'STEP_RIGHT';
      }

      if (impulseTimer.current > 0) {
        impulseTimer.current -= dt;
        if (impulseTimer.current <= 0) currentImpulse.current = null;
      }

      // Determine Winner
      let dominantAction: CharacterAction = 'IDLE';

      if (currentImpulse.current) {
        dominantAction = currentImpulse.current;
      } else if (states.current.JUMP === 'ACTIVE') {
        dominantAction = 'JUMP';
      } else if (states.current.SQUAT === 'ACTIVE') {
        dominantAction = 'SQUAT';
      } else if (states.current.PUSHUP === 'ACTIVE') {
        dominantAction = 'PUSHUP';
      } else if (states.current.JACK === 'ACTIVE') {
        dominantAction = 'JACK';
      }

      // Send only on CHANGE (Fixes React Render Thrashing)
      if (dominantAction !== lastSentAction.current) {
        onActionDetectedRef.current(dominantAction);
        lastSentAction.current = dominantAction;
      }
    };

    const init = async () => {
      // Hardware Release Buffer
      await new Promise(r => setTimeout(r, 300));
      
      if (!isMounted.current) return;
      if (!window.Pose) return;

      const pose = new window.Pose({
        locateFile: (file: string) => `https://cdn.jsdelivr.net/npm/@mediapipe/pose@0.5.1675469404/${file}`,
      });
      pose.setOptions({ modelComplexity: 0, smoothLandmarks: true, minDetectionConfidence: 0.5, minTrackingConfidence: 0.5 });
      pose.onResults(onResults);
      poseInstance.current = pose;

      try {
        const stream = await navigator.mediaDevices.getUserMedia({ 
            video: { 
                width: { ideal: 640 }, 
                height: { ideal: 480 }, 
                frameRate: { ideal: 30 } 
            } 
        });
        
        if (videoRef.current && isMounted.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.muted = true;
          videoRef.current.play().catch(e => console.error("Video play error:", e));
          
          // DECOUPLED LOOP 1: VISUALS (Low Latency)
          const renderLoop = () => {
            if (!isMounted.current || !videoRef.current) return;
            const canvas = canvasRef.current;
            const ctx = canvas?.getContext('2d');
            
            if (ctx && videoRef.current.readyState >= 2) {
              // DYNAMIC RESIZE: Update canvas to match source video dimensions
              // This prevents stretching if camera delivers a different aspect ratio than assumed
              if (canvas!.width !== videoRef.current.videoWidth || canvas!.height !== videoRef.current.videoHeight) {
                canvas!.width = videoRef.current.videoWidth;
                canvas!.height = videoRef.current.videoHeight;
              }

              ctx.save();
              ctx.clearRect(0, 0, canvas!.width, canvas!.height);
              ctx.scale(-1, 1); ctx.translate(-canvas!.width, 0);
              ctx.globalAlpha = 0.9; 
              ctx.drawImage(videoRef.current, 0, 0, canvas!.width, canvas!.height);
              if (lastLandmarks.current && window.drawConnectors) {
                const mirrored = lastLandmarks.current.map((p: any) => ({ ...p, x: 1 - p.x }));
                window.drawConnectors(ctx, mirrored, window.POSE_CONNECTIONS, { color: '#0ea5e9', lineWidth: 3 });
              }
              ctx.restore();
            }
            renderRequestRef.current = requestAnimationFrame(renderLoop);
          };

          // DECOUPLED LOOP 2: INFERENCE (Zero-Copy)
          const inferenceLoop = async () => {
            if (!isMounted.current || !poseInstance.current || !videoRef.current) return;
            
            // Check readyState to avoid errors on uninitialized video
            if (!isProcessing.current && videoRef.current.readyState >= 2) {
              isProcessing.current = true;
              try {
                // LATENCY FIX: Send video element directly, skipping canvas draw
                await poseInstance.current.send({ image: videoRef.current });
              } catch (e) {
                console.error("Pose inference error:", e);
              } finally {
                isProcessing.current = false;
              }
            }
            inferenceRequestRef.current = requestAnimationFrame(inferenceLoop);
          };

          renderRequestRef.current = requestAnimationFrame(renderLoop);
          inferenceRequestRef.current = requestAnimationFrame(inferenceLoop);
        }
      } catch (err) {
        console.error("Camera access failed in WorkoutEngine:", err);
      }
    };
    
    init();
    
    return () => { 
      isMounted.current = false; 
      cancelAnimationFrame(renderRequestRef.current);
      cancelAnimationFrame(inferenceRequestRef.current);
      if (poseInstance.current) {
        poseInstance.current.close();
        poseInstance.current = null;
      }
    };
  }, []); 

  return null;
};
