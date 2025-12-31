'use client'

import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { ChevronLeft, Play, Pause } from "lucide-react";

export const slideVariants = {
    initial: {
        opacity: 0,
        x: 50,
    },
    animate: {
        opacity: 1,
        x: 0,
        transition: {
            duration: 0.6,
            ease: "easeOut",
        },
    },
    exit: {
        opacity: 0,
        x: -50,
        transition: {
            duration: 0.4,
            ease: "easeIn",
        },
    },
};

type SlideComponent = React.ComponentType<any>;

type SlideConfig = {
    component: SlideComponent;
    props?: Record<string, any>;
    allowManualAdvance?: boolean; // If true, slide controls its own advancement
};

type SlideShowProps = {
    slides: (SlideComponent | SlideConfig)[];
    onSlideChange?: (currentSlide: number) => void;
    showNavigation?: boolean;
    className?: string;
    autoAdvanceInterval?: number; // in milliseconds, 0 or undefined means no auto-advance
    allowAutoAdvance?: boolean; // whether to show play/pause controls
};

export default function SlideShow({
    slides,
    onSlideChange,
    showNavigation = true,
    className = "",
    autoAdvanceInterval = 0,
    allowAutoAdvance = false
}: SlideShowProps) {
    const [currentSlide, setCurrentSlide] = useState(0);
    const [isAutoAdvancing, setIsAutoAdvancing] = useState(autoAdvanceInterval > 0);
    const [maxVisitedSlide, setMaxVisitedSlide] = useState(0);
    const intervalRef = useRef<NodeJS.Timeout | null>(null);

    // Auto-advance logic
    useEffect(() => {
        const currentSlideConfig = typeof slides[currentSlide] === 'function'
            ? { component: slides[currentSlide] as SlideComponent, allowManualAdvance: false }
            : slides[currentSlide] as SlideConfig;

        // Don't auto-advance if current slide has manual advance enabled
        if (currentSlideConfig.allowManualAdvance) {
            return;
        }

        if (isAutoAdvancing && autoAdvanceInterval > 0) {
            intervalRef.current = setInterval(() => {
                setCurrentSlide(prev => {
                    const nextSlide = prev + 1;
                    if (nextSlide < slides.length) {
                        setMaxVisitedSlide(Math.max(maxVisitedSlide, nextSlide));
                        onSlideChange?.(nextSlide);
                        return nextSlide;
                    } else {
                        // Stop auto-advancing when we reach the end
                        setIsAutoAdvancing(false);
                        return prev;
                    }
                });
            }, autoAdvanceInterval);
        }

        return () => {
            if (intervalRef.current) {
                clearInterval(intervalRef.current);
            }
        };
    }, [isAutoAdvancing, autoAdvanceInterval, slides.length, maxVisitedSlide, onSlideChange, currentSlide]);

    // Update max visited slide when manually changing slides
    useEffect(() => {
        setMaxVisitedSlide(Math.max(maxVisitedSlide, currentSlide));
    }, [currentSlide]);

    const goToPreviousSlide = () => {
        if (currentSlide > 0) {
            const newSlide = currentSlide - 1;
            setCurrentSlide(newSlide);
            onSlideChange?.(newSlide);
        }
    };

    const goToSlide = (slideIndex: number) => {
        if (slideIndex >= 0 && slideIndex < slides.length && slideIndex <= maxVisitedSlide) {
            setCurrentSlide(slideIndex);
            onSlideChange?.(slideIndex);
        }
    };

    const toggleAutoAdvance = () => {
        setIsAutoAdvancing(!isAutoAdvancing);
    };

    // Get current slide configuration
    const getCurrentSlideConfig = () => {
        const slide = slides[currentSlide];
        if (typeof slide === 'function') {
            return { component: slide, props: {}, allowManualAdvance: false };
        }
        return { component: slide.component, props: slide.props || {}, allowManualAdvance: slide.allowManualAdvance || false };
    };

    const currentSlideConfig = getCurrentSlideConfig();
    const CurrentSlideComponent = currentSlideConfig.component;

    // Props to pass to slide components
    const slideProps = {
        ...currentSlideConfig.props,
        onPrevious: goToPreviousSlide,
        canGoNext: currentSlide < slides.length - 1,
        canGoPrevious: currentSlide > 0,
        slideIndex: currentSlide,
        totalSlides: slides.length,
    };

    return (
        <div className={`relative w-full h-full ${className}`}>
            {/* Slide Container */}
            <div className="relative w-full h-full overflow-hidden">
                <AnimatePresence mode="wait">
                    <motion.div
                        key={currentSlide}
                        variants={slideVariants}
                        initial="initial"
                        animate="animate"
                        exit="exit"
                        className="absolute inset-0 w-full h-full"
                    >
                        <CurrentSlideComponent {...slideProps} />
                    </motion.div>
                </AnimatePresence>
            </div>

            {/* Navigation */}
            {showNavigation && (
                <div className="absolute top-4 left-4 flex flex-col gap-2">
                    {/* Auto-advance controls */}
                    {allowAutoAdvance && autoAdvanceInterval > 0 && (
                        <Button
                            onClick={toggleAutoAdvance}
                            variant="outline"
                            size="sm"
                            className="flex items-center gap-1"
                        >
                            {isAutoAdvancing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                            {isAutoAdvancing ? 'Pause' : 'Play'}
                        </Button>
                    )}

                    {/* Back Button */}
                    {currentSlide > 0 && (
                        <Button
                            onClick={goToPreviousSlide}
                            variant="outline"
                            size="sm"
                            className="flex items-center gap-1"
                        >
                            <ChevronLeft className="w-4 h-4" />
                            Back
                        </Button>
                    )}
                </div>
            )}

            {/* Slide Counter */}
            {showNavigation && (
                <div className="absolute bottom-4 right-4 text-sm text-gray-600 bg-white/80 px-2 py-1 rounded">
                    {currentSlide + 1} / {slides.length}
                </div>
            )}
        </div>
    );
}

// Helper hook for programmatic navigation
export function useSlideNavigation() {
    const [slideShowRef, setSlideShowRef] = useState<{
        goToNext: () => void;
        goToPrevious: () => void;
        goToSlide: (index: number) => void;
        currentSlide: number;
    } | null>(null);

    return slideShowRef;
}