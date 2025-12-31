"use client";

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useSocket } from '@/app/hooks/useSocket'
import { BarChart3, Users, Vote } from 'lucide-react'
import ConnectedUsers from "../components/ConnectedUsers"

const TOPICS = [
    'Finansai',
    'Karjera',
    'Sveikata',
    'Poilsis ir pramogos',
    'Aplinka, namai, buitis',
    'Asmeninis augimas, hobiai',
    'Draugai (šeima)'
]

interface VoteData {
    userId: string
    userName: string
    value: number
    reason: string
}

interface VotingState {
    currentTopic: string | null
    results: VoteData[]
    votingEnabled: boolean
    currentSlide: number
}

export default function AdminPage() {
    const { isStartButtonEnabled, toggleStartButton, userCount, connectedUsers, isConnected, redirectUser, socket } = useSocket()
    const [currentSlideIndex, setCurrentSlideIndex] = useState(0)
    const [votingState, setVotingState] = useState<VotingState>({
        currentTopic: null,
        results: [],
        votingEnabled: false,
        currentSlide: 0
    })

    const currentTopic = TOPICS[currentSlideIndex]

    useEffect(() => {
        if (!socket) return

        const handleVotingUpdate = (data: VotingState) => {
            setVotingState(data)
            if (data.currentSlide !== undefined) {
                setCurrentSlideIndex(data.currentSlide)
            }
        }

        socket.on('votingUpdate', handleVotingUpdate)

        // Initialize voting session
        if (socket.connected) {
            socket.emit('setCurrentTopic', currentTopic)
            socket.emit('setCurrentSlide', currentSlideIndex)
        }

        return () => {
            socket.off('votingUpdate', handleVotingUpdate)
        }
    }, [socket, currentTopic, currentSlideIndex])

    function enableStartButton() {
        toggleStartButton(true);
    }

    function disableStartButton() {
        toggleStartButton(false);
    }

    function redirectToHomepage() {
        redirectUser('/');
    }

    function redirectToPradzia() {
        redirectUser('/pradzia');
    }

    function redirectToSlides() {
        redirectUser('/slides');
    }

    function redirectToVoting() {
        redirectUser('/voting');
    }

    const handleToggleVoting = () => {
        if (socket) {
            socket.emit('enableVoting', !votingState.votingEnabled)
        }
    }

    const handleClearVotes = () => {
        if (socket) {
            socket.emit('clearVotes')
        }
    }

    const handleChangeSlide = (newIndex: number) => {
        if (newIndex >= 0 && newIndex < TOPICS.length) {
            setCurrentSlideIndex(newIndex)
            if (socket) {
                socket.emit('setCurrentSlide', newIndex)
                socket.emit('setCurrentTopic', TOPICS[newIndex])
            }
        }
    }

    // Calculate statistics
    const totalVotes = votingState.results.length
    const averageRating = totalVotes > 0
        ? (votingState.results.reduce((sum, vote) => sum + vote.value, 0) / totalVotes).toFixed(1)
        : '0'

    const chartData = Array.from({ length: 10 }, (_, i) => {
        const value = i + 1
        const count = votingState.results.filter(vote => vote.value === value).length
        return { value, count, percentage: totalVotes > 0 ? (count / totalVotes * 100).toFixed(1) : '0' }
    })

    const maxCount = Math.max(...chartData.map(d => d.count), 1)

    return (
        <div className="min-h-screen bg-gray-50 p-6">
            <div className="max-w-7xl mx-auto">
                <motion.div
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mb-8"
                >
                    <h1 className="text-3xl font-bold text-gray-900 mb-2">
                        Admin Dashboard
                    </h1>
                    <p className="text-gray-600">
                        Manage sessions and view real-time results
                    </p>
                </motion.div>

                {/* Stats Cards */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Connected Users</CardTitle>
                            <Users className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{userCount}</div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Total Votes</CardTitle>
                            <Vote className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{totalVotes}</div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Average Rating</CardTitle>
                            <BarChart3 className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{averageRating}/10</div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Current Topic</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{currentTopic}</div>
                        </CardContent>
                    </Card>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Controls */}
                    <div className="lg:col-span-1 space-y-6">
                        {/* Basic Controls */}
                        <Card>
                            <CardHeader>
                                <CardTitle>Basic Controls</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-3">
                                <div className="grid grid-cols-2 gap-2">
                                    <Button
                                        onClick={enableStartButton}
                                        disabled={isStartButtonEnabled}
                                        variant={isStartButtonEnabled ? "secondary" : "default"}
                                        size="sm"
                                    >
                                        Enable Start
                                    </Button>
                                    <Button
                                        onClick={disableStartButton}
                                        disabled={!isStartButtonEnabled}
                                        variant={!isStartButtonEnabled ? "secondary" : "destructive"}
                                        size="sm"
                                    >
                                        Disable Start
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Navigation */}
                        <Card>
                            <CardHeader>
                                <CardTitle>User Navigation</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-2">
                                <Button
                                    onClick={redirectToHomepage}
                                    variant="outline"
                                    className="w-full"
                                >
                                    Send to Home
                                </Button>
                                <Button
                                    onClick={redirectToPradzia}
                                    variant="outline"
                                    className="w-full"
                                >
                                    Send to Pradzia
                                </Button>
                                <Button
                                    onClick={redirectToSlides}
                                    variant="outline"
                                    className="w-full"
                                >
                                    Send to Slides
                                </Button>
                                <Button
                                    onClick={redirectToVoting}
                                    variant="outline"
                                    className="w-full"
                                >
                                    Send to Voting
                                </Button>
                            </CardContent>
                        </Card>

                        {/* Voting Controls */}
                        <Card>
                            <CardHeader>
                                <CardTitle>Voting Controls</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                {/* Topic Navigation */}
                                <div>
                                    <h3 className="font-medium mb-2">Current Topic</h3>
                                    <div className="grid grid-cols-2 gap-2">
                                        {TOPICS.map((topic, index) => (
                                            <Button
                                                key={topic}
                                                onClick={() => handleChangeSlide(index)}
                                                variant={index === currentSlideIndex ? "default" : "outline"}
                                                size="sm"
                                                className="text-sm"
                                            >
                                                {topic}
                                            </Button>
                                        ))}
                                    </div>
                                </div>

                                {/* Voting Controls */}
                                <div>
                                    <h3 className="font-medium mb-2">Voting Status</h3>
                                    <div className="space-y-2">
                                        <Button
                                            onClick={handleToggleVoting}
                                            variant={votingState.votingEnabled ? "destructive" : "default"}
                                            className="w-full"
                                        >
                                            {votingState.votingEnabled ? 'Disable Voting' : 'Enable Voting'}
                                        </Button>
                                        <Button
                                            onClick={handleClearVotes}
                                            variant="outline"
                                            className="w-full"
                                        >
                                            Clear All Votes
                                        </Button>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    </div>

                    {/* Results and Users */}
                    <div className="lg:col-span-2 space-y-6">
                        {/* Voting Results */}
                        <Card>
                            <CardHeader>
                                <CardTitle>Live Voting Results - {currentTopic}</CardTitle>
                            </CardHeader>
                            <CardContent>
                                {/* Bar Chart */}
                                <div className="space-y-3 mb-6">
                                    {chartData.map(({ value, count, percentage }) => (
                                        <motion.div
                                            key={value}
                                            className="flex items-center"
                                            initial={{ opacity: 0, x: -20 }}
                                            animate={{ opacity: 1, x: 0 }}
                                            transition={{ delay: value * 0.05 }}
                                        >
                                            <span className="w-8 font-medium text-gray-700">
                                                {value}
                                            </span>
                                            <div className="flex-1 mx-3">
                                                <div className="h-8 bg-gray-200 rounded-full overflow-hidden">
                                                    <motion.div
                                                        className="h-full bg-gradient-to-r from-blue-500 to-blue-600 flex items-center justify-end pr-2"
                                                        initial={{ width: 0 }}
                                                        animate={{
                                                            width: maxCount > 0 ? `${(count / maxCount) * 100}%` : '0%'
                                                        }}
                                                        transition={{ duration: 0.8, delay: value * 0.05 }}
                                                    >
                                                        {count > 0 && (
                                                            <span className="text-xs text-white font-medium">
                                                                {percentage}%
                                                            </span>
                                                        )}
                                                    </motion.div>
                                                </div>
                                            </div>
                                            <span className="w-8 text-sm text-gray-600 font-medium">
                                                {count}
                                            </span>
                                        </motion.div>
                                    ))}
                                </div>

                                {/* Detailed Responses */}
                                {votingState.results.length > 0 && (
                                    <div>
                                        <h3 className="font-medium mb-3">All Responses</h3>
                                        <div className="max-h-48 overflow-y-auto space-y-2">
                                            {votingState.results.map((vote, index) => (
                                                <div key={index} className="bg-gray-50 p-3 rounded-lg">
                                                    <div className="flex items-center justify-between mb-1">
                                                        <span className="font-medium">{vote.userName}</span>
                                                        <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded text-sm">
                                                            {vote.value}/10
                                                        </span>
                                                    </div>
                                                    <p className="text-sm text-gray-700">"{vote.reason}"</p>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {votingState.results.length === 0 && (
                                    <div className="text-center py-8 text-gray-500">
                                        No votes yet. Enable voting to start collecting responses.
                                    </div>
                                )}
                            </CardContent>
                        </Card>

                        {/* Connected Users */}
                        <Card>
                            <CardHeader>
                                <CardTitle>Connected Users</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <ConnectedUsers
                                    users={connectedUsers}
                                    userCount={userCount}
                                    isConnected={isConnected}
                                />
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </div>
        </div>
    )
}