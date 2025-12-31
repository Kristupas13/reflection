'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { io, Socket } from 'socket.io-client'

export interface ConnectedUser {
    id: string
    name: string
    joinedAt: string
}

export interface UserUpdate {
    count: number
    users: ConnectedUser[]
}

const getUserId = (): string => {
    if (typeof window === 'undefined') return ''

    let userId = localStorage.getItem('socketUserId')
    if (!userId) {
        userId = `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
        localStorage.setItem('socketUserId', userId)
    }
    return userId
}

// Get stored user name
const getStoredUserName = (): string => {
    if (typeof window === 'undefined') return ''
    return localStorage.getItem('socketUserName') || ''
}

// Store user name
const storeUserName = (name: string): void => {
    if (typeof window !== 'undefined') {
        localStorage.setItem('socketUserName', name)
    }
}

const getSocketUrl = (): string => {
    if (typeof window === 'undefined') return 'http://localhost:3000'

    // Use the same host as the current page
    const protocol = window.location.protocol
    const host = window.location.host
    return `${protocol}//${host}`
}

export const useSocket = () => {
    const router = useRouter()
    const [isStartButtonEnabled, setIsStartButtonEnabled] = useState(false);
    const [socket, setSocket] = useState<Socket | null>(null)
    const [userCount, setUserCount] = useState<number>(0)
    const [connectedUsers, setConnectedUsers] = useState<ConnectedUser[]>([])
    const [isConnected, setIsConnected] = useState(false)
    const [currentUserName, setCurrentUserName] = useState<string>('')

    useEffect(() => {
        const userId = getUserId();
        const storedName = getStoredUserName();
        const socketUrl = getSocketUrl();

        const socketInstance = io(socketUrl, {
            transports: ['websocket', 'polling'],
            auth: {
                userId: userId,
                userName: storedName
            }
        })

        socketInstance.on('connect', () => {
            console.log('Connected to server')
            setIsConnected(true)
            setSocket(socketInstance)
            setCurrentUserName(storedName);
        })

        socketInstance.on('disconnect', () => {
            console.log('Disconnected from server')
            setIsConnected(false)
        })

        socketInstance.on('userUpdate', (update: UserUpdate) => {
            console.log('User update received:', update)
            setUserCount(update.count)
            setConnectedUsers(update.users)
        })

        socketInstance.on('helloWorld', () => {
            console.log('Received hello world from server')
        })

        socketInstance.on('toggleStartButton', (isEnabled: boolean) => {
            console.log(`Start button enabled: ${isEnabled}`);
            setIsStartButtonEnabled(isEnabled);
        })

        socketInstance.on('redirect', (url: string) => {
            console.log(`Redirecting to: ${url}`);
            router.push(url);
        })

        return () => {
            socketInstance.close()
        }
    }, [])

    const setUserName = (name: string) => {
        if (socket && name.trim()) {
            socket.emit('setUserName', name.trim())
            socket.emit('helloWorld', 'Hello from client!')
            setCurrentUserName(name.trim())
            storeUserName(name.trim())
        }
    }

    const toggleStartButton = (isEnabled: boolean) => {
        if (socket) {
            socket.emit('toggleStartButton', isEnabled)
        }
    }

    const redirectUser = (url: string) => {
        if (socket) {
            socket.emit('redirectUser', url)
        }
    }

    return {
        isStartButtonEnabled,
        socket,
        userCount,
        connectedUsers,
        isConnected,
        currentUserName,
        setUserName,
        toggleStartButton,
        redirectUser
    }
}