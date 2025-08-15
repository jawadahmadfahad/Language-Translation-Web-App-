import React, { useState, useCallback, useEffect } from 'react';
import { 
  ArrowRightLeft, 
  Copy, 
  Volume2, 
  VolumeX, 
  Loader2, 
  AlertCircle,
  History,
  Trash2,
  X
} from 'lucide-react';
import { LanguageSelector } from './LanguageSelector';
import { TranslationService } from '../services/translationService';
import { useSpeech } from '../hooks/useSpeech';
import { LANGUAGES } from '../constants/languages';
import { TranslationHistory } from '../types';

export const TranslationTool: React.FC = () => {
  const [sourceText, setSourceText] = useState('');
  const [translatedText, setTranslatedText] = useState('');
  const [sourceLang, setSourceLang] = useState('auto');
  const [targetLang, setTargetLang] = useState('en');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [copySuccess, setCopySuccess] = useState('');
  const [history, setHistory] = useState<TranslationHistory[]>([]);
  const [showHistory, setShowHistory] = useState(false);

  const { speak, stopSpeaking, isSpeaking } = useSpeech();

  // Load history from localStorage on component mount
  useEffect(() => {
    const savedHistory = localStorage.getItem('translationHistory');
    if (savedHistory) {
      setHistory(JSON.parse(savedHistory));
    }
  }, []);

  // Save history to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem('translationHistory', JSON.stringify(history));
  }, [history]);

  const handleTranslate = useCallback(async () => {
    if (!sourceText.trim()) {
      setError('Please enter some text to translate');
      return;
    }

    if (sourceLang === targetLang && sourceLang !== 'auto') {
      setError('Source and target languages cannot be the same');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      const result = await TranslationService.translate(sourceText, sourceLang, targetLang);
      setTranslatedText(result.translatedText);

      // Add to history
      const historyItem: TranslationHistory = {
        id: Date.now().toString(),
        originalText: sourceText,
        translatedText: result.translatedText,
        sourceLanguage: sourceLang,
        targetLanguage: targetLang,
        timestamp: Date.now(),
      };

      setHistory(prev => [historyItem, ...prev.slice(0, 9)]); // Keep only last 10 items
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Translation failed');
    } finally {
      setIsLoading(false);
    }
  }, [sourceText, sourceLang, targetLang]);

  const handleSwapLanguages = useCallback(() => {
    if (sourceLang === 'auto') return;
    
    setSourceLang(targetLang);
    setTargetLang(sourceLang);
    setSourceText(translatedText);
    setTranslatedText(sourceText);
  }, [sourceLang, targetLang, sourceText, translatedText]);

  const handleCopy = useCallback(async (text: string, type: 'source' | 'translated') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopySuccess(`${type} text copied!`);
      setTimeout(() => setCopySuccess(''), 2000);
    } catch (err) {
      setError('Failed to copy text');
    }
  }, []);

  const handleSpeak = useCallback((text: string, lang: string) => {
    if (isSpeaking) {
      stopSpeaking();
    } else {
      speak(text, lang);
    }
  }, [speak, stopSpeaking, isSpeaking]);

  const handleHistoryItemClick = useCallback((item: TranslationHistory) => {
    setSourceText(item.originalText);
    setTranslatedText(item.translatedText);
    setSourceLang(item.sourceLanguage);
    setTargetLang(item.targetLanguage);
    setShowHistory(false);
  }, []);

  const clearHistory = useCallback(() => {
    setHistory([]);
    setShowHistory(false);
  }, []);

  const removeHistoryItem = useCallback((id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setHistory(prev => prev.filter(item => item.id !== id));
  }, []);

  const getLanguageName = (code: string) => {
    const lang = LANGUAGES.find(l => l.code === code);
    return lang ? `${lang.flag} ${lang.name}` : code;
  };

  // Auto-translate when source text changes (with debounce)
  useEffect(() => {
    if (!sourceText.trim()) {
      setTranslatedText('');
      return;
    }

    const timeoutId = setTimeout(() => {
      handleTranslate();
    }, 1000);

    return () => clearTimeout(timeoutId);
  }, [sourceText, sourceLang, targetLang]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-100 via-pink-50 via-blue-50 to-cyan-100 py-8 px-4 relative overflow-hidden">
      {/* Animated background elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-gradient-to-br from-purple-400 to-pink-400 rounded-full opacity-20 animate-pulse"></div>
        <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-gradient-to-tr from-blue-400 to-cyan-400 rounded-full opacity-20 animate-pulse delay-1000"></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-gradient-to-r from-teal-400 to-green-400 rounded-full opacity-10 animate-spin" style={{animationDuration: '20s'}}></div>
      </div>
      
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-5xl font-bold bg-gradient-to-r from-purple-600 via-pink-600 to-blue-600 bg-clip-text text-transparent mb-4 animate-pulse">
            Language Translator
          </h1>
          <p className="text-gray-700 text-xl font-medium">
            Translate text between languages instantly
          </p>
          <div className="mt-4 flex justify-center">
            <div className="w-24 h-1 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full"></div>
          </div>
        </div>

        <div className="bg-white/80 backdrop-blur-sm rounded-3xl shadow-2xl overflow-hidden border border-white/20">
          {/* Language Selectors */}
          <div className="bg-gradient-to-r from-purple-50 via-pink-50 to-blue-50 p-6 border-b border-purple-100">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
              <LanguageSelector
                languages={LANGUAGES}
                selectedLanguage={sourceLang}
                onLanguageChange={setSourceLang}
                label="From"
              />
              
              <div className="flex justify-center">
                <button
                  onClick={handleSwapLanguages}
                  disabled={sourceLang === 'auto' || isLoading}
                  className="p-4 rounded-full bg-gradient-to-r from-purple-500 to-pink-500 text-white hover:from-purple-600 hover:to-pink-600 disabled:from-gray-300 disabled:to-gray-400 disabled:cursor-not-allowed transition-all duration-300 transform hover:scale-110 shadow-lg hover:shadow-xl"
                  title="Swap languages"
                >
                  <ArrowRightLeft className="h-6 w-6" />
                </button>
              </div>

              <LanguageSelector
                languages={LANGUAGES.filter(lang => lang.code !== 'auto')}
                selectedLanguage={targetLang}
                onLanguageChange={setTargetLang}
                label="To"
              />
            </div>
          </div>

          {/* Translation Interface */}
          <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-purple-100">
            {/* Source Text */}
            <div className="p-6 bg-gradient-to-br from-white to-purple-50/30">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-bold text-lg bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">Original Text</h3>
                <div className="flex items-center space-x-2">
                  {sourceText && (
                    <>
                      <button
                        onClick={() => handleCopy(sourceText, 'source')}
                        className="p-2 text-purple-500 hover:text-purple-700 hover:bg-purple-100 rounded-full transition-all duration-200 transform hover:scale-110"
                        title="Copy original text"
                      >
                        <Copy className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleSpeak(sourceText, sourceLang)}
                        className="p-2 text-purple-500 hover:text-purple-700 hover:bg-purple-100 rounded-full transition-all duration-200 transform hover:scale-110"
                        title={isSpeaking ? "Stop speaking" : "Speak original text"}
                      >
                        {isSpeaking ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                      </button>
                    </>
                  )}
                </div>
              </div>
              
              <textarea
                value={sourceText}
                onChange={(e) => setSourceText(e.target.value)}
                placeholder="Enter text to translate..."
                className="w-full h-40 p-4 border-2 border-purple-200 rounded-xl resize-none focus:ring-4 focus:ring-purple-200 focus:border-purple-400 transition-all duration-300 bg-white/70 backdrop-blur-sm placeholder-purple-400"
                maxLength={5000}
              />
              
              <div className="flex justify-between items-center mt-2">
                <span className="text-sm text-purple-600 font-medium">
                  {sourceText.length}/5000 characters
                </span>
                {sourceLang !== 'auto' && (
                  <span className="text-sm text-purple-700 font-semibold">
                    {getLanguageName(sourceLang)}
                  </span>
                )}
              </div>
            </div>

            {/* Translated Text */}
            <div className="p-6 bg-gradient-to-br from-blue-50/50 to-cyan-50/50">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-bold text-lg bg-gradient-to-r from-blue-600 to-cyan-600 bg-clip-text text-transparent">Translation</h3>
                <div className="flex items-center space-x-2">
                  {translatedText && (
                    <>
                      <button
                        onClick={() => handleCopy(translatedText, 'translated')}
                        className="p-2 text-blue-500 hover:text-blue-700 hover:bg-blue-100 rounded-full transition-all duration-200 transform hover:scale-110"
                        title="Copy translation"
                      >
                        <Copy className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleSpeak(translatedText, targetLang)}
                        className="p-2 text-blue-500 hover:text-blue-700 hover:bg-blue-100 rounded-full transition-all duration-200 transform hover:scale-110"
                        title={isSpeaking ? "Stop speaking" : "Speak translation"}
                      >
                        {isSpeaking ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                      </button>
                    </>
                  )}
                </div>
              </div>

              <div className="relative">
                <div className="w-full h-40 p-4 bg-white/70 backdrop-blur-sm border-2 border-blue-200 rounded-xl overflow-y-auto">
                  {isLoading ? (
                    <div className="flex items-center justify-center h-full">
                      <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
                      <span className="ml-3 text-blue-600 font-semibold text-lg">Translating...</span>
                    </div>
                  ) : translatedText ? (
                    <p className="text-gray-800 leading-relaxed text-lg">{translatedText}</p>
                  ) : (
                    <p className="text-blue-400 italic text-lg">Translation will appear here...</p>
                  )}
                </div>
              </div>

              <div className="flex justify-end mt-2">
                <span className="text-sm text-blue-700 font-semibold">
                  {getLanguageName(targetLang)}
                </span>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="p-6 bg-gradient-to-r from-purple-50 via-pink-50 to-blue-50 border-t border-purple-100">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
              <button
                onClick={() => setShowHistory(!showHistory)}
                className="flex items-center px-6 py-3 text-purple-600 hover:text-purple-800 hover:bg-purple-100 rounded-xl transition-all duration-200 transform hover:scale-105 font-semibold border-2 border-purple-200 hover:border-purple-300"
              >
                <History className="h-5 w-5 mr-2" />
                History ({history.length})
              </button>

              <button
                onClick={handleTranslate}
                disabled={!sourceText.trim() || isLoading}
                className="px-8 py-4 bg-gradient-to-r from-purple-500 via-pink-500 to-blue-500 text-white rounded-xl hover:from-purple-600 hover:via-pink-600 hover:to-blue-600 disabled:from-gray-300 disabled:via-gray-400 disabled:to-gray-500 disabled:cursor-not-allowed transition-all duration-300 font-bold text-lg shadow-lg hover:shadow-xl transform hover:scale-105"
              >
                {isLoading ? (
                  <span className="flex items-center">
                    <Loader2 className="h-5 w-5 animate-spin mr-3" />
                    Translating...
                  </span>
                ) : (
                  'Translate'
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Status Messages */}
        {error && (
          <div className="mt-6 p-4 bg-gradient-to-r from-red-50 to-pink-50 border-2 border-red-200 rounded-xl flex items-center shadow-lg">
            <AlertCircle className="h-6 w-6 text-red-500 mr-3" />
            <span className="text-red-700 font-semibold">{error}</span>
          </div>
        )}

        {copySuccess && (
          <div className="mt-6 p-4 bg-gradient-to-r from-green-50 to-emerald-50 border-2 border-green-200 rounded-xl flex items-center shadow-lg">
            <Copy className="h-6 w-6 text-green-500 mr-3" />
            <span className="text-green-700 font-semibold">{copySuccess}</span>
          </div>
        )}

        {/* History Panel */}
        {showHistory && (
          <div className="mt-8 bg-white/80 backdrop-blur-sm rounded-3xl shadow-2xl overflow-hidden border border-white/20">
            <div className="flex items-center justify-between p-6 border-b border-purple-100 bg-gradient-to-r from-purple-50 to-pink-50">
              <h3 className="text-xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">Translation History</h3>
              <div className="flex items-center space-x-2">
                {history.length > 0 && (
                  <button
                    onClick={clearHistory}
                    className="px-4 py-2 text-sm text-red-600 hover:text-red-800 hover:bg-red-50 rounded-xl transition-all duration-200 font-semibold border border-red-200 hover:border-red-300"
                  >
                    Clear All
                  </button>
                )}
                <button
                  onClick={() => setShowHistory(false)}
                  className="p-2 text-purple-500 hover:text-purple-700 hover:bg-purple-100 rounded-full transition-all duration-200 transform hover:scale-110"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="max-h-96 overflow-y-auto">
              {history.length === 0 ? (
                <div className="p-12 text-center">
                  <History className="h-16 w-16 mx-auto mb-4 text-purple-300" />
                  <p className="text-purple-500 text-lg font-medium">No translation history yet</p>
                </div>
              ) : (
                <div className="p-4 space-y-2">
                  {history.map((item) => (
                    <div
                      key={item.id}
                      onClick={() => handleHistoryItemClick(item)}
                      className="p-4 border-2 border-purple-100 rounded-xl hover:bg-gradient-to-r hover:from-purple-50 hover:to-pink-50 cursor-pointer transition-all duration-200 group transform hover:scale-[1.02] hover:shadow-lg"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center text-sm text-purple-600 mb-2 font-medium">
                            <span>{getLanguageName(item.sourceLanguage)}</span>
                            <ArrowRightLeft className="h-4 w-4 mx-2 text-pink-500" />
                            <span>{getLanguageName(item.targetLanguage)}</span>
                            <span className="ml-auto text-xs text-gray-500">
                              {new Date(item.timestamp).toLocaleString()}
                            </span>
                          </div>
                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <p className="text-sm text-gray-800 truncate font-medium">{item.originalText}</p>
                            </div>
                            <div>
                              <p className="text-sm text-blue-700 truncate font-medium">{item.translatedText}</p>
                            </div>
                          </div>
                        </div>
                        <button
                          onClick={(e) => removeHistoryItem(item.id, e)}
                          className="ml-2 p-2 text-gray-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all duration-200 hover:bg-red-50 rounded-full"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};