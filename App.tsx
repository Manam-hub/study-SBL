
import React, { useState, useEffect, useCallback } from 'react';
import { analyzeMorningThought, generateDemoData } from './services/geminiService';
import BubbleChart from './components/BubbleChart';
import InputForm from './components/InputForm';
import { BubbleData } from './types';
import { Sun } from 'lucide-react';

const App: React.FC = () => {
  const [bubbles, setBubbles] = useState<BubbleData[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [dimensions, setDimensions] = useState({ width: window.innerWidth, height: window.innerHeight });

  // Handle Resize
  useEffect(() => {
    const handleResize = () => {
      setDimensions({ width: window.innerWidth, height: window.innerHeight });
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Handler for adding a new bubble or updating existing one
  const handleAddBubble = async (text: string) => {
    setIsProcessing(true);
    
    const analysis = await analyzeMorningThought(text);

    setBubbles(prev => {
        // Find if a bubble with this category already exists
        const existingIndex = prev.findIndex(b => b.category === analysis.category);

        if (existingIndex >= 0) {
            // Update existing bubble
            const updatedBubbles = [...prev];
            const existing = updatedBubbles[existingIndex];
            
            // Calculate new size (grow with diminishing returns), increased max size for word cloud
            const newSize = Math.min(existing.size + 12, 240);

            updatedBubbles[existingIndex] = {
                ...existing,
                size: newSize,
                count: existing.count + 1,
                items: [...existing.items, text], // Add new text to history
            };
            
            return updatedBubbles;
        } else {
            // Create new bubble
            const newBubble: BubbleData = {
                id: crypto.randomUUID(),
                text: analysis.category, // Display Category Name
                items: [text],
                count: 1,
                category: analysis.category,
                color: analysis.color,
                size: 65 + (analysis.joyScore * 2), // Base size
                x: dimensions.width / 2, // Start center
                y: dimensions.height + 100, // Start below screen
            };
            return [...prev, newBubble];
        }
    });

    setIsProcessing(false);
  };

  const handleDemo = useCallback(async () => {
      setIsProcessing(true);
      const texts = await generateDemoData();
      
      for (const text of texts) {
          await handleAddBubble(text);
          await new Promise(r => setTimeout(r, 500));
      }
      setIsProcessing(false);
  }, [dimensions]);

  return (
    <div className="relative w-full h-screen overflow-hidden">
      
      {/* Background Header */}
      <header className="absolute top-0 left-0 w-full p-8 z-10 flex flex-col items-center pointer-events-none">
        <div className="flex items-center gap-3 bg-white/30 backdrop-blur-md px-6 py-3 rounded-full shadow-sm border border-white/40">
           <Sun className="w-8 h-8 text-orange-500 animate-[spin_10s_linear_infinite]" />
           <h1 className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-orange-600 to-pink-600 tracking-tight">
             בוקר של חיוכים
           </h1>
        </div>
        <p className="mt-2 text-gray-600 font-medium text-lg bg-white/20 backdrop-blur-sm px-4 py-1 rounded-lg">
            שתפו את רגעי האושר הקטנים שלכם
        </p>
      </header>

      {/* Visualization Layer */}
      <div className="absolute inset-0 z-0">
         <BubbleChart 
            data={bubbles} 
            width={dimensions.width} 
            height={dimensions.height} 
         />
      </div>

      {/* Input Layer */}
      <InputForm 
        onSubmit={handleAddBubble} 
        isProcessing={isProcessing}
        onDemo={handleDemo}
      />

    </div>
  );
};

export default App;
