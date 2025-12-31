'use client'

import { cn } from '@/lib/utils'
import { useState } from 'react'
import { Input } from '../../components/ui/input';


interface NameInputProps {
    onSetName: (name: string) => void
    currentName: string
    className?: string
}

export default function NameInput({ onSetName, currentName, className }: NameInputProps) {
    const [inputName, setInputName] = useState('')
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [isEditing, setIsEditing] = useState(false)

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!inputName.trim()) return

        setIsSubmitting(true)
        onSetName(inputName.trim())
        setInputName('')
        setIsEditing(false)

        // Brief delay for UX feedback
        setTimeout(() => setIsSubmitting(false), 500)
    }

    const handleEdit = () => {
        setInputName(currentName)
        setIsEditing(true)
    }

    const handleCancel = () => {
        setInputName('')
        setIsEditing(false)
    }

    // Show input form if no name is set OR if editing
    if (!currentName || isEditing) {
        return (
            <div className={cn("space-y-2", className)}>
                <form onSubmit={handleSubmit} className="flex items-center gap-2">
                    <Input
                        className='text-white'
                        value={inputName}
                        onChange={(e) => setInputName(e.target.value)}
                        placeholder="Vardas"
                        maxLength={20}
                        disabled={isSubmitting}
                        autoFocus={isEditing}
                    />
                    <button
                        type="submit"
                        disabled={!inputName.trim() || isSubmitting}
                        className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed dark:bg-blue-500 dark:hover:bg-blue-600"
                    >
                        {isSubmitting ? 'Nustatoma...' : isEditing ? 'Išsaugoti' : 'Pradėti'}
                    </button>
                    {isEditing && (
                        <button
                            type="button"
                            onClick={handleCancel}
                            className="rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50 focus:outline-none focus:ring-2 focus:ring-zinc-500 focus:ring-offset-2 dark:border-zinc-600 dark:text-zinc-300 dark:hover:bg-zinc-800"
                        >
                            Atšaukti
                        </button>
                    )}
                </form>
                {isEditing && (
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">
                        Redaguojate vardą. Paspaskite "Išsaugoti" arba "Atšaukti".
                    </p>
                )}
            </div>
        )
    }

    // Show current name with edit button
    return (
        <div className={cn("flex items-center justify-between gap-3 rounded-lg border border-green-200 bg-green-50 px-4 py-3 dark:border-green-800 dark:bg-green-900/20", className)}>
            <div className="flex items-center gap-2">
                <div className="h-2 w-2 rounded-full bg-green-500"></div>
                <span className="text-sm font-medium text-green-700 dark:text-green-300">
                    <span className="font-semibold">{currentName}</span>
                </span>
            </div>
            <button
                onClick={handleEdit}
                className="rounded-md bg-green-100 px-3 py-1 text-xs font-medium text-green-700 hover:bg-green-200 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 dark:bg-green-800/50 dark:text-green-300 dark:hover:bg-green-700/50"
            >
                Keisti
            </button>
        </div>
    )
}