import { TranslationResult } from '../types';

export class TranslationService {
  private static readonly BASE_URL = 'https://api.mymemory.translated.net/get';

  // Map our language codes to MyMemory API compatible codes
  private static mapLanguageCode(code: string): string {
    const languageMap: { [key: string]: string } = {
      'zh': 'zh-CN',
      'auto': 'en', // Fallback to English for auto-detection
    };
    return languageMap[code] || code;
  }

  static async translate(
    text: string,
    sourceLang: string,
    targetLang: string
  ): Promise<TranslationResult> {
    if (!text.trim()) {
      throw new Error('Text cannot be empty');
    }

    // Map language codes to API compatible format
    const mappedSourceLang = this.mapLanguageCode(sourceLang);
    const mappedTargetLang = this.mapLanguageCode(targetLang);
    
    const langPair = `${mappedSourceLang}|${mappedTargetLang}`;

    const url = `${this.BASE_URL}?q=${encodeURIComponent(text)}&langpair=${langPair}`;

    try {
      const response = await fetch(url);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();

      if (data.responseStatus !== 200) {
        throw new Error(data.responseDetails || 'Translation failed');
      }

      return {
        translatedText: data.responseData.translatedText,
        sourceLanguage: sourceLang,
        targetLanguage: targetLang,
        originalText: text,
        timestamp: Date.now(),
      };
    } catch (error) {
      if (error instanceof Error) {
        throw new Error(`Translation failed: ${error.message}`);
      }
      throw new Error('Translation failed: Unknown error');
    }
  }

  static async detectLanguage(text: string): Promise<string> {
    try {
      const result = await this.translate(text, 'auto', 'en');
      // MyMemory doesn't provide language detection info directly
      // This is a simplified implementation
      return 'auto';
    } catch (error) {
      return 'auto';
    }
  }
}