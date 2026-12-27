import { createContext, useCallback, useEffect, useState } from 'react'
import axios from 'axios'
export const userDataContext = createContext()

function UserContext({children}) {
    const serverUrl = "https://virtual-assistant-backend-0f87.onrender.com"
    const [userData,setUserData] = useState(null)
    const [isLoading,setIsLoading] = useState(true)
    const [frontendImage,setFrontendImage] = useState(null)
    const [backendImage,setBackendImage] = useState(null)
    const [selectedImage,setSelectedImage] = useState(null)
    
    const handleCurrentUser = async()=>{
        try{
           const result = await axios.get(`${serverUrl}/api/user/current`,{withCredentials:true})
           setUserData(result.data)
           console.log(result.data)
        }
        catch (error){
           console.log(error)
        }
    finally{
       setIsLoading(false)
    }
    }

    const getGeminiResponse = useCallback(async (command)=>{
        if(typeof command !== 'string' || !command.trim()){
            throw new Error('A voice command is required')
        }
        const result = await axios.post(
            `${serverUrl}/api/user/asktoassistant`,
            {command:command.trim()},
            {withCredentials:true},
        )
        return result.data
    },[serverUrl])

    useEffect(()=>{
        handleCurrentUser()
    },[])

    const value = {
        serverUrl,userData,setUserData,isLoading,backendImage,setBackendImage,frontendImage,setFrontendImage,selectedImage,setSelectedImage,getGeminiResponse
    }
  return (
    <div>
        <userDataContext.Provider value={value}>
            {children}
        </userDataContext.Provider>
    </div>
  )
}

export default UserContext
