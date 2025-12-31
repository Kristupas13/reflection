'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useSocket } from '@/app/hooks/useSocket'

interface VoteData {
    userId: string
    userName: string
    value: number
    reason: string
}

interface VotingSlideProps {
    topic: string
    isAdmin?: boolean
    onNext?: () => void
}

// Persistence utilities
const getVotingStateKey = (topic: string, userName: string) => {
    return `voting_state_${topic}_${userName}`
}

const saveVotingState = (topic: string, userName: string, value: number, reason: string) => {
    if (typeof window === 'undefined') return
    const key = getVotingStateKey(topic, userName)
    const state = { value, reason, hasSubmitted: true, timestamp: Date.now() }
    localStorage.setItem(key, JSON.stringify(state))
}

const loadVotingState = (topic: string, userName: string) => {
    if (typeof window === 'undefined') return null
    const key = getVotingStateKey(topic, userName)
    const saved = localStorage.getItem(key)
    if (!saved) return null

    try {
        return JSON.parse(saved)
    } catch {
        return null
    }
}

const clearVotingState = (topic: string, userName: string) => {
    if (typeof window === 'undefined') return
    const key = getVotingStateKey(topic, userName)
    localStorage.removeItem(key)
}

export default function VotingSlide({ topic, isAdmin = false, onNext }: VotingSlideProps) {
    const { socket, currentUserName } = useSocket()

    // Initialize state with lazy initialization to avoid effects
    const [selectedValue, setSelectedValue] = useState<number | null>(() => {
        if (typeof window === 'undefined' || !currentUserName || !topic) return null
        const savedState = loadVotingState(topic, currentUserName)
        return savedState ? savedState.value : null
    })

    const [reason, setReason] = useState(() => {
        if (typeof window === 'undefined' || !currentUserName || !topic) return ''
        const savedState = loadVotingState(topic, currentUserName)
        return savedState ? savedState.reason : ''
    })

    const [hasSubmitted, setHasSubmitted] = useState(() => {
        if (typeof window === 'undefined' || !currentUserName || !topic) return false
        const savedState = loadVotingState(topic, currentUserName)
        return savedState ? savedState.hasSubmitted : false
    })

    const [votes, setVotes] = useState<VoteData[]>([])
    const [votingEnabled, setVotingEnabled] = useState(false)
    const [reviewMode, setReviewMode] = useState(false)
    const [currentReviewIndex, setCurrentReviewIndex] = useState(0)
    const [presentationMode, setPresentationMode] = useState(false)
    const [selectedTopicForPresentation, setSelectedTopicForPresentation] = useState<string>('')
    const [presentationVotes, setPresentationVotes] = useState<VoteData[]>([])
    const [currentPresentationIndex, setCurrentPresentationIndex] = useState(0)

    // Available topics for presentation
    const TOPICS = [
        'Finansai',
        'Karjera',
        'Sveikata',
        'Poilsis ir pramogos',
        'Aplinka, namai, buitis',
        'Asmeninis augimas, hobiai',
        'Draugai (šeima)'
    ]

    // Calculate bar chart data
    const chartData = Array.from({ length: 10 }, (_, i) => {
        const value = i + 1
        const count = votes.filter(vote => vote.value === value).length
        return { value, count }
    })

    const maxCount = Math.max(...chartData.map(d => d.count), 1)

    useEffect(() => {
        if (!socket) return

        const handleVotingUpdate = (data: {
            results?: VoteData[];
            votingEnabled: boolean;
            currentSlide?: number;
        }) => {
            setVotes(data.results || [])
            setVotingEnabled(data.votingEnabled)

            // Always process server votes since we removed initial load complexity
            if (data.results && currentUserName) {
                const userId = localStorage.getItem('socketUserId')
                const userVote = data.results.find((vote: VoteData) => vote.userId === userId)

                if (userVote) {
                    // Server has the vote, update local state and save to localStorage
                    setHasSubmitted(true)
                    setSelectedValue(userVote.value)
                    setReason(userVote.reason)
                    saveVotingState(topic, currentUserName, userVote.value, userVote.reason)
                } else {
                    // Server doesn't have vote, check localStorage
                    const savedState = loadVotingState(topic, currentUserName)
                    if (savedState && savedState.hasSubmitted) {
                        // We have a saved vote but server doesn't, re-submit it
                        socket.emit('submitVote', {
                            value: savedState.value,
                            reason: savedState.reason
                        })
                    }
                }
            }
        }

        socket.on('votingUpdate', handleVotingUpdate)

        // Listen for presentation votes from server
        const handlePresentationVotesUpdate = (data: { topic: string, votes: VoteData[] }) => {
            if (presentationMode && data.topic === selectedTopicForPresentation) {
                setPresentationVotes(data.votes || [])
                setCurrentPresentationIndex(0)
            }
        }

        socket.on('presentationVotes', handlePresentationVotesUpdate)

        return () => {
            socket.off('votingUpdate', handleVotingUpdate)
            socket.off('presentationVotes', handlePresentationVotesUpdate)
        }
    }, [socket, topic, currentUserName, presentationMode, selectedTopicForPresentation])

    const handleValueSelect = (value: number) => {
        if (!hasSubmitted && votingEnabled) {
            setSelectedValue(value)
        }
    }

    const handleSubmit = () => {
        if (selectedValue && reason.trim() && socket && !hasSubmitted && currentUserName) {
            socket.emit('submitVote', {
                value: selectedValue,
                reason: reason.trim()
            })
            setHasSubmitted(true)

            // Save voting state to localStorage
            saveVotingState(topic, currentUserName, selectedValue, reason.trim())
        }
    }

    const handleAdminToggleVoting = () => {
        if (socket && isAdmin) {
            socket.emit('enableVoting', !votingEnabled)
        }
    }

    const handleAdminClearVotes = () => {
        if (socket && isAdmin) {
            socket.emit('clearVotes')
            setHasSubmitted(false)
            setSelectedValue(null)
            setReason('')
            setReviewMode(false)
            setCurrentReviewIndex(0)

            // Clear localStorage for current user and topic
            if (currentUserName) {
                clearVotingState(topic, currentUserName)
            }
        }
    }

    const handleStartReview = () => {
        if (votes.length > 0 && isAdmin) {
            setReviewMode(true)
            setCurrentReviewIndex(0)
        }
    }

    const handleExitReview = () => {
        setReviewMode(false)
        setCurrentReviewIndex(0)
    }

    const handleNextReview = () => {
        if (currentReviewIndex < votes.length - 1) {
            setCurrentReviewIndex(currentReviewIndex + 1)
        }
    }

    const handlePreviousReview = () => {
        if (currentReviewIndex > 0) {
            setCurrentReviewIndex(currentReviewIndex - 1)
        }
    }

    // Presentation mode functions
    const loadTopicVotes = (topicToLoad: string) => {
        console.log('Loading votes for topic:', topicToLoad)

        // Load votes for the selected topic from localStorage (primary source for now)
        const topicVotes: VoteData[] = []

        if (typeof window !== 'undefined') {
            const keys = Object.keys(localStorage)
            const topicKeys = keys.filter(key => key.startsWith(`voting_state_${topicToLoad}_`))

            console.log(`Found ${topicKeys.length} saved votes for topic ${topicToLoad}:`, topicKeys)

            topicKeys.forEach(key => {
                const saved = localStorage.getItem(key)
                if (saved) {
                    try {
                        const voteData = JSON.parse(saved)
                        const userName = key.replace(`voting_state_${topicToLoad}_`, '')
                        const userId = `user_${userName}`

                        if (voteData.hasSubmitted && voteData.value && voteData.reason) {
                            topicVotes.push({
                                userId,
                                userName,
                                value: voteData.value,
                                reason: voteData.reason
                            })
                        }
                    } catch (e) {
                        console.error('Error parsing saved vote:', e)
                    }
                }
            })
        }

        console.log(`Loaded ${topicVotes.length} votes for ${topicToLoad}:`, topicVotes)
        setPresentationVotes(topicVotes)

        // Also try to get from server as backup (for future enhancement)
        if (socket) {
            socket.emit('getPresentationVotes', topicToLoad)
        }
    }

    const handleStartPresentation = () => {
        if (isAdmin) {
            setPresentationMode(true)
            const initialTopic = TOPICS[0]
            setSelectedTopicForPresentation(initialTopic)
            setCurrentPresentationIndex(0)
            setPresentationVotes([]) // Clear current votes

            // Load votes for the initial topic
            loadTopicVotes(initialTopic)
        }
    }

    const handleExitPresentation = () => {
        setPresentationMode(false)
        setSelectedTopicForPresentation('')
        setPresentationVotes([])
        setCurrentPresentationIndex(0)
    }

    const handleTopicChange = (newTopic: string) => {
        setSelectedTopicForPresentation(newTopic)
        setCurrentPresentationIndex(0)
        setPresentationVotes([]) // Clear current presentation votes while loading
        loadTopicVotes(newTopic)
    }

    const handleNextPresentation = () => {
        if (currentPresentationIndex < presentationVotes.length - 1) {
            setCurrentPresentationIndex(currentPresentationIndex + 1)
        }
    }

    const handlePreviousPresentation = () => {
        if (currentPresentationIndex > 0) {
            setCurrentPresentationIndex(currentPresentationIndex - 1)
        }
    }

    const getVotePhrase = (value: number): string => {
        switch (value) {
            case 1:
            case 2:
            case 3:
            case 4:
            case 5:
            case 6: return "Xujovai...";
            case 7: return "Nezajebis";
            case 8: return "Taip px visai";
            case 9: return "Opa";
            case 10: return "Mldc";
            default: return "wtf";
        }
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-8">
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="max-w-4xl mx-auto"
            >
                <div className="text-center mb-8">
                    <motion.h1
                        className="text-4xl font-bold text-gray-800 mb-4"
                        initial={{ scale: 0.9 }}
                        animate={{ scale: 1 }}
                        transition={{ delay: 0.2 }}
                    >
                        {topic}
                    </motion.h1>
                    <p className="text-lg text-gray-600 mb-2">
                        Įvertinkite nuo 1 iki 10 ir paaiškinkite savo pasirinkimą
                    </p>
                    {!votingEnabled && !isAdmin && (
                        <p className="text-amber-600 font-medium">
                            Laukiame, kol administratorius įjungs balsavimą...
                        </p>
                    )}
                </div>

                {/* Admin Controls */}
                {isAdmin && (
                    <div className="bg-white rounded-lg p-4 mb-6 shadow-md">
                        <h3 className="font-semibold mb-3">Administratoriaus valdymas</h3>
                        <div className="flex gap-3 flex-wrap">
                            <Button
                                onClick={handleAdminToggleVoting}
                                variant={votingEnabled ? "destructive" : "default"}
                            >
                                {votingEnabled ? 'Išjungti balsavimą' : 'Įjungti balsavimą'}
                            </Button>
                            <Button
                                onClick={handleAdminClearVotes}
                                variant="outline"
                            >
                                Išvalyti visus balsus
                            </Button>
                            {votes.length > 0 && !reviewMode && !presentationMode && (
                                <Button
                                    onClick={handleStartReview}
                                    variant="secondary"
                                    className="bg-blue-500 hover:bg-blue-600 text-white"
                                >
                                    Peržiūrėti balsus ({votes.length})
                                </Button>
                            )}
                            {!reviewMode && !presentationMode && (
                                <Button
                                    onClick={handleStartPresentation}
                                    variant="secondary"
                                    className="bg-purple-500 hover:bg-purple-600 text-white"
                                >
                                    Prezentacija
                                </Button>
                            )}
                            {(reviewMode || presentationMode) && (
                                <Button
                                    onClick={reviewMode ? handleExitReview : handleExitPresentation}
                                    variant="outline"
                                >
                                    {reviewMode ? 'Baigti peržiūrą' : 'Baigti prezentaciją'}
                                </Button>
                            )}
                            {onNext && !reviewMode && !presentationMode && (
                                <Button onClick={onNext} variant="secondary">
                                    Kita tema
                                </Button>
                            )}
                        </div>
                    </div>
                )}

                <div className="grid md:grid-cols-2 gap-8">
                    {/* Presentation Mode */}
                    {presentationMode ? (
                        <div className="md:col-span-2">
                            <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-lg p-8 shadow-lg">
                                <div className="text-center mb-8">
                                    <h2 className="text-4xl font-bold mb-4 text-purple-800">
                                        Prezentacijos režimas
                                    </h2>

                                    {/* Topic Selector */}
                                    <div className="mb-6">
                                        <label className="block text-lg font-semibold mb-3 text-gray-700">
                                            Pasirinkite temą:
                                        </label>
                                        <select
                                            value={selectedTopicForPresentation}
                                            onChange={(e) => handleTopicChange(e.target.value)}
                                            className="px-4 py-2 rounded-lg border border-gray-300 text-lg font-medium bg-white shadow-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                                        >
                                            {TOPICS.map((topicOption) => (
                                                <option key={topicOption} value={topicOption}>
                                                    {topicOption}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                </div>

                                {/* User Presentation Display */}
                                {presentationVotes.length > 0 && presentationVotes[currentPresentationIndex] && (
                                    <div className="max-w-4xl mx-auto">
                                        <div className="text-center mb-6">
                                            <h3 className="text-2xl font-semibold text-gray-600 mb-2">
                                                {selectedTopicForPresentation}
                                            </h3>
                                            <p className="text-lg text-gray-500">
                                                {currentPresentationIndex + 1} iš {presentationVotes.length} dalyvių
                                            </p>
                                        </div>

                                        <motion.div
                                            key={`${selectedTopicForPresentation}-${currentPresentationIndex}`}
                                            initial={{ opacity: 0, scale: 0.9 }}
                                            animate={{ opacity: 1, scale: 1 }}
                                            exit={{ opacity: 0, scale: 0.9 }}
                                            transition={{ duration: 0.4 }}
                                            className="bg-white rounded-2xl p-12 shadow-2xl"
                                        >
                                            <div className="text-center">
                                                <h4 className="text-5xl font-bold mb-8 text-gray-800">
                                                    {presentationVotes[currentPresentationIndex].userName}
                                                </h4>

                                                <div className="flex justify-center mb-8">
                                                    <div className="bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-full w-32 h-32 flex items-center justify-center shadow-lg">
                                                        <span className="text-6xl font-bold">
                                                            {presentationVotes[currentPresentationIndex].value}
                                                        </span>
                                                    </div>
                                                </div>

                                                <div className="bg-gray-50 rounded-xl p-8 max-w-3xl mx-auto">
                                                    <p className="text-2xl italic text-gray-700 leading-relaxed">
                                                        &quot;{presentationVotes[currentPresentationIndex].reason}&quot;
                                                    </p>
                                                </div>
                                            </div>
                                        </motion.div>

                                        {/* Large Navigation Controls */}
                                        <div className="flex justify-center gap-8 mt-8">
                                            <Button
                                                onClick={handlePreviousPresentation}
                                                disabled={currentPresentationIndex === 0}
                                                size="lg"
                                                variant="outline"
                                                className="px-8 py-4 text-xl"
                                            >
                                                ← Ankstesnis
                                            </Button>

                                            <Button
                                                onClick={handleNextPresentation}
                                                disabled={currentPresentationIndex === presentationVotes.length - 1}
                                                size="lg"
                                                variant="outline"
                                                className="px-8 py-4 text-xl"
                                            >
                                                Kitas →
                                            </Button>
                                        </div>

                                        {/* Large Progress Indicators */}
                                        <div className="flex justify-center gap-3 mt-8">
                                            {presentationVotes.map((_, index) => (
                                                <button
                                                    key={index}
                                                    onClick={() => setCurrentPresentationIndex(index)}
                                                    className={`w-4 h-4 rounded-full transition-all duration-300 ${index === currentPresentationIndex
                                                        ? 'bg-purple-500 scale-150 shadow-lg'
                                                        : 'bg-gray-300 hover:bg-gray-400'
                                                        }`}
                                                />
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {/* No votes message */}
                                {presentationVotes.length === 0 && (
                                    <div className="text-center py-12">
                                        <p className="text-xl text-gray-600">
                                            Šiai temai nėra balsų
                                        </p>
                                    </div>
                                )}
                            </div>
                        </div>
                    ) : /* Vote Review Mode */
                        reviewMode && votes.length > 0 ? (
                            <div className="md:col-span-2">
                                <div className="bg-white rounded-lg p-8 shadow-lg">
                                    <div className="text-center mb-6">
                                        <h2 className="text-3xl font-semibold mb-2">
                                            Balsų peržiūra
                                        </h2>
                                        <p className="text-lg text-gray-600">
                                            {currentReviewIndex + 1} iš {votes.length} balsų
                                        </p>
                                    </div>

                                    <div className="max-w-2xl mx-auto">
                                        {votes[currentReviewIndex] && (
                                            <motion.div
                                                key={currentReviewIndex}
                                                initial={{ opacity: 0, x: 50 }}
                                                animate={{ opacity: 1, x: 0 }}
                                                exit={{ opacity: 0, x: -50 }}
                                                transition={{ duration: 0.3 }}
                                                className="text-center"
                                            >
                                                <div className="bg-gradient-to-br from-blue-50 to-indigo-100 rounded-xl p-8 mb-6">
                                                    <h3 className="text-2xl font-bold mb-4 text-gray-800">
                                                        {votes[currentReviewIndex].userName}
                                                    </h3>

                                                    <div className="flex justify-center mb-6">
                                                        <div className="bg-blue-500 text-white rounded-full w-20 h-20 flex items-center justify-center">
                                                            <span className="text-3xl font-bold">
                                                                {votes[currentReviewIndex].value}
                                                            </span>
                                                        </div>
                                                    </div>

                                                    <div className="bg-white rounded-lg p-4 shadow-inner">
                                                        <p className="text-lg italic text-gray-700">
                                                            &quot;{votes[currentReviewIndex].reason}&quot;
                                                        </p>
                                                    </div>
                                                </div>

                                                {/* Navigation Controls */}
                                                <div className="flex justify-center gap-4">
                                                    <Button
                                                        onClick={handlePreviousReview}
                                                        disabled={currentReviewIndex === 0}
                                                        variant="outline"
                                                    >
                                                        ← Ankstesnis
                                                    </Button>

                                                    <Button
                                                        onClick={handleNextReview}
                                                        disabled={currentReviewIndex === votes.length - 1}
                                                        variant="outline"
                                                    >
                                                        Kitas →
                                                    </Button>
                                                </div>

                                                {/* Progress Dots */}
                                                <div className="flex justify-center gap-2 mt-6">
                                                    {votes.map((_, index) => (
                                                        <button
                                                            key={index}
                                                            onClick={() => setCurrentReviewIndex(index)}
                                                            className={`w-3 h-3 rounded-full transition-all ${index === currentReviewIndex
                                                                ? 'bg-blue-500 scale-125'
                                                                : 'bg-gray-300 hover:bg-gray-400'
                                                                }`}
                                                        />
                                                    ))}
                                                </div>
                                            </motion.div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <>
                                {/* Original Voting Section */}
                                {/* Voting Section */}
                                <div className="bg-white rounded-lg p-6 shadow-lg">
                                    <h2 className="text-2xl font-semibold mb-4 text-center">
                                        Pasirinkite savo įvertinimą
                                    </h2>

                                    {/* Interactive Bar Chart Rating Selector */}
                                    <div className="mb-6">
                                        <div className="flex justify-center">
                                            <div className="relative">
                                                {/* Rating Bar Chart */}
                                                <div className="flex flex-col-reverse items-center">
                                                    {Array.from({ length: 10 }, (_, i) => {
                                                        const value = i + 1
                                                        const isSelected = selectedValue === value

                                                        // Color palette from light to dark with different hues
                                                        const colors = [
                                                            'bg-red-200 hover:bg-red-300', // 1 - Light red
                                                            'bg-red-300 hover:bg-red-400', // 2 - Medium red
                                                            'bg-orange-300 hover:bg-orange-400', // 3 - Orange
                                                            'bg-yellow-300 hover:bg-yellow-400', // 4 - Yellow
                                                            'bg-yellow-400 hover:bg-yellow-500', // 5 - Medium yellow
                                                            'bg-lime-400 hover:bg-lime-500', // 6 - Lime
                                                            'bg-green-400 hover:bg-green-500', // 7 - Light green
                                                            'bg-green-500 hover:bg-green-600', // 8 - Green
                                                            'bg-emerald-500 hover:bg-emerald-600', // 9 - Emerald
                                                            'bg-emerald-600 hover:bg-emerald-700' // 10 - Dark emerald
                                                        ]

                                                        return (
                                                            <motion.button
                                                                key={value}
                                                                onClick={() => handleValueSelect(value)}
                                                                disabled={hasSubmitted || !votingEnabled}
                                                                className={`
                                                        w-32 h-8 border-2 border-white transition-all duration-200
                                                        ${isSelected
                                                                        ? `${colors[i]} ring-4 ring-blue-400 ring-opacity-50 scale-105`
                                                                        : hasSubmitted || !votingEnabled
                                                                            ? 'bg-gray-200 cursor-not-allowed'
                                                                            : `${colors[i]} hover:scale-105`
                                                                    }
                                                        ${value === 1 ? 'rounded-b-lg' : ''}
                                                        ${value === 10 ? 'rounded-t-lg' : ''}
                                                    `}
                                                                whileHover={!hasSubmitted && votingEnabled ? {
                                                                    scale: 1.05,
                                                                    transition: { duration: 0.2 }
                                                                } : {}}
                                                                whileTap={!hasSubmitted && votingEnabled ? {
                                                                    scale: 0.95,
                                                                    transition: { duration: 0.1 }
                                                                } : {}}
                                                                initial={{ opacity: 0, x: -20 }}
                                                                animate={{ opacity: 1, x: 0 }}
                                                                transition={{ delay: (10 - value) * 0.05 }}
                                                            >
                                                                <div className="flex items-center justify-center h-full">
                                                                    <span className={`
                                                            font-bold text-sm
                                                            ${isSelected
                                                                            ? 'text-blue-900'
                                                                            : value <= 3
                                                                                ? 'text-red-800'
                                                                                : value <= 6
                                                                                    ? 'text-yellow-800'
                                                                                    : 'text-green-800'
                                                                        }
                                                        `}>
                                                                        {value}
                                                                    </span>
                                                                </div>
                                                            </motion.button>
                                                        )
                                                    })}
                                                </div>

                                                {/* Rating Scale Labels */}
                                                <div className="absolute left-36 top-0 flex flex-col-reverse text-xs text-gray-500 h-full justify-between py-1">
                                                    <span>Blogai (1)</span>
                                                    <span className="transform -translate-y-1">Vidutiniškai (5)</span>
                                                    <span>Puikiai (10)</span>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Selected Value Display */}
                                        {selectedValue && (
                                            <motion.div
                                                className="text-center mt-4"
                                                initial={{ opacity: 0, scale: 0.8 }}
                                                animate={{ opacity: 1, scale: 1 }}
                                                transition={{ duration: 0.3 }}
                                            >
                                                <div className="inline-flex items-center gap-2 bg-blue-100 text-blue-800 px-4 py-2 rounded-full font-semibold">
                                                    <span>Pasirinktas įvertinimas:</span>
                                                    <span className="text-2xl">{selectedValue}</span>
                                                    <span>/ 10</span>
                                                </div>
                                            </motion.div>
                                        )}
                                    </div>

                                    {/* Reason Input */}
                                    <div className="mb-4">
                                        <label className="block text-sm font-medium mb-2">
                                            Kodėl pasirinkote šį įvertinimą?
                                        </label>
                                        <Input
                                            value={reason}
                                            onChange={(e) => setReason(e.target.value)}
                                            placeholder="Paaiškinkite savo samprotavimą..."
                                            disabled={hasSubmitted || !votingEnabled}
                                            className="w-full"
                                        />
                                    </div>

                                    {/* Submit Button */}
                                    <Button
                                        onClick={handleSubmit}
                                        disabled={!selectedValue || !reason.trim() || hasSubmitted || !votingEnabled}
                                        className="w-full"
                                    >
                                        {hasSubmitted ? 'Balsas pateiktas ✓' : 'Pateikti balsą'}
                                    </Button>
                                </div>

                                {/* Results Chart */}
                                <div className="bg-white rounded-lg p-6 shadow-lg">
                                    <h2 className="text-2xl font-semibold mb-4 text-center">
                                        Tiesioginiai rezultatai
                                    </h2>

                                    {/* Bar Chart */}
                                    <div className="space-y-3 mb-6">
                                        {chartData.map(({ value, count }) => (
                                            <motion.div
                                                key={value}
                                                className="flex items-center"
                                                initial={{ opacity: 0, x: -20 }}
                                                animate={{ opacity: 1, x: 0 }}
                                                transition={{ delay: value * 0.1 }}
                                            >
                                                <span className="w-8 font-medium text-gray-700">
                                                    {value}
                                                </span>
                                                <div className="flex-1 mx-3">
                                                    <div className="h-6 bg-gray-200 rounded-full overflow-hidden">
                                                        <motion.div
                                                            className="h-full bg-gradient-to-r from-blue-400 to-blue-600"
                                                            initial={{ width: 0 }}
                                                            animate={{
                                                                width: maxCount > 0 ? `${(count / maxCount) * 100}%` : '0%'
                                                            }}
                                                            transition={{ duration: 0.8, delay: value * 0.1 }}
                                                        />
                                                    </div>
                                                </div>
                                                <span className="w-8 text-sm text-gray-600">
                                                    {count}
                                                </span>
                                            </motion.div>
                                        ))}
                                    </div>

                                    {/* Participants Count */}
                                    <div className="text-center">
                                        <p className="text-sm text-gray-600">
                                            {votes.length} {votes.length === 1 ? 'dalyvis' : 'dalyviai'}
                                        </p>
                                    </div>

                                    {/* Recent Responses */}
                                    {votes.length > 0 && (
                                        <div className="mt-4">
                                            <h3 className="font-medium mb-2">Paskutiniai atsakymai:</h3>
                                            <div className="max-h-32 overflow-y-auto space-y-2">
                                                {votes.slice(-3).map((vote, index) => (
                                                    <div key={index} className="text-xs bg-gray-50 p-2 rounded">
                                                        <strong>Anonimas</strong> įvertino {vote.value}. {getVotePhrase(vote.value)}
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </>
                        )}
                </div>
            </motion.div>
        </div>
    )
}