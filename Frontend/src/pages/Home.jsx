
import {
    useCallback,
    useContext,
    useEffect,
    useRef,
    useState
} from 'react'

import { userDataContext } from '../context/UserContext.jsx'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'

import aiImg from '../assets/ai.png'
import userImg from '../assets/user.png'

import { TiThMenu } from 'react-icons/ti'
import { RxCross2 } from 'react-icons/rx'

function Home() {

    const { userData, serverUrl, setUserData } =
        useContext(userDataContext)

    const navigate = useNavigate()

    const assistantName = userData?.assistantName || ''

    // ================= STATE =================

    const [userText, setUserText] = useState('')
    const [aiText, setAiText] = useState('')
    const [voiceError, setVoiceError] = useState('')

    const [ham, setHam] = useState(false)

    const [isListening, setIsListening] = useState(false)
    const [isVoiceDetected, setIsVoiceDetected] = useState(false)
    const [isProcessing, setIsProcessing] = useState(false)
    const [isSpeaking, setIsSpeaking] = useState(false)

    // ================= REFS =================

    const isMountedRef = useRef(false)

    const isSpeakingRef = useRef(false)
    const isProcessingRef = useRef(false)
    const isStartingRef = useRef(false)

    const hasGreetedRef = useRef(false)

    const mediaRecorderRef = useRef(null)
    const mediaStreamRef = useRef(null)

    const audioChunksRef = useRef([])

    const audioContextRef = useRef(null)
    const analyserRef = useRef(null)

    const silenceTimerRef = useRef(null)
    const recordingTimerRef = useRef(null)
    const restartTimerRef = useRef(null)

    const hasSpeechRef = useRef(false)
    const voiceFrameCountRef = useRef(0)

    const lastSpeechTimeRef = useRef(0)

    const recordingMimeTypeRef = useRef('audio/webm')

    const startListeningRef = useRef(null)

    // ================= LOGOUT =================

    const handleLogOut = async () => {

        try {

            await axios.get(
                `${serverUrl}/api/auth/logout`,
                { withCredentials: true }
            )

            setUserData(null)
            navigate('/signin')

        } catch (error) {

            console.error('Logout error:', error)

            setUserData(null)
            navigate('/signin')
        }
    }

    // ================= RESTART LISTENING =================

    const scheduleListening = useCallback(() => {

        window.clearTimeout(restartTimerRef.current)

        if (!isMountedRef.current) return

        restartTimerRef.current = window.setTimeout(() => {

            if (
                !isSpeakingRef.current &&
                !isProcessingRef.current
            ) {
                startListeningRef.current?.()
            }

        }, 500)

    }, [])

    // ================= TEXT TO SPEECH =================

    const speak = useCallback((text, language = 'hi-IN') => {

        if (!text || !window.speechSynthesis) {

            scheduleListening()
            return
        }

        window.speechSynthesis.cancel()

        const utterance = new SpeechSynthesisUtterance(text)

        utterance.lang = language
        utterance.rate = 1
        utterance.pitch = 1

        const voice = window.speechSynthesis
            .getVoices()
            .find(v => v.lang === language)

        if (voice) {
            utterance.voice = voice
        }

        isSpeakingRef.current = true

        utterance.onstart = () => {

            isSpeakingRef.current = true

            if (isMountedRef.current) {
                setIsSpeaking(true)
            }
        }

        utterance.onend = () => {

            isSpeakingRef.current = false

            if (isMountedRef.current) {

                setIsSpeaking(false)

                setAiText('')
                setUserText('')

                scheduleListening()
            }
        }

        utterance.onerror = (event) => {

            console.error(
                'Speech synthesis error:',
                event.error
            )

            isSpeakingRef.current = false

            if (isMountedRef.current) {

                setIsSpeaking(false)

                setAiText('')
                setUserText('')

                scheduleListening()
            }
        }

        window.speechSynthesis.speak(utterance)

    }, [scheduleListening])

    // ================= AUTOMATIC GREETING =================

    useEffect(() => {

        if (
            !userData?.name ||
            !assistantName ||
            hasGreetedRef.current
        ) {
            return
        }

        const greeting =
            `Hello ${userData.name}! How can I help you today?`

        hasGreetedRef.current = true

        setAiText(greeting)

        speak(greeting, 'hi-IN')

    }, [userData?.name, assistantName, speak])

    // ================= HANDLE ASSISTANT COMMANDS =================

    const handleCommand = useCallback(async (data) => {

        if (!data || typeof data.response !== 'string') {

            throw new Error(
                'The assistant returned an invalid response'
            )
        }

        const {
            type,
            userInput,
            response,
            appName
        } = data

        let url = null

        switch (type) {

 case 'camera_open': {
    console.log('Camera command detected:', data)

    setHam(false)
    setAiText(response || 'Opening camera...')

    // Stop listening before navigating away
    releaseMicrophone()

    navigate('/camera')
    return
}

            case 'google_search':

                url =
                    `https://www.google.com/search?q=${encodeURIComponent(userInput || '')}`

                break

            case 'instagram_open':

                url = 'https://www.instagram.com/'

                break

            case 'facebook_open':

                url = 'https://www.facebook.com/'

                break

            case 'calculator_open':

                url = 'https://www.google.com/search?q=calculator'

                break

            case 'weather-show':

                url = 'https://www.google.com/search?q=weather'

                break

            case 'youtube_search':
            case 'youtube_play':

                url =
                    `https://www.youtube.com/results?search_query=${encodeURIComponent(userInput || '')}`

                break

            case 'open_app': {

                const allowedApps = [
                    'whatsapp',
                    'spotify',
                    'vscode',
                    'chrome',
                    'notepad',
                    'calculator'
                ]

                if (!allowedApps.includes(appName?.toLowerCase())) {

                    throw new Error(
                        'This application is not supported.'
                    )
                }

                if (!window.jarvisApps) {

                    throw new Error(
                        'Please run Jarvis using Electron to open desktop applications.'
                    )
                }

                const result = await window.jarvisApps.open(
                    appName.toLowerCase()
                )

                if (!result?.success) {

                    throw new Error(
                        result?.message || `Unable to open ${appName}.`
                    )
                }

                break
            }

            case 'close_app': {

                const allowedApps = [
                    'whatsapp',
                    'spotify',
                    'vscode',
                    'chrome',
                    'notepad',
                    'calculator'
                ]

                if (!allowedApps.includes(appName?.toLowerCase())) {

                    throw new Error(
                        'This application is not supported.'
                    )
                }

                if (!window.jarvisApps) {

                    throw new Error(
                        'Please run Jarvis using Electron to close desktop applications.'
                    )
                }

                const confirmed = window.confirm(
                    `Are you sure you want to close ${appName}?`
                )

                if (!confirmed) {

                    const cancelMessage =
                        `Okay, I will keep ${appName} open.`

                    setAiText(cancelMessage)

                    speak(cancelMessage)

                    return
                }

                const result = await window.jarvisApps.close(
                    appName.toLowerCase()
                )

                if (!result?.success) {

                    throw new Error(
                        result?.message || `Unable to close ${appName}.`
                    )
                }

                break
            }

            default:
                break
        }

        if (url) {

            window.open(
                url,
                '_blank',
                'noopener,noreferrer'
            )
        }

        setAiText(response)

        speak(response)

    }, [speak,navigate])

    // ================= RELEASE MICROPHONE =================

    const releaseMicrophone = useCallback(() => {

        window.clearInterval(silenceTimerRef.current)
        window.clearTimeout(recordingTimerRef.current)

        if (mediaStreamRef.current) {

            mediaStreamRef.current
                .getTracks()
                .forEach(track => track.stop())

            mediaStreamRef.current = null
        }

        if (audioContextRef.current) {

            audioContextRef.current
                .close()
                .catch(console.error)

            audioContextRef.current = null
        }

        analyserRef.current = null
        mediaRecorderRef.current = null

    }, [])

    // ================= PROCESS AUDIO =================

    const processAudio = useCallback(async (audioBlob) => {

        if (!audioBlob || audioBlob.size === 0) {
            throw new Error('No audio was recorded.')
        }

        setIsProcessing(true)

        isProcessingRef.current = true

        setIsVoiceDetected(false)
        setVoiceError('')

        setAiText('Thinking...')

        try {

            const formData = new FormData()

            const mimeType =
                audioBlob.type || recordingMimeTypeRef.current

            const extension =
                mimeType.includes('mp4') ? 'mp4' : 'webm'

            formData.append(
                'audio',
                audioBlob,
                `recording.${extension}`
            )

            // STEP 1: TRANSCRIBE AUDIO

            const transcriptionResult = await axios.post(
                `${serverUrl}/api/user/transcribe-audio`,
                formData,
                {
                    withCredentials: true
                }
            )

            const command =
                transcriptionResult.data?.transcript?.trim()

            if (!command) {

                throw new Error(
                    'I could not understand your voice.'
                )
            }

            setUserText(command)

            setAiText('Thinking...')

            // STEP 2: ASK GEMINI ASSISTANT

          const result = await axios.post(
    `${serverUrl}/api/user/asktoassistant`,
    { command },
    {
        withCredentials: true
    }
)

console.log('Recognized voice:', command)
console.log('Gemini response:', result.data)
console.log('Detected intent:', result.data?.type)

await handleCommand(result.data)

        } catch (error) {

            console.error(
                'Voice assistant error:',
                error.response?.data || error.message
            )

            const message =
                error.response?.data?.message ||
                error.response?.data?.response ||
                error.message ||
                'Sorry, something went wrong.'

            if (isMountedRef.current) {

                setVoiceError(message)

                setAiText(message)

                speak(message)
            }

        } finally {

            isProcessingRef.current = false

            if (isMountedRef.current) {

                setIsProcessing(false)

                if (!isSpeakingRef.current) {
                    scheduleListening()
                }
            }
        }

    }, [
        serverUrl,
        handleCommand,
        speak,
        scheduleListening
    ])

    // ================= STOP RECORDING =================

    const stopAndProcess = useCallback(() => {

        const recorder = mediaRecorderRef.current

        if (!recorder || recorder.state === 'inactive') {
            return
        }

        window.clearInterval(silenceTimerRef.current)

        window.clearTimeout(recordingTimerRef.current)

        setIsListening(false)

        setIsVoiceDetected(false)

        recorder.stop()

    }, [])

    // ================= AUTOMATIC VOICE LISTENING =================

    const startListening = useCallback(async () => {

        if (
            !isMountedRef.current ||
            isStartingRef.current ||
            isProcessingRef.current ||
            isSpeakingRef.current ||
            mediaRecorderRef.current
        ) {
            return
        }

        if (
            !navigator.mediaDevices?.getUserMedia ||
            !window.MediaRecorder
        ) {

            setVoiceError(
                'Audio recording is not supported in this browser.'
            )

            return
        }

        isStartingRef.current = true

        try {

            setVoiceError('')

            const stream =
                await navigator.mediaDevices.getUserMedia({

                    audio: {
                        echoCancellation: true,
                        noiseSuppression: true,
                        autoGainControl: true
                    }
                })

            if (!isMountedRef.current) {

                stream.getTracks().forEach(track => track.stop())

                return
            }

            mediaStreamRef.current = stream

            audioChunksRef.current = []

            hasSpeechRef.current = false

            voiceFrameCountRef.current = 0

            lastSpeechTimeRef.current = 0

            // SUPPORTED AUDIO FORMATS

            const supportedTypes = [
                'audio/webm;codecs=opus',
                'audio/webm',
                'audio/mp4'
            ]

            const selectedType = supportedTypes.find(type =>
                MediaRecorder.isTypeSupported(type)
            )

            const recorder = selectedType
                ? new MediaRecorder(stream, {
                    mimeType: selectedType
                })
                : new MediaRecorder(stream)

            recordingMimeTypeRef.current =
                recorder.mimeType || 'audio/webm'

            mediaRecorderRef.current = recorder

            // AUDIO CONTEXT

            const AudioContextClass =
                window.AudioContext || window.webkitAudioContext

            const audioContext = new AudioContextClass()

            audioContextRef.current = audioContext

            await audioContext.resume()

            const source =
                audioContext.createMediaStreamSource(stream)

            const analyser =
                audioContext.createAnalyser()

            analyser.fftSize = 2048

            source.connect(analyser)

            analyserRef.current = analyser

            const audioData =
                new Uint8Array(analyser.fftSize)

            // RECORD AUDIO DATA

            recorder.ondataavailable = (event) => {

                if (event.data && event.data.size > 0) {

                    audioChunksRef.current.push(event.data)
                }
            }

            // RECORDING ERROR

            recorder.onerror = (event) => {

                console.error(
                    'MediaRecorder error:',
                    event.error
                )

                releaseMicrophone()

                if (isMountedRef.current) {

                    setIsListening(false)

                    setIsVoiceDetected(false)

                    setVoiceError(
                        'Recording failed. Restarting microphone...'
                    )

                    scheduleListening()
                }
            }

            // RECORDING STOPPED

            recorder.onstop = async () => {

                const audioBlob = new Blob(
                    audioChunksRef.current,
                    {
                        type: recordingMimeTypeRef.current
                    }
                )

                audioChunksRef.current = []

                releaseMicrophone()

                if (!isMountedRef.current) return

                setIsListening(false)

                setIsVoiceDetected(false)

                // IGNORE SILENCE

                if (
                    !hasSpeechRef.current ||
                    audioBlob.size === 0
                ) {

                    setAiText('')

                    scheduleListening()

                    return
                }

                try {

                    await processAudio(audioBlob)

                } catch (error) {

                    console.error(
                        'Audio processing error:',
                        error
                    )

                    if (isMountedRef.current) {

                        setVoiceError(
                            error.message || 'Unable to process audio.'
                        )

                        scheduleListening()
                    }
                }
            }

            // START MICROPHONE RECORDING

            recorder.start(250)

            setIsListening(true)

            setIsVoiceDetected(false)

            setAiText('')

            // VOICE ACTIVITY DETECTION

            silenceTimerRef.current = window.setInterval(() => {

                if (
                    !analyserRef.current ||
                    !isMountedRef.current
                ) {
                    return
                }

                analyserRef.current.getByteTimeDomainData(
                    audioData
                )

                let sum = 0

                for (let i = 0; i < audioData.length; i++) {

                    const normalized =
                        (audioData[i] - 128) / 128

                    sum += normalized * normalized
                }

                const volume =
                    Math.sqrt(sum / audioData.length)

                const now = Date.now()

                // REQUIRE 3 CONSECUTIVE VOICE FRAMES
                // This helps ignore short background noises.

                if (volume > 0.025) {

                    voiceFrameCountRef.current++

                } else {

                    voiceFrameCountRef.current = 0
                }

                // SPEECH DETECTED

                if (
                    !hasSpeechRef.current &&
                    voiceFrameCountRef.current >= 3
                ) {

                    hasSpeechRef.current = true

                    lastSpeechTimeRef.current = now

                    setIsVoiceDetected(true)
                }

                // UPDATE LAST SPEECH TIME

                if (
                    hasSpeechRef.current &&
                    volume > 0.025
                ) {

                    lastSpeechTimeRef.current = now
                }

                // STOP AFTER 1.4 SECONDS OF SILENCE

                if (
                    hasSpeechRef.current &&
                    now - lastSpeechTimeRef.current > 1400
                ) {

                    stopAndProcess()
                }

            }, 100)

            // MAXIMUM RECORDING TIME

            recordingTimerRef.current = window.setTimeout(() => {

                if (
                    mediaRecorderRef.current?.state === 'recording'
                ) {

                    stopAndProcess()
                }

            }, 15000)

        } catch (error) {

            console.error(
                'Microphone access error:',
                error
            )

            releaseMicrophone()

            if (isMountedRef.current) {

                setIsListening(false)

                setIsVoiceDetected(false)

                const message =
                    error.name === 'NotAllowedError' ||
                    error.name === 'PermissionDeniedError'

                        ? 'Microphone permission denied. Allow microphone access and reload Jarvis.'

                        : error.message ||
                          'Unable to access your microphone.'

                setVoiceError(message)
            }

        } finally {

            isStartingRef.current = false
        }

    }, [
        processAudio,
        releaseMicrophone,
        scheduleListening,
        stopAndProcess
    ])

    // ================= KEEP LATEST LISTENING FUNCTION =================

    useEffect(() => {

        startListeningRef.current = startListening

    }, [startListening])

    // ================= START AUTOMATICALLY =================

    useEffect(() => {

        isMountedRef.current = true

        const timer = window.setTimeout(() => {

            if (!isSpeakingRef.current) {

                startListeningRef.current?.()
            }

        }, 1200)

        return () => {

            isMountedRef.current = false

            window.clearTimeout(timer)

            window.clearTimeout(restartTimerRef.current)

            window.clearInterval(silenceTimerRef.current)

            window.clearTimeout(recordingTimerRef.current)

            const recorder = mediaRecorderRef.current

            if (recorder && recorder.state !== 'inactive') {

                recorder.onstop = null

                recorder.stop()
            }

            releaseMicrophone()

            window.speechSynthesis?.cancel()
        }

    }, [releaseMicrophone])

    // ================= JSX =================

    return (

        <main className="relative flex min-h-screen w-full flex-col items-center justify-center gap-4 bg-gradient-to-t from-black to-[#121254] px-5 py-10 text-white">

            {/* MENU BUTTON */}

            {!ham && (

                <TiThMenu
                    className="text-white fixed top-[20px] right-[20px] w-[30px] h-[30px] cursor-pointer z-50"
                    onClick={() => setHam(true)}
                />

            )}

            {/* SIDEBAR */}

            <div
                className={`fixed top-0 right-0 w-full h-full bg-[#00000040] backdrop-blur-lg p-[20px] flex flex-col gap-[20px] items-start transition-transform duration-300 z-40 ${
                    ham ? 'translate-x-0' : 'translate-x-full'
                }`}
            >

                <RxCross2
                    className="text-white absolute top-[20px] right-[20px] w-[30px] h-[30px] cursor-pointer z-[60]"
                    onClick={() => setHam(false)}
                />

                <button
                    className="min-w-[110px] h-[45px] mt-[30px] rounded-full bg-white px-5 py-3 font-semibold text-black hover:bg-red-500 cursor-pointer"
                    onClick={handleLogOut}
                    type="button"
                >
                    Log Out
                </button>

                <button
                    className="min-w-[150px] rounded-full bg-white px-5 py-3 font-semibold text-black hover:bg-red-500 cursor-pointer"
                    onClick={() => navigate('/customize')}
                    type="button"
                >
                    Customize Your Assistant
                </button>

                <button
    className="min-w-[150px] rounded-full bg-blue-500 px-5 py-3 font-semibold text-white hover:bg-blue-600 cursor-pointer"
    onClick={() => navigate('/camera')}
    type="button"
>
    Open Camera
</button>

                <div className="w-full h-[2px] bg-gray-400"></div>

                <h1 className="text-white font-semibold text-[19px]">
                    History
                </h1>

                <div className="w-full h-[400px] gap-[15px] overflow-y-auto flex flex-col">

                    {userData?.history?.map((his, index) => (

                        <span
                            key={index}
                            className="text-gray-200 text-[18px] truncate"
                        >
                            {his}
                        </span>

                    ))}

                </div>

            </div>

            {/* ASSISTANT IMAGE */}

            <div className="flex h-[350px] w-[250px] items-center justify-center overflow-hidden rounded-4xl shadow-lg">

                <img
                    src={userData?.assistantImage}
                    alt="AI Assistant"
                    className="h-full object-cover"
                />

            </div>

            <h1 className="text-lg font-semibold">
                I'm {assistantName}
            </h1>

            {/* USER VOICE TEXT */}

            {userText && (

                <p className="max-w-xl text-center text-white/70">
                    You: {userText}
                </p>

            )}

            {/* ASSISTANT RESPONSE */}

            {aiText && (

                <p
                    aria-live="polite"
                    className="max-w-xl text-center"
                >
                    {aiText}
                </p>

            )}

            {/* ERROR MESSAGE */}

            {voiceError && (

                <p
                    className="text-center text-red-300"
                    role="alert"
                >
                    {voiceError}
                </p>

            )}

            {/* JARVIS STATUS */}

         <p className="text-sm text-white/60">
    {isSpeaking
        ? `${userData?.assistantName || 'Assistant'} is speaking...`
        : isProcessing
            ? `${userData?.assistantName || 'Assistant'} is thinking...`
            : voiceError
                ? 'Microphone needs attention.'
                : isVoiceDetected
                    ? `${userData?.assistantName || 'Assistant'} is listening to your voice...`
                    : isListening
                        ? `${userData?.assistantName || 'Assistant'} is ready. Speak anything...`
                        : `Starting ${userData?.assistantName || 'Assistant'} microphone...`}
</p>

            {/* ASSISTANT ANIMATION */}

            <div
                className="flex items-center justify-center"
                aria-live="off"
            >

                {isSpeaking || isProcessing ? (

                    // SPEAKING / THINKING IMAGE

                    <img
                        src={aiImg}
                        alt="Jarvis speaking or processing"
                        className="w-[190px] object-contain"
                    />

                ) : (

                    // IDLE / LISTENING IMAGE

                    <img
                        src={userImg}
                        alt="Jarvis waiting for your voice"
                        className="w-[190px] object-contain"
                    />

                )}

            </div>

        </main>
    )
}

export default Home
