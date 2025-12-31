'use client'

import { useSocket } from '../hooks/useSocket';
import NameInput from '../components/NameInput';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

// Mapping object to customize display names
const nameMapping: Record<string, string> = {
    "arturas": "homie",
    "ieva": "Ieva",
    "karolina": "Karolina",
    "martynas": "💋",
    "sandra": "bebrs",
    "deividas": "🎅🏿",
    // Add more mappings as needed
} as const;

export default function PradziaPage() {
    const { currentUserName, setUserName } = useSocket();

    // Get display name from mapping or use original name as fallback
    const getDisplayName = (userName: string): string => {
        return nameMapping[userName] || userName;
    };


    if (!currentUserName) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 text-white p-8">
                <div className="text-center max-w-md">
                    <div className="mb-8">
                        <h1 className="text-4xl font-bold mb-4">Sveiki atvykę! 🌟</h1>
                        <p className="text-xl mb-6">
                            Prašome prisistayti, kad galėtume pradėti mūsų pokalbį
                        </p>
                    </div>
                    <NameInput
                        onSetName={setUserName}
                        currentName={currentUserName}
                        className="w-full"
                    />
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 text-white p-8">
            <div className="max-w-4xl mx-auto">
                <div className="text-center mb-12">
                    <h1 className="text-5xl font-bold mb-6">
                        Yo, {getDisplayName(currentUserName.toLocaleLowerCase())}
                    </h1>
                    <div className="text-2xl mb-8 leading-relaxed">
                        Labai džiaugiuosi, kad mes esame draugai ir galim švęsti Naujuosius metus kartu! ❤️
                    </div>
                </div>

                <div className="bg-white/10 backdrop-blur-sm rounded-xl p-8 mb-8 shadow-2xl">
                    <h2 className="text-3xl font-semibold mb-6 text-center">
                        Pažvelkime atgal į praėjusius metus 📅
                    </h2>
                    <div className="text-lg space-y-4 text-center">
                        <p>
                            2025-ieji metai buvo kupini išbandymų, pergalių ir augimo.
                            Dabar laikas atsisėsti, atsipalaiduoti ir kartu apmąstyti
                            visus tuos nuostabius momentus, kurie mus formavo.
                        </p>
                        <p>
                            Pasidalinkime prisiminimais, svajonėmis ir viltimis naujiem metam!
                        </p>
                    </div>
                </div>
                <div className="text-center text-black">
                    <Button variant={"outline"} asChild>
                        <Link href={"/voting"}>
                            Judam
                        </Link>
                    </Button>
                </div>
            </div>
        </div>
    );
}