"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, Camera, RefreshCw, Video, Wand2, X } from "lucide-react";
import StripEditor, { type EditorTab } from "./editor/StripEditor";
import { saveBlob } from "./editor/exportStrip";
import { DEFAULT_DESIGN, NEUTRAL_ADJUSTMENTS, PHOTO_RATIO } from "./presets";
import type { Decoration, Design, FrameSize, Photo } from "./types";
import "./booth.css";

type View = "booth" | "capture" | "editor";

type Capture = {
  current: number;
  total: number;
  retake: boolean;
  shots: string[];
  done: boolean;
};

const EXIT_MS = 300;

export default function PhotoBooth() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const cancelButtonRef = useRef<HTMLButtonElement>(null);
  /** Bumped to abandon whatever capture is in flight. */
  const runRef = useRef(0);
  const originRef = useRef<"booth" | "editor">("booth");
  const mountedRef = useRef(true);

  const [view, setView] = useState<View>("booth");
  const [closing, setClosing] = useState(false);
  const [capture, setCapture] = useState<Capture>({ current: 0, total: 4, retake: false, shots: [], done: false });
  const [countdown, setCountdown] = useState<number | null>(null);
  const [flash, setFlash] = useState(0);

  const [cameraReady, setCameraReady] = useState(false);
  const [status, setStatus] = useState("Allow camera access to start your session.");
  const [error, setError] = useState("");
  const [liveBlob, setLiveBlob] = useState<Blob | null>(null);
  const [liveUnavailable, setLiveUnavailable] = useState(false);

  // Adjustable settings
  const [shotCount, setShotCount] = useState(4);
  const [timerSeconds, setTimerSeconds] = useState(3);

  // Editor state lives here so it survives retakes.
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [design, setDesign] = useState<Design>(DEFAULT_DESIGN);
  const [decorations, setDecorations] = useState<Decoration[]>([]);
  const [editorTab, setEditorTab] = useState<EditorTab>("frame");

  const immersive = view === "capture";

  const stopRecorder = useCallback((discard: boolean) => {
    const recorder = recorderRef.current;
    if (!recorder) return;
    if (discard) recorder.onstop = null;
    if (recorder.state === "recording") recorder.stop();
    recorderRef.current = null;
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      // eslint-disable-next-line react-hooks/exhaustive-deps -- a run counter, not a DOM ref
      runRef.current++;
      stopRecorder(true);
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    };
  }, [stopRecorder]);

  async function enableCamera() {
    setError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      if (!mountedRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return false;
      }
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraReady(true);
      setStatus("Camera ready. Adjust your settings and start!");
      return true;
    } catch {
      setError("Camera access was blocked or is unavailable. Check your browser permissions and try again.");
      return false;
    }
  }

  function turnOffCamera() {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setCameraReady(false);
    setStatus("Camera turned off.");
  }

  function takeSnapshot(): string | null {
    const video = videoRef.current;
    if (!video || video.readyState < 2) return null;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    const context = canvas.getContext("2d");
    if (!context) return null;
    // Mirror the image like a selfie camera.
    context.translate(canvas.width, 0);
    context.scale(-1, 1);
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.92);
  }

  const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

  /** Counts down, then takes a photo. Resolves to null if the run was cancelled or failed. */
  async function countdownAndShoot(run: number) {
    for (let number = timerSeconds; number >= 1; number--) {
      setCountdown(number);
      await wait(1000);
      if (run !== runRef.current) return null;
    }
    setCountdown(null);
    const photo = takeSnapshot();
    if (!photo) {
      setError("The camera did not deliver a picture. Please try again.");
      cancelCapture();
      return null;
    }
    setFlash((value) => value + 1);
    return photo;
  }

  function startVideoRecording() {
    const stream = streamRef.current;
    if (!stream || typeof MediaRecorder === "undefined") return false;
    const mimeType = ["video/mp4;codecs=h264", "video/webm;codecs=vp9", "video/webm"]
      .find((type) => MediaRecorder.isTypeSupported(type));
    try {
      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      const chunks: Blob[] = [];
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunks.push(event.data);
      };
      recorder.onstop = () => {
        if (chunks.length === 0) {
          setLiveUnavailable(true);
          return;
        }
        setLiveBlob(new Blob(chunks, { type: recorder.mimeType || chunks[0].type || "video/webm" }));
      };
      recorder.start(250);
      recorderRef.current = recorder;
      return true;
    } catch {
      return false;
    }
  }

  function openCapture(origin: "booth" | "editor", next: Capture) {
    originRef.current = origin;
    setError("");
    setClosing(false);
    setCountdown(null);
    setFlash(0);
    setCapture(next);
    setView("capture");
    return ++runRef.current;
  }

  /** Plays the exit animation, then switches screens. */
  async function leaveCapture(run: number, to: View) {
    setClosing(true);
    await wait(EXIT_MS);
    if (run !== runRef.current) return;
    setClosing(false);
    setView(to);
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function cancelCapture() {
    const run = ++runRef.current;
    stopRecorder(true);
    setCountdown(null);
    setStatus("Photo session cancelled.");
    void leaveCapture(run, originRef.current);
  }

  async function startSession() {
    if (!streamRef.current || immersive) return;
    const run = openCapture("booth", { current: 0, total: shotCount, retake: false, shots: [], done: false });
    void videoRef.current?.play().catch(() => {});
    const recording = startVideoRecording();
    const taken: string[] = [];

    for (let index = 0; index < shotCount; index++) {
      setCapture((current) => ({ ...current, current: index }));
      const photo = await countdownAndShoot(run);
      if (!photo) return;
      taken.push(photo);
      setCapture((current) => ({ ...current, shots: [...taken] }));
      await wait(800);
      if (run !== runRef.current) return;
    }

    // Only now replace the previous session, so cancelling keeps it intact.
    const session = Date.now();
    setPhotos(taken.map((src, index) => ({ ...NEUTRAL_ADJUSTMENTS, id: `${session}-${index}`, src, included: true })));
    setLiveBlob(null);
    setLiveUnavailable(!recording);
    stopRecorder(false);
    setEditorTab("frame");
    setStatus("Your photo session is complete!");
    setCapture((current) => ({ ...current, done: true }));
    await wait(700);
    if (run === runRef.current) await leaveCapture(run, "editor");
  }

  async function retakePhoto(id: string) {
    const index = photos.findIndex((photo) => photo.id === id);
    if (index < 0 || immersive) return;
    const run = openCapture("editor", { current: index, total: photos.length, retake: true, shots: [], done: false });

    if (streamRef.current) {
      void videoRef.current?.play().catch(() => {});
    } else {
      const enabled = await enableCamera();
      if (run !== runRef.current) return;
      if (!enabled) {
        setView("editor");
        return;
      }
      await wait(800); // let exposure settle
      if (run !== runRef.current) return;
    }

    const src = await countdownAndShoot(run);
    if (!src) return;
    setPhotos((current) => current.map((photo) => (photo.id === id ? { ...photo, src, included: true } : photo)));
    setCapture((current) => ({ ...current, done: true }));
    await wait(700);
    if (run === runRef.current) await leaveCapture(run, "editor");
  }

  // While capturing: lock page scroll, focus Cancel, and let Escape leave.
  const cancelRef = useRef(cancelCapture);
  useEffect(() => { cancelRef.current = cancelCapture; });

  useEffect(() => {
    if (!immersive) return;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    cancelButtonRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") cancelRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [immersive]);

  function changeShotCount(value: number) {
    setShotCount(value);
    setPhotos([]);
    setLiveBlob(null);
    setStatus("Settings updated. Start a new session!");
  }

  function downloadLive() {
    if (!liveBlob) return;
    saveBlob(liveBlob, liveBlob.type.includes("mp4") ? "snapbooth-live-moment.mp4" : "snapbooth-live-moment.webm");
  }

  return (
    <main className="page-shell booth-shell">
      <header className="site-header" inert={immersive}>
        <Link href="/" className="brand">
          <span className="brand-mark"><Camera size={18} /></span>
          snapbooth<span style={{ color: "#c18495" }}>.</span>
        </Link>
        <Link href="/" className="text-link">
          <ArrowLeft size={14} style={{ display: "inline", verticalAlign: "middle" }} /> Back home
        </Link>
      </header>

      {/* Stays mounted while editing so the camera element is ready for retakes. */}
      <section className="booth-layout" hidden={view === "editor"}>
        <div className="booth-intro" inert={immersive}>
          <span className="eyebrow"><Video size={13} /> THE PHOTO STUDIO</span>
          <h1>Make a little <em>moment.</em></h1>
          <p>Take your photos, then dress up your strip with colours, stickers and words until it feels like you.</p>
          <div className="booth-tip">
            <span>✦</span>
            <div>
              <strong>A tiny tip</strong>
              <br />
              Find a bright spot, frame your shot, and let the countdown do its thing.
            </div>
          </div>
        </div>

        <div className="studio-card">
          <div className="studio-topline" inert={immersive}>
            <span>YOUR BOOTH</span>
            <span className="live-indicator"><i /> {cameraReady ? "CAMERA READY" : "STUDIO"}</span>
          </div>

          <div
            className={`camera-host${immersive ? " is-immersive" : ""}${closing ? " is-closing" : ""}${capture.retake ? " is-retake" : ""}`}
            role={immersive ? "dialog" : undefined}
            aria-modal={immersive || undefined}
            aria-label={immersive ? "Photo capture" : undefined}
          >
            <div className="capture-top">
              {immersive && (
                <>
                  <div className="capture-progress">
                    <strong aria-live="polite">
                      {capture.retake ? "Retaking photo" : "Photo"} {capture.current + 1} of {capture.total}
                    </strong>
                    <div className="progress-dots" aria-hidden="true">
                      {Array.from({ length: capture.total }, (_, index) => (
                        <i key={index} className={index === capture.current ? "is-current" : !capture.retake && index < capture.current ? "is-done" : ""} />
                      ))}
                    </div>
                  </div>
                  <button ref={cancelButtonRef} type="button" className="capture-cancel" onClick={cancelCapture} disabled={capture.done || closing}>
                    <X size={15} /> Cancel
                  </button>
                </>
              )}
            </div>

            <div className="camera-stage" style={immersive ? ({ "--photo-ratio": PHOTO_RATIO } as React.CSSProperties) : undefined}>
              <video ref={videoRef} className="camera-video" muted playsInline />
              {!cameraReady && (
                <div className="camera-empty">
                  <span className="camera-icon"><Camera size={30} /></span>
                  <strong>{immersive ? "Starting your camera…" : "Your camera goes here"}</strong>
                  <small>Camera access stays in your browser.</small>
                </div>
              )}
              {countdown !== null && (
                <div className="countdown-overlay">
                  <span key={countdown}>{countdown}</span>
                  <small>GET READY!</small>
                </div>
              )}
              {flash > 0 && immersive && <div key={flash} className="shutter-flash" />}
              <div className="camera-corner corner-tl" />
              <div className="camera-corner corner-tr" />
              <div className="camera-corner corner-bl" />
              <div className="camera-corner corner-br" />
            </div>

            <div className="capture-bottom">
              {immersive && !capture.retake && (
                <div className="capture-thumbs">
                  {Array.from({ length: capture.total }, (_, index) => (
                    <div key={index}>
                      {capture.shots[index]
                        // eslint-disable-next-line @next/next/no-img-element -- local data URL
                        ? <img src={capture.shots[index]} alt={`Captured photo ${index + 1}`} />
                        : <span>{index + 1}</span>}
                    </div>
                  ))}
                </div>
              )}
              {immersive && (
                <p>{capture.done ? "Lovely! Opening the editor…" : countdown === null ? "Nice one. Next pose!" : "Look at the camera and hold your pose."}</p>
              )}
            </div>
          </div>

          <div inert={immersive}>
            <p className="booth-status" aria-live="polite">{status}</p>
            {error && <p className="booth-error" role="alert">{error}</p>}

            <div className="booth-settings">
              <h3>Customize your session</h3>
              <div className="setting-row">
                <label htmlFor="shot-count">Number of frames</label>
                <select id="shot-count" value={shotCount} onChange={(event) => changeShotCount(Number(event.target.value))}>
                  {[2, 3, 4, 5, 6].map((number) => <option key={number} value={number}>{number} frames</option>)}
                </select>
              </div>
              <div className="setting-row">
                <label htmlFor="timer-seconds">Countdown timer</label>
                <select id="timer-seconds" value={timerSeconds} onChange={(event) => setTimerSeconds(Number(event.target.value))}>
                  <option value={3}>3 seconds</option>
                  <option value={5}>5 seconds</option>
                  <option value={10}>10 seconds</option>
                </select>
              </div>
              <div className="setting-row">
                <label htmlFor="frame-size">Strip frame size</label>
                <select id="frame-size" value={design.frameSize} onChange={(event) => setDesign((current) => ({ ...current, frameSize: event.target.value as FrameSize }))}>
                  <option value="compact">Compact</option>
                  <option value="standard">Standard</option>
                  <option value="wide">Wide</option>
                </select>
              </div>
            </div>

            <div className="booth-actions">
              {!cameraReady ? (
                <button type="button" className="primary-button booth-button" onClick={enableCamera}>
                  <Camera size={16} /> Enable camera
                </button>
              ) : (
                <>
                  <button type="button" className="primary-button booth-button" onClick={startSession}>
                    <Camera size={16} /> Take Photos
                  </button>
                  <button type="button" className="secondary-button" onClick={turnOffCamera}>
                    <RefreshCw size={15} /> Turn off
                  </button>
                </>
              )}
              {photos.length > 0 && (
                <button type="button" className="secondary-button" onClick={() => setView("editor")}>
                  <Wand2 size={15} /> Customize
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {view === "editor" && (
        <StripEditor
          photos={photos}
          setPhotos={setPhotos}
          design={design}
          setDesign={setDesign}
          decorations={decorations}
          setDecorations={setDecorations}
          tab={editorTab}
          setTab={setEditorTab}
          liveBlob={liveBlob}
          liveUnavailable={liveUnavailable}
          onDownloadLive={downloadLive}
          onBack={() => setView("booth")}
          onRetake={retakePhoto}
          cameraError={error}
        />
      )}

      <p className="booth-disclaimer">
        Live moment downloads are MP4 when your browser supports it, otherwise WebM. They are short
        videos, not Apple-native Live Photos.
      </p>
    </main>
  );
}
