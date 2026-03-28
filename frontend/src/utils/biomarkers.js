/**
 * Speech biomarker extraction utilities
 * Analyzes transcript text for cognitive decline markers
 */

/**
 * Calculate words per minute given transcript and duration in seconds
 */
export function calcSpeechRate(transcript, durationSeconds) {
  if (!transcript || durationSeconds <= 0) return 0;
  const words = transcript.trim().split(/\s+/).filter(Boolean).length;
  return Math.round((words / durationSeconds) * 60);
}

/**
 * Count hesitation markers in transcript
 */
export function countHesitations(transcript) {
  if (!transcript) return 0;
  const hesitationWords = /\b(uh+|um+|er+|ah+|hmm+|like|you know|sort of|kind of|i mean)\b/gi;
  return (transcript.match(hesitationWords) || []).length;
}

/**
 * Calculate first-person pronoun ratio
 * High ratio may indicate self-referential / depressive patterns
 */
export function calcPronounRatio(transcript) {
  if (!transcript) return 0;
  const words = transcript.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return 0;

  const firstPerson = /^(i|me|my|mine|myself)$/i;
  const allPronouns = /^(i|me|my|mine|myself|we|us|our|ours|you|your|he|she|it|they|them|their)$/i;

  const fp = words.filter(w => firstPerson.test(w)).length;
  const all = words.filter(w => allPronouns.test(w)).length;

  return all > 0 ? parseFloat((fp / all).toFixed(3)) : 0;
}

/**
 * Estimate idea density as unique meaningful words / total words
 * (Simplified proxy — real idea density requires syntactic parsing)
 */
export function estimateIdeaDensity(transcript) {
  if (!transcript) return 0;
  const stopwords = new Set([
    'the','a','an','is','are','was','were','be','been','being',
    'have','has','had','do','does','did','will','would','could','should',
    'and','but','or','so','if','in','on','at','to','for','of','with',
    'i','me','my','you','he','she','it','we','they','uh','um','er'
  ]);
  const words = transcript.toLowerCase().trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return 0;

  const meaningful = words.filter(w => !stopwords.has(w) && w.length > 2);
  const density = meaningful.length / words.length;
  return parseFloat(density.toFixed(3));
}

/**
 * Type-token ratio (vocabulary richness)
 */
export function calcVocabularyRichness(transcript) {
  if (!transcript) return 0;
  const words = transcript.toLowerCase().trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return 0;
  const unique = new Set(words);
  return parseFloat((unique.size / words.length).toFixed(3));
}

/**
 * Bundle all speech biomarkers from a transcript + duration
 */
export function extractSpeechBiomarkers(transcript, durationSeconds = 60) {
  return {
    speechRate: calcSpeechRate(transcript, durationSeconds),
    hesitationCount: countHesitations(transcript),
    pronounRatio: calcPronounRatio(transcript),
    ideaDensity: estimateIdeaDensity(transcript),
    vocabularyRichness: calcVocabularyRichness(transcript),
    wordCount: transcript ? transcript.trim().split(/\s+/).filter(Boolean).length : 0,
  };
}
