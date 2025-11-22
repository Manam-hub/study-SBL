import React, { useState } from 'react';
import { Loader2, Send, Sparkles } from 'lucide-react';

interface InputFormProps {
  onSubmit: (text: string) => Promise<void>;
  isProcessing: boolean;
  onDemo: () => void;
}

const InputForm: React.FC<InputFormProps> = ({ onSubmit, isProcessing, onDemo }) => {
  const [input, setInput] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isProcessing) return;
    await onSubmit(input);
    setInput('');
  };

  return (
    <div className="fixed bottom-0 left-0 w-full p-6 z-20 flex flex-col items-center justify-center pointer-events-none">
      <div className="w-full max-w-xl pointer-events-auto">
        <form 
          onSubmit={handleSubmit}
          className="relative group transition-all duration-300 transform hover:-translate-y-1"
        >
          <div className="absolute -inset-1 bg-gradient-to-r from-pink-400 via-orange-300 to-blue-400 rounded-2xl blur opacity-30 group-hover:opacity-60 transition duration-1000 group-hover:duration-200"></div>
          
          <div className="relative flex items-center bg-white/90 backdrop-blur-xl border border-white/50 shadow-2xl rounded-2xl p-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="מה הדבר הראשון שגורם לך לחייך בבוקר?"
              className="flex-1 bg-transparent px-4 py-3 text-gray-800 placeholder-gray-400 outline-none text-lg font-medium"
              disabled={isProcessing}
            />
            
            <button
              type="submit"
              disabled={!input.trim() || isProcessing}
              className={`p-3 rounded-xl flex items-center justify-center transition-all duration-300
                ${input.trim() && !isProcessing
                  ? 'bg-gradient-to-tr from-orange-400 to-pink-500 text-white shadow-lg hover:shadow-orange-300/50' 
                  : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                }`}
            >
              {isProcessing ? (
                <Loader2 className="w-6 h-6 animate-spin" />
              ) : (
                <Send className="w-6 h-6 ml-1" /> // ml-1 because of RTL visual centering
              )}
            </button>
          </div>
        </form>

        <div className="mt-4 flex justify-center space-x-4 space-x-reverse">
            <button 
                onClick={onDemo}
                className="text-xs text-gray-500 hover:text-blue-600 transition-colors flex items-center gap-1 bg-white/40 px-3 py-1 rounded-full backdrop-blur-sm pointer-events-auto"
            >
                <Sparkles className="w-3 h-3" />
                מלא בדוגמאות (Demo Mode)
            </button>
        </div>
      </div>
    </div>
  );
};

export default InputForm;