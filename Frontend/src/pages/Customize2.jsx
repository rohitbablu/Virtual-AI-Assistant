import { useContext, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import axios from 'axios'
import { userDataContext } from '../context/UserContext.jsx'
import defaultAssistantImage from '../assets/AI Robot.png'

function Customize2() {
  const { serverUrl, userData, setUserData } = useContext(userDataContext)
  const location = useLocation()
  const navigate = useNavigate()
  const assistantImage = location.state?.assistantImage || userData?.assistantImage || defaultAssistantImage
  const [assistantName, setAssistantName] = useState(userData?.assistantName || '')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setLoading(true)

    try {
      const result = await axios.put(
        `${serverUrl}/api/user/customize`,
        { assistantName: assistantName.trim(), assistantImage },
        { withCredentials: true },
      )
      setUserData(result.data)
      navigate('/')
    } catch (requestError) {
      setLoading(false)
      setError(requestError.response?.data?.message || 'Unable to create your assistant')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center bg-gradient-to-t from-black to-[#030353] p-5 text-white">
      <button
        aria-label="Back to customization"
        className="absolute left-5 top-5 z-10 flex h-12 w-12 cursor-pointer items-center justify-center rounded-full border border-white/30 transition hover:bg-white/10"
        onClick={() => navigate('/customize', { state: { assistantImage } })}
        type="button"
      >
        <svg aria-hidden="true" className="h-6 w-6" fill="none" viewBox="0 0 24 24">
          <path d="M19 12H5m7 7-7-7 7-7" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
        </svg>
      </button>
      <form className="flex w-full max-w-xl flex-col items-center" onSubmit={handleSubmit}>
        <h1 className="mb-8 text-center text-3xl">
          Enter Your <span className="font-semibold text-green-400">Assistant Name</span>
        </h1>
        <input
          autoComplete="off"
          className="h-[60px] w-full rounded-full border-2 border-white bg-transparent px-5 py-2 text-white outline-none placeholder:text-gray-300 focus:border-green-300"
          maxLength={40}
          onChange={(event) => setAssistantName(event.target.value)}
          placeholder="e.g. Nova"
          required
          value={assistantName}
        />
        {error && <p className="mt-4 text-center text-sm text-red-400" role="alert">{error}</p>}
        <button
          className="mt-8 min-h-[56px] min-w-[240px] cursor-pointer rounded-full bg-white px-6 text-lg font-semibold text-black transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
          disabled={loading || !assistantName.trim()}
          type="submit"
        >
          {loading ? 'Creating...' : 'Create Your Assistant'}
        </button>
      </form>
    </main>
  )
}

export default Customize2
