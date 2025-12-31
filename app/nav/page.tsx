'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Users, Vote, BarChart3, Settings } from 'lucide-react'
import { useSocket } from '@/app/hooks/useSocket'

export default function Navigation() {
    const { userCount, isConnected } = useSocket()

    const pages = [
        {
            href: '/',
            title: 'Home',
            description: 'Main landing page',
            icon: <Users className="w-6 h-6" />
        },
        {
            href: '/pradzia',
            title: 'Pradzia',
            description: 'Introduction page',
            icon: <Settings className="w-6 h-6" />
        },
        {
            href: '/slides',
            title: 'Slides',
            description: 'Slide presentation',
            icon: <BarChart3 className="w-6 h-6" />
        },
        {
            href: '/voting',
            title: 'Voting',
            description: 'Interactive voting with bar charts',
            icon: <Vote className="w-6 h-6" />
        },
        {
            href: '/admin',
            title: 'Admin',
            description: 'Admin dashboard and controls',
            icon: <Settings className="w-6 h-6" />
        }
    ]

    return (
        <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-100 p-8">
            <div className="max-w-6xl mx-auto">
                <motion.div
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="text-center mb-12"
                >
                    <h1 className="text-4xl font-bold text-gray-900 mb-4">
                        Navigation Hub
                    </h1>
                    <p className="text-lg text-gray-600 mb-4">
                        Choose a page to navigate to
                    </p>
                    <div className="inline-flex items-center gap-2 bg-white rounded-full px-4 py-2 shadow-sm">
                        <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'}`} />
                        <span className="text-sm font-medium">
                            {isConnected ? `${userCount} users connected` : 'Disconnected'}
                        </span>
                    </div>
                </motion.div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {pages.map((page, index) => (
                        <motion.div
                            key={page.href}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: index * 0.1 }}
                        >
                            <Link href={page.href}>
                                <Card className="h-full transition-all duration-300 hover:shadow-lg hover:scale-105 cursor-pointer border-2 hover:border-blue-300">
                                    <CardHeader className="text-center pb-3">
                                        <div className="w-12 h-12 mx-auto mb-3 flex items-center justify-center bg-gradient-to-br from-blue-500 to-purple-600 text-white rounded-xl">
                                            {page.icon}
                                        </div>
                                        <CardTitle className="text-xl font-bold">
                                            {page.title}
                                        </CardTitle>
                                    </CardHeader>
                                    <CardContent className="text-center">
                                        <p className="text-gray-600 mb-4">
                                            {page.description}
                                        </p>
                                        <Button
                                            variant="outline"
                                            className="w-full"
                                        >
                                            Visit Page →
                                        </Button>
                                    </CardContent>
                                </Card>
                            </Link>
                        </motion.div>
                    ))}
                </div>

                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.8 }}
                    className="mt-12 text-center"
                >
                    <div className="bg-white rounded-lg p-6 shadow-md max-w-2xl mx-auto">
                        <h2 className="text-xl font-semibold mb-3">How to Use</h2>
                        <div className="text-left space-y-2 text-gray-700">
                            <p><strong>Home:</strong> Users enter their names and wait for admin to enable start button</p>
                            <p><strong>Pradzia:</strong> Introduction or welcome page</p>
                            <p><strong>Slides:</strong> Regular slide presentation</p>
                            <p><strong>Voting:</strong> Interactive voting on topics with real-time bar chart results</p>
                            <p><strong>Admin:</strong> Control panel to manage sessions, enable voting, and redirect users</p>
                        </div>
                    </div>
                </motion.div>
            </div>
        </div>
    )
}