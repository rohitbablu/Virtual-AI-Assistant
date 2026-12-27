import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { FaCamera, FaArrowLeft } from 'react-icons/fa'
import { MdOutlineCameraAlt } from 'react-icons/md'

function Camera() {
    const navigate = useNavigate()

    const videoRef = useRef(null)
    const streamRef = useRef(null)

    const [cameraActive, setCameraActive] = useState(false)
    const [photo, setPhoto] = useState(null)
    const [error, setError] = useState('')
    const [loading, setLoading] = useState(false)

    // START CAMERA
    const startCamera = async () => {
        try {
            setError('')
            setLoading(true)

            if (!navigator.mediaDevices?.getUserMedia) {
                throw new Error(
                    'Camera is not supported in this browser.'
                )
            }

            const stream =
                await navigator.mediaDevices.getUserMedia({
                    video: {
                        facingMode: 'user',
                        width: { ideal: 1280 },
                        height: { ideal: 720 }
                    },
                    audio: false
                })

            streamRef.current = stream

            if (videoRef.current) {
                videoRef.current.srcObject = stream
                await videoRef.current.play()
            }

            setCameraActive(true)

        } catch (err) {
            console.error('Camera error:', err)

            if (err.name === 'NotAllowedError') {
                setError(
                    'Camera permission denied. Please allow camera access.'
                )
            } else if (err.name === 'NotFoundError') {
                setError('No camera was found on your device.')
            } else {
                setError(err.message || 'Unable to start camera.')
            }

        } finally {
            setLoading(false)
        }
    }

    // STOP CAMERA
    const stopCamera = () => {
        if (streamRef.current) {
            streamRef.current.getTracks().forEach(track => {
                track.stop()
            })

            streamRef.current = null
        }

        if (videoRef.current) {
            videoRef.current.srcObject = null
        }

        setCameraActive(false)
    }

    // CAPTURE PHOTO
    const capturePhoto = () => {
        const video = videoRef.current

        if (!video || video.videoWidth === 0) {
            setError('Camera is not ready. Please try again.')
            return
        }

        const canvas = document.createElement('canvas')

        canvas.width = video.videoWidth
        canvas.height = video.videoHeight

        const context = canvas.getContext('2d')

        context.drawImage(
            video,
            0,
            0,
            canvas.width,
            canvas.height
        )

        const image = canvas.toDataURL('image/jpeg', 0.9)

        setPhoto(image)
        setError('')
    }

    // CLEANUP CAMERA WHEN PAGE CLOSES
    useEffect(() => {
        return () => {
            if (streamRef.current) {
                streamRef.current.getTracks().forEach(track => {
                    track.stop()
                })
            }
        }
    }, [])

    return (
        <main className="min-h-screen w-full bg-gradient-to-b from-[#121254] to-black px-5 py-8 text-white">

            {/* HEADER */}
            <div className="mx-auto flex max-w-5xl items-center justify-between">

                <button
                    onClick={() => navigate('/')}
                    className="flex items-center gap-2 rounded-full bg-white px-5 py-3 font-semibold text-black hover:bg-blue-200"
                >
                    <FaArrowLeft />
                    Back to Jarvis
                </button>

                <h1 className="text-xl font-bold sm:text-3xl">
                    Jarvis Camera
                </h1>

            </div>

            {/* CAMERA SECTION */}
            <section className="mx-auto mt-10 max-w-4xl">

                <div className="overflow-hidden rounded-2xl border border-white/20 bg-black shadow-2xl">

                    {/* LIVE VIDEO */}
                    <video
                        ref={videoRef}
                        autoPlay
                        muted
                        playsInline
                        className={`aspect-video w-full object-cover ${
                            cameraActive ? 'block' : 'hidden'
                        }`}
                    />

                    {/* CAMERA IDLE SCREEN */}
                    {!cameraActive && (
                        <div className="flex aspect-video flex-col items-center justify-center gap-4 bg-[#080824]">

                            <MdOutlineCameraAlt
                                className="text-7xl text-blue-400"
                            />

                            <p className="text-lg text-white/70">
                                Camera is currently off
                            </p>

                        </div>
                    )}

                </div>

                {/* CAMERA CONTROLS */}
                <div className="mt-6 flex flex-wrap justify-center gap-4">

                    {!cameraActive ? (

                        <button
                            onClick={startCamera}
                            disabled={loading}
                            className="rounded-full bg-blue-600 px-7 py-3 font-semibold hover:bg-blue-500 disabled:opacity-50"
                        >
                            {loading ? 'Starting...' : 'Start Camera'}
                        </button>

                    ) : (
                        <>
                            <button
                                onClick={capturePhoto}
                                className="flex items-center gap-2 rounded-full bg-green-600 px-7 py-3 font-semibold hover:bg-green-500"
                            >
                                <FaCamera />
                                Capture Photo
                            </button>

                            <button
                                onClick={stopCamera}
                                className="rounded-full bg-red-600 px-7 py-3 font-semibold hover:bg-red-500"
                            >
                                Stop Camera
                            </button>
                        </>
                    )}

                </div>

                {/* ERROR */}
                {error && (
                    <p className="mt-5 text-center text-red-300">
                        {error}
                    </p>
                )}

                {/* CAPTURED PHOTO */}
                {photo && (
                    <div className="mt-10">

                        <h2 className="mb-4 text-center text-2xl font-bold">
                            Captured Photo
                        </h2>

                        <img
                            src={photo}
                            alt="Captured from Jarvis camera"
                            className="mx-auto max-h-[450px] rounded-2xl border border-white/20 object-contain"
                        />

                        <div className="mt-5 flex flex-wrap justify-center gap-4">

                            <a
                                href={photo}
                                download="jarvis-photo.jpg"
                                className="rounded-full bg-blue-600 px-6 py-3 font-semibold hover:bg-blue-500"
                            >
                                Download Photo
                            </a>

                            <button
                                onClick={() => setPhoto(null)}
                                className="rounded-full bg-gray-600 px-6 py-3 font-semibold hover:bg-gray-500"
                            >
                                Remove Photo
                            </button>

                        </div>

                    </div>
                )}

            

            </section>

        </main>
    )
}

export default Camera