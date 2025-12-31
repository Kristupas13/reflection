'use client'

import SlideShow from "../components/SlideShow";
import {
    WelcomeSlide,
    AboutSlide,
    ServicesSlide,
    ContactSlide,
    AreYouReadSlide,
    AreYouSureSlide,
    LetsGoSlide
} from "../components/ExampleSlides";
import { useSocket } from "../hooks/useSocket";

export default function SlidesPage() {
    // Initialize socket connection to receive broadcasts
    useSocket();

    const slides = [
        // Slide with custom header and manual advance
        {
            component: WelcomeSlide,
            props: { headerText: "Welcome to Our Presentation!" },
            allowManualAdvance: true // This slide will wait for user to click button
        },
        // Another manual advance slide with custom text
        {
            component: AreYouReadSlide,
            props: { headerText: "Ready for the Journey?" },
            allowManualAdvance: true
        },
        // Yet another manual slide
        {
            component: AreYouSureSlide,
            props: { headerText: "Are you absolutely sure?" },
            allowManualAdvance: true
        },
        // Final celebration slide with custom messages
        {
            component: LetsGoSlide,
            props: {
                headerText: "Amazing! Let's Begin!",
                celebrationText: "🎊 The adventure starts now! 🎊"
            }
        },
        // These will auto-advance normally
        AboutSlide,
        ServicesSlide,
        ContactSlide,
    ];

    const handleSlideChange = (slideIndex: number) => {
        console.log(`Current slide: ${slideIndex + 1}`);
    };

    return (
        <div className="w-full h-screen">
            <SlideShow
                slides={slides}
                onSlideChange={handleSlideChange}
                showNavigation={true}
                className="w-full h-full"
                autoAdvanceInterval={3000} // Auto-advance every 3 seconds (for non-manual slides)
                allowAutoAdvance={true} // Show play/pause controls
            />
        </div>
    );
}