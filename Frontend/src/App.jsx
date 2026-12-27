import { useContext } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'

import Signup from './pages/Signup'
import Signin from './pages/Signin'
import Home from './pages/Home'
import Customize from './pages/Customize'
import Customize2 from './pages/Customize2'
import Camera from './pages/Camera'

import { userDataContext } from './context/UserContext'

function App() {
    const { userData, isLoading } = useContext(userDataContext)

    if (isLoading) {
        return (
            <main
                className="flex min-h-screen items-center justify-center bg-black text-white"
                role="status"
            >
                Loading...
            </main>
        )
    }

    return (
        <Routes>

            <Route
                path="/"
                element={
                    userData?.assistantImage && userData.assistantName
                        ? <Home />
                        : <Navigate to="/customize" />
                }
            />

            <Route
                path="/camera"
                element={
                    userData
                        ? <Camera />
                        : <Navigate to="/signin" />
                }
            />

            <Route
                path="/signup"
                element={
                    !userData
                        ? <Signup />
                        : <Navigate to="/" />
                }
            />

            <Route
                path="/signin"
                element={
                    !userData
                        ? <Signin />
                        : <Navigate to="/" />
                }
            />

            <Route
                path="/customize"
                element={
                    userData
                        ? <Customize />
                        : <Navigate to="/signup" />
                }
            />

            <Route
                path="/customize2"
                element={
                    userData
                        ? <Customize2 />
                        : <Navigate to="/signup" />
                }
            />

        </Routes>
    )
}

export default App