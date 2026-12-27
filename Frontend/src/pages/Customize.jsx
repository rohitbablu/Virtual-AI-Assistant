import { useContext, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import { RiImageUploadFill } from 'react-icons/ri'
import Card from '../components/Card'
import { userDataContext } from '../context/UserContext'
import image1 from '../assets/AI Robot.png'
import image2 from '../assets/ai robot4.webp'
import image3 from '../assets/ai robot5.webp'
import image4 from '../assets/ai robot6.webp'
import image5 from '../assets/ai robot 7.png'
import image6 from '../assets/ai robot8.webp'

const assistantImages = [image1, image2, image3, image4, image5, image6]

function Customize() {
  const navigate = useNavigate()
  const { serverUrl, userData } = useContext(userDataContext)
  const [assistantImage, setAssistantImage] = useState(
    assistantImages.includes(userData?.assistantImage) ? userData.assistantImage : image1,
  )
  const [uploadedImages, setUploadedImages] = useState([])
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const imageInput = useRef(null)

  const handleImageUpload = async (event) => {
    const file = event.target.files?.[0]
    if (!file) return

    const formData = new FormData()
    formData.append('image', file)
    setError('')
    setUploading(true)

    try {
      const result = await axios.post(
        `${serverUrl}/api/user/customize/image`,
        formData,
        { withCredentials: true },
      )
      const uploadedImage = result.data.assistantImage
      setUploadedImages((images) => (
        images.includes(uploadedImage) ? images : [...images, uploadedImage]
      ))
      setAssistantImage(uploadedImage)
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to upload the image')
    } finally {
      setUploading(false)
      event.target.value = ''
    }
  }

  return (
    <main className="relative flex min-h-screen flex-col items-center bg-gradient-to-t from-black to-[#2e2e70] px-5 py-10 text-white">
      <button
        aria-label="Back to home"
        className="absolute left-5 top-5 z-10 flex h-12 w-12 cursor-pointer items-center justify-center rounded-full border border-white/30 transition hover:bg-white/10"
        onClick={() => navigate('/')}
        type="button"
      >
        <svg aria-hidden="true" className="h-6 w-6" fill="none" viewBox="0 0 24 24">
          <path d="M19 12H5m7 7-7-7 7-7" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
        </svg>
      </button>
      <div className="w-full max-w-5xl">
        <h1 className="mb-3 text-center text-3xl font-bold">Select your <span className='text-red-600 font-bold'>Assistant Image</span></h1>
        <p className="text-center text-white/75">Select an image and choose a name.</p>

        <div className="mt-8 grid grid-cols-2 justify-items-center gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {assistantImages.map((image, index) => (
            <Card
              key={image}
              image={image}
              label={`Assistant avatar ${index + 1}`}
              selected={assistantImage === image}
              onClick={() => setAssistantImage(image)}
            />
          ))}
        </div>

        <div className="mt-6 flex flex-wrap justify-center gap-4">
          {uploadedImages.map((image, index) => (
            <Card
              key={image}
              image={image}
              label={`Uploaded assistant avatar ${index + 1}`}
              selected={assistantImage === image}
              onClick={() => setAssistantImage(image)}
            />
          ))}
          <button
            type="button"
            aria-label="Add an assistant image"
            className="flex h-[220px] w-full max-w-[170px] flex-col items-center justify-center gap-3 overflow-hidden rounded-2xl border-2 border-[#0000ff38] transition hover:border-white sm:h-[250px]"
            disabled={uploading}
            onClick={() => imageInput.current?.click()}
          >
            <RiImageUploadFill className="h-8 w-8" />
            <span>{uploading ? 'Uploading...' : 'Add image'}</span>
          </button>
          <input
            ref={imageInput}
            accept="image/*"
            className="hidden"
            onChange={handleImageUpload}
            type="file"
          />
        </div>

        <button
          className="mx-auto mt-6 flex min-w-[150px] items-center justify-center gap-2 rounded-full bg-white px-8 py-3 text-lg font-semibold text-black transition hover:bg-blue-400"
          onClick={() => navigate('/customize2', { state: { assistantImage } })}
          type="button"
        >
          Next
          <svg aria-hidden="true" className="h-5 w-5" fill="none" viewBox="0 0 24 24">
            <path d="M5 12h14m-6-6 6 6-6 6" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
          </svg>
        </button>
        {error && <p className="mt-4 text-center text-sm text-red-300" role="alert">{error}</p>}
      </div>
    </main>
  )
}

export default Customize
