'use client'

import { useSocket } from './hooks/useSocket'
import NameInput from './components/NameInput'
import { Button } from '../components/ui/button'
import { redirect } from 'next/navigation'

export default function Home() {
  const { isStartButtonEnabled, currentUserName, setUserName } = useSocket()

  return (
    <div className="flex min-h-screen items-center justify-center font-sans bg-black p-4">
      <div className="w-full max-w-md space-y-6">
        <div className='flex flex-col w-full gap-4 justify-between items-center'>
          <NameInput
            className='w-full'
            onSetName={setUserName}
            currentName={currentUserName}
          />
          {
            currentUserName &&
            <Button disabled={!isStartButtonEnabled} onClick={() => redirect('/pradzia')} className='cursor-pointer w-full'>
              Pirmyn!
            </Button>
          }
        </div>
      </div>
    </div>
  )
}
