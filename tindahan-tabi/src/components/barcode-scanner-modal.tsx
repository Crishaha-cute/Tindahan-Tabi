import { useEffect, useRef, useState, type FormEvent } from 'react'
import { BrowserMultiFormatReader, type IScannerControls } from '@zxing/browser'
import { BarcodeFormat, DecodeHintType } from '@zxing/library'
import { Barcode, Camera, Flashlight, RefreshCw, X } from 'lucide-react'
import './barcode-scanner-modal.css'

type ExtendedCapabilities = MediaTrackCapabilities & {
  zoom?: { min: number; max: number; step: number }
  focusMode?: string[]
  torch?: boolean
}

type ExtendedConstraintSet = MediaTrackConstraintSet & {
  zoom?: number
  focusMode?: string
  torch?: boolean
}

type BarcodeScannerModalProps = {
  open: boolean
  title?: string
  onClose: () => void
  onDetected: (code: string) => void
}

const REQUIRED_CONSENSUS_READS = 3
const CONSENSUS_WINDOW_MS = 1500

function hasValidGs1CheckDigit(digits: string): boolean {
  const numbers = digits.split('').map(Number)
  const checkDigit = numbers[numbers.length - 1]
  let sum = 0
  for (let i = numbers.length - 2, pos = 0; i >= 0; i--, pos++) {
    sum += numbers[i] * (pos % 2 === 0 ? 3 : 1)
  }
  const expected = (10 - (sum % 10)) % 10
  return checkDigit === expected
}

function isValidScannedBarcode(text: string, format: BarcodeFormat): boolean {
  if (format === BarcodeFormat.EAN_13) {
    return /^\d{13}$/.test(text) && hasValidGs1CheckDigit(text)
  }
  if (format === BarcodeFormat.EAN_8) {
    return /^\d{8}$/.test(text) && hasValidGs1CheckDigit(text)
  }
  if (format === BarcodeFormat.UPC_A) {
    return /^\d{12}$/.test(text) && hasValidGs1CheckDigit(text)
  }
  if (format === BarcodeFormat.UPC_E) {
    return /^\d{8}$/.test(text)
  }
  return text.length >= 3
}

export default function BarcodeScannerModal({
  open,
  title = 'Scan Barcode',
  onClose,
  onDetected,
}: BarcodeScannerModalProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const controlsRef = useRef<IScannerControls | null>(null)
  const trackRef = useRef<MediaStreamTrack | null>(null)
  const detectedRef = useRef(false)
  const recentReadRef = useRef<{ code: string; format: BarcodeFormat; count: number; lastSeen: number } | null>(null)
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([])
  const [selectedDeviceIndex, setSelectedDeviceIndex] = useState(0)
  const [status, setStatus] = useState<'starting' | 'scanning' | 'error'>('starting')
  const [errorMessage, setErrorMessage] = useState('')
  const [manualCode, setManualCode] = useState('')
  const [torchSupported, setTorchSupported] = useState(false)
  const [torchOn, setTorchOn] = useState(false)
  const [digitalZoom, setDigitalZoom] = useState(false)

  useEffect(() => {
    if (!open) return

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [open, onClose])

  useEffect(() => {
    if (!open) {
      controlsRef.current?.stop()
      controlsRef.current = null
      return
    }

    let cancelled = false
    detectedRef.current = false
    recentReadRef.current = null
    setStatus('starting')
    setErrorMessage('')
    setTorchSupported(false)
    setTorchOn(false)
    setDigitalZoom(false)

    async function startScanner() {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setStatus('error')
        setErrorMessage(
          'Camera access is unavailable in this browser context. Make sure you are using HTTPS (like ngrok) or localhost and grant camera permission.',
        )
        return
      }

      const hints = new Map()
      hints.set(DecodeHintType.TRY_HARDER, true)
      hints.set(DecodeHintType.POSSIBLE_FORMATS, [
        BarcodeFormat.EAN_13,
        BarcodeFormat.EAN_8,
        BarcodeFormat.UPC_A,
        BarcodeFormat.UPC_E,
        BarcodeFormat.CODE_128,
        BarcodeFormat.CODE_39,
        BarcodeFormat.QR_CODE,
      ])
      const reader = new BrowserMultiFormatReader(hints, {
        delayBetweenScanAttempts: 100,
      })

      try {
        const videoInputDevices = await BrowserMultiFormatReader.listVideoInputDevices()
        if (cancelled) return

        // Prefer back/environment cameras first when listing devices
        const orderedDevices = [...videoInputDevices].sort((a, b) => {
          const aBack = /back|rear|environment/i.test(a.label) ? 0 : 1
          const bBack = /back|rear|environment/i.test(b.label) ? 0 : 1
          return aBack - bBack
        })
        setDevices(orderedDevices)

        const videoEl = videoRef.current
        if (!videoEl) return

        const deviceId =
          orderedDevices.length > 0
            ? orderedDevices[selectedDeviceIndex % orderedDevices.length]?.deviceId
            : undefined

        const videoConstraints: MediaTrackConstraints = {
          width: { ideal: 1920, min: 1280 },
          height: { ideal: 1080, min: 720 },
          frameRate: { ideal: 30 },
          ...(deviceId
            ? { deviceId: { exact: deviceId } }
            : { facingMode: { ideal: 'environment' } }),
        }

        const controls = await reader.decodeFromConstraints(
          { video: videoConstraints },
          videoEl,
          (result) => {
            if (cancelled || detectedRef.current || !result) return
            const text = result.getText().trim()
            const format = result.getBarcodeFormat()
            if (!text || !isValidScannedBarcode(text, format)) return

            const now = Date.now()
            const prev = recentReadRef.current
            if (
              prev &&
              prev.code === text &&
              prev.format === format &&
              now - prev.lastSeen <= CONSENSUS_WINDOW_MS
            ) {
              prev.count += 1
              prev.lastSeen = now
            } else {
              recentReadRef.current = { code: text, format, count: 1, lastSeen: now }
            }

            if ((recentReadRef.current?.count ?? 0) < REQUIRED_CONSENSUS_READS) {
              return
            }

            detectedRef.current = true
            controlsRef.current?.stop()
            controlsRef.current = null
            trackRef.current = null
            onDetected(text)
            onClose()
          },
        )

        if (cancelled) {
          controls.stop()
          return
        }

        controlsRef.current = controls
        setStatus('scanning')

        // Optimize focus and zoom on the active camera track
        const stream = videoEl.srcObject as MediaStream | null
        const track = stream?.getVideoTracks()[0] ?? null
        trackRef.current = track

        if (track && typeof track.getCapabilities === 'function') {
          try {
            const caps = track.getCapabilities() as ExtendedCapabilities
            const advanced: ExtendedConstraintSet[] = []

            if (caps.focusMode?.includes('continuous')) {
              advanced.push({ focusMode: 'continuous' })
            }
            if (caps.zoom) {
              const targetZoom = Math.min(
                caps.zoom.max,
                Math.max(caps.zoom.min, 1.5),
              )
              advanced.push({ zoom: targetZoom })
            } else {
              setDigitalZoom(true)
            }
            if (caps.torch) {
              setTorchSupported(true)
            }

            if (advanced.length > 0) {
              await track.applyConstraints({ advanced })
            }
          } catch {
            // Fallback to gentle CSS zoom if camera rejects advanced constraints
            setDigitalZoom(true)
          }
        } else {
          setDigitalZoom(true)
        }
      } catch (error) {
        if (cancelled) return
        console.error('Barcode scanner error:', error)
        setStatus('error')
        setErrorMessage(
          'Unable to start camera. Please allow camera permission in your browser and try again.',
        )
      }
    }

    void startScanner()

    return () => {
      cancelled = true
      controlsRef.current?.stop()
      controlsRef.current = null
      trackRef.current = null
    }
  }, [open, selectedDeviceIndex, onDetected, onClose])

  if (!open) return null

  const handleManualSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const code = manualCode.trim()
    if (!code) return
    onDetected(code)
    setManualCode('')
    onClose()
  }

  const toggleTorch = async () => {
    const track = trackRef.current
    if (!track || !torchSupported) return
    const next = !torchOn
    try {
      const constraint: ExtendedConstraintSet = { torch: next }
      await track.applyConstraints({ advanced: [constraint] })
      setTorchOn(next)
    } catch {
      // Ignore if device rejects torch toggle
    }
  }

  return (
    <div
      className="barcode-modal__backdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div
        className="barcode-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="barcode-modal-title"
      >
        <header className="barcode-modal__header">
          <div className="barcode-modal__title">
            <Barcode size={20} aria-hidden="true" />
            <h2 id="barcode-modal-title">{title}</h2>
          </div>
          <div className="barcode-modal__header-actions">
            {torchSupported && (
              <button
                type="button"
                className={`barcode-modal__icon-btn ${torchOn ? 'is-active' : ''}`}
                onClick={() => void toggleTorch()}
                title={torchOn ? 'Turn off flashlight' : 'Turn on flashlight'}
                aria-label={torchOn ? 'Turn off flashlight' : 'Turn on flashlight'}
              >
                <Flashlight size={17} aria-hidden="true" />
              </button>
            )}
            {devices.length > 1 && (
              <button
                type="button"
                className="barcode-modal__icon-btn"
                onClick={() => setSelectedDeviceIndex((idx) => idx + 1)}
                title="Switch camera"
                aria-label="Switch camera"
              >
                <RefreshCw size={17} aria-hidden="true" />
              </button>
            )}
            <button
              type="button"
              className="barcode-modal__icon-btn"
              onClick={onClose}
              title="Close scanner"
              aria-label="Close scanner"
            >
              <X size={19} aria-hidden="true" />
            </button>
          </div>
        </header>

        <div className="barcode-modal__viewport">
          <video
            ref={videoRef}
            className={`barcode-modal__video ${digitalZoom ? 'is-zoomed' : ''}`}
            playsInline
            muted
          />

          {status === 'starting' && (
            <div className="barcode-modal__overlay">
              <Camera size={28} aria-hidden="true" />
              <span>Starting camera…</span>
            </div>
          )}

          {status === 'scanning' && (
            <div className="barcode-modal__reticle" aria-hidden="true">
              <div className="barcode-modal__frame">
                <span className="barcode-modal__laser" />
              </div>
              <p>Align the barcode inside the frame</p>
            </div>
          )}

          {status === 'error' && (
            <div className="barcode-modal__overlay barcode-modal__overlay--error" role="alert">
              <Camera size={28} aria-hidden="true" />
              <p>{errorMessage}</p>
            </div>
          )}
        </div>

        <form className="barcode-modal__manual" onSubmit={handleManualSubmit}>
          <input
            type="text"
            value={manualCode}
            onChange={(event) => setManualCode(event.target.value)}
            placeholder="Or type / paste barcode number…"
            aria-label="Manual barcode input"
          />
          <button type="submit" disabled={!manualCode.trim()}>
            Use Code
          </button>
        </form>
      </div>
    </div>
  )
}
