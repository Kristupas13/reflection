'use client'

import { ConnectedUser } from "../hooks/useSocket"

interface ConnectedUsersProps {
    users: ConnectedUser[]
    userCount: number
    isConnected: boolean
}

export default function ConnectedUsers({ users, userCount, isConnected }: ConnectedUsersProps) {
    if (!isConnected) {
        return (
            <div className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
                <div className="flex items-center gap-2">
                    <div className="h-2 w-2 rounded-full bg-red-500"></div>
                    <span className="text-sm font-medium text-zinc-600 dark:text-zinc-400">
                        Connecting...
                    </span>
                </div>
            </div>
        )
    }

    return (
        <div className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <div className="flex items-center gap-2 mb-3">
                <div className="h-2 w-2 rounded-full bg-green-500"></div>
                <span className="text-sm font-medium text-zinc-900 dark:text-zinc-50">
                    {userCount} {userCount === 1 ? 'person' : 'people'} online
                </span>
            </div>

            {users.length > 0 ? (
                <div className="space-y-2">
                    <h4 className="text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wide">
                        Active Users
                    </h4>
                    <div className="space-y-1 max-h-32 overflow-y-auto">
                        {users.map((user) => (
                            <div
                                key={user.id}
                                className="flex items-center gap-2 rounded-md bg-zinc-50 px-2 py-1 text-sm dark:bg-zinc-800"
                            >
                                <div className="h-1.5 w-1.5 rounded-full bg-blue-500"></div>
                                <span className="font-medium text-zinc-900 dark:text-zinc-100">
                                    {user.name}
                                </span>
                                <span className="ml-auto text-xs text-zinc-500 dark:text-zinc-400">
                                    {new Date(user.joinedAt).toLocaleTimeString([], {
                                        hour: '2-digit',
                                        minute: '2-digit'
                                    })}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
            ) : (
                <div className="text-xs text-zinc-500 dark:text-zinc-400">
                    {userCount > 1 ? 'Other users haven\'t set their names yet' : 'You\'re the only one here!'}
                </div>
            )}
        </div>
    )
}