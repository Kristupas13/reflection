'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import VotingSlide from '@/app/components/VotingSlide'
import { Button } from '@/components/ui/button'
import { useSocket } from '@/app/hooks/useSocket'

const TOPICS = [
    'Finansai',
    'Karjera',
    'Sveikata',
    'Poilsis ir pramogos',
    'Aplinka, namai, buitis',
    'Asmeninis augimas, hobiai',
    'Draugai (šeima)'
]

export default function VotingSlidesPage() {
    const { socket } = useSocket()
    const [currentSlideIndex, setCurrentSlideIndex] = useState(0)
    const [isAdmin, setIsAdmin] = useState(false)
    const [votingState, setVotingState] = useState({
        currentTopic: null,
        results: [],
        votingEnabled: false,
        currentSlide: 0
    })

    const currentTopic = TOPICS[currentSlideIndex]

    useEffect(() => {
        if (!socket) return

        // Check admin status (you can implement your own admin logic)
        const checkAdminStatus = () => {
            const isAdminUser = localStorage.getItem('isAdmin') === 'true'
            setIsAdmin(isAdminUser)
        }

        checkAdminStatus()

        const handleVotingUpdate = (data: {
            currentTopic: string | null;
            results: any[];
            votingEnabled: boolean;
            currentSlide?: number;
        }) => {
            setVotingState(data)
            if (data.currentSlide !== undefined) {
                setCurrentSlideIndex(data.currentSlide)
            }
        }

        socket.on('votingUpdate', handleVotingUpdate)

        // Set initial topic when socket connects
        if (socket.connected) {
            socket.emit('setCurrentTopic', currentTopic)
            socket.emit('setCurrentSlide', currentSlideIndex)
        }

        return () => {
            socket.off('votingUpdate', handleVotingUpdate)
        }
    }, [socket, currentTopic, currentSlideIndex])

    const handleNextSlide = () => {
        if (currentSlideIndex < TOPICS.length - 1) {
            const nextIndex = currentSlideIndex + 1
            setCurrentSlideIndex(nextIndex)
            if (socket) {
                socket.emit('setCurrentSlide', nextIndex)
                socket.emit('setCurrentTopic', TOPICS[nextIndex])
            }
        }
    }

    const handlePrevSlide = () => {
        if (currentSlideIndex > 0) {
            const prevIndex = currentSlideIndex - 1
            setCurrentSlideIndex(prevIndex)
            if (socket) {
                socket.emit('setCurrentSlide', prevIndex)
                socket.emit('setCurrentTopic', TOPICS[prevIndex])
            }
        }
    }

    const toggleAdminMode = () => {
        const newAdminStatus = !isAdmin
        setIsAdmin(newAdminStatus)
        localStorage.setItem('isAdmin', newAdminStatus.toString())
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-purple-50 to-pink-100">
            {/* Admin Toggle (for demo purposes) */}
            <div className="fixed top-4 right-4 z-10">
                <Button
                    onClick={toggleAdminMode}
                    variant={isAdmin ? "default" : "outline"}
                    size="sm"
                >
                    {isAdmin ? '👑 Admin' : 'User Mode'}
                </Button>
            </div>

            {/* Progress Indicator */}
            <div className="fixed top-4 left-4 z-10">
                <div className="bg-white rounded-full px-4 py-2 shadow-md">
                    <span className="text-sm font-medium">
                        {currentSlideIndex + 1} / {TOPICS.length}
                    </span>
                </div>
            </div>

            {/* Navigation Controls (for admin) */}
            {isAdmin && (
                <div className="fixed bottom-4 left-1/2 transform -translate-x-1/2 z-10">
                    <div className="bg-white rounded-full px-6 py-3 shadow-lg flex gap-3">
                        <Button
                            onClick={handlePrevSlide}
                            disabled={currentSlideIndex === 0}
                            variant="outline"
                            size="sm"
                        >
                            ← Previous
                        </Button>
                        <span className="px-3 py-1 text-sm font-medium self-center">
                            {currentTopic}
                        </span>
                        <Button
                            onClick={handleNextSlide}
                            disabled={currentSlideIndex === TOPICS.length - 1}
                            variant="outline"
                            size="sm"
                        >
                            Next →
                        </Button>
                    </div>
                </div>
            )}

            {/* Current Slide */}
            <motion.div
                key={currentSlideIndex}
                initial={{ opacity: 0, x: 50 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -50 }}
                transition={{ duration: 0.5 }}
            >
                <VotingSlide
                    topic={currentTopic}
                    isAdmin={isAdmin}
                    onNext={currentSlideIndex < TOPICS.length - 1 ? handleNextSlide : undefined}
                />
            </motion.div>
        </div>
    )
}