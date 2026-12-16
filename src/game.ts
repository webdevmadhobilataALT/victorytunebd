export const limit = 10
export const questionCount = 20
export const quizTitle = 'বিজয়ের সুরমালা'

export type Choice = { id: number; title: string }
export type Question = {
  songId: number
  audioUrl: string
  duration: number
  correctId: number
  choices: Choice[]
}
export type Quiz = { available: number; questions: Question[] }

export async function loadQuiz(signal: AbortSignal): Promise<Quiz> {
  // Netlify build: VITE_API_BASE_URL = the Render backend, e.g. https://victory-tune-bd.onrender.com
  const apiBase = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '')
  const endpoint = import.meta.env.VITE_QUIZ_URL || `${apiBase}/api/victory-music/quiz/`
  const response = await fetch(endpoint, { signal, cache: 'no-store', credentials: 'same-origin' })
  if (!response.ok) throw new Error('Quiz unavailable')
  const data: Quiz = await response.json()
  if (!data || !Number.isInteger(data.available) || data.available < 0 || !Array.isArray(data.questions)) throw new Error('Invalid quiz')
  if (data.available < questionCount && data.questions.length === 0) return data
  if (data.available < questionCount || data.questions.length !== questionCount) throw new Error('Invalid question count')
  const used = new Set<number>()
  for (const question of data.questions) {
    if (!question || !Number.isInteger(question.songId) || used.has(question.songId) || question.duration !== limit || question.correctId !== question.songId || typeof question.audioUrl !== 'string' || !question.audioUrl.trim() || !Array.isArray(question.choices) || question.choices.length !== 4) throw new Error('Invalid question')
    const audioUrl = new URL(question.audioUrl, response.url || new URL(endpoint, window.location.href))
    if (!['http:', 'https:'].includes(audioUrl.protocol)) throw new Error('Invalid audio location')
    question.audioUrl = audioUrl.href
    const ids = new Set<number>()
    const titles = new Set<string>()
    for (const choice of question.choices) {
      if (!choice || !Number.isInteger(choice.id) || typeof choice.title !== 'string' || !choice.title.trim() || ids.has(choice.id) || titles.has(choice.title)) throw new Error('Invalid choice')
      ids.add(choice.id)
      titles.add(choice.title)
    }
    if (!ids.has(question.correctId)) throw new Error('Missing correct answer')
    used.add(question.songId)
  }
  return data
}

export function recordAnswer(answers: number[], index: number, choice: number, deadline: number, now: number) {
  if (answers.length !== index) return answers
  return [...answers, now >= deadline ? -1 : choice]
}

export function countCorrect(questions: Question[], answers: number[]) {
  return answers.reduce((score, answer, index) => {
    const question = questions[index]
    return score + Number(!!question && question.choices[answer]?.id === question.correctId)
  }, 0)
}

export const historyNotes = [
  '১৯৭১ সালের মুক্তিযুদ্ধে বিজয়ের স্মরণে বাংলাদেশে ১৬ ডিসেম্বর বিজয় দিবস পালিত হয়।',
  '২৬ মার্চের স্বাধীনতা দিবস ও ১৬ ডিসেম্বরের বিজয় দিবস ১৯৭১ সালের দুটি আলাদা ঘটনা স্মরণ করায়।',
  'মুক্তিযুদ্ধের সময় স্বাধীন বাংলা বেতার কেন্দ্র থেকে সংবাদ, গান ও কথিকা প্রচার করা হতো।',
  'রবীন্দ্রনাথ ঠাকুরের লেখা ‘আমার সোনার বাংলা’ বাংলাদেশের জাতীয় সংগীত।',
]
