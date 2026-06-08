import API from '../api';

class AISuggestionService {
  constructor() {
    this.useBackendProxy = true;
  }

  async generateSuggestions(inputText, context = []) {
    if (!inputText || inputText.length < 2) {
      return this.getDefaultSuggestions();
    }

    try {
      return await this.fetchSuggestionsFromBackend(inputText, context);
    } catch (error) {
      return this.getDefaultSuggestions();
    }
  }

  // Fetch suggestions via backend proxy 
  async fetchSuggestionsFromBackend(inputText, context) {
    try {
      const response = await API.post('/ai/suggestions', {
        input: inputText,
        context: context,
        max_suggestions: 3
      });

      return response.data.suggestions || this.getDefaultSuggestions();
    } catch (error) {
      throw error;
    }
  }

  // Default fallback suggestions
  getDefaultSuggestions() {
    return [
      "Thanks for your message!",
      "That's interesting, tell me more.",
      "I'll get back to you soon."
    ];
  }
}

const aiSuggestionService = new AISuggestionService();

export default aiSuggestionService;
