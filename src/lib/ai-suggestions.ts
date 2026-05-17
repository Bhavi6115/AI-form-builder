import type { QuestionType } from './supabase';

export interface AISuggestion {
  text: string;
  type: QuestionType;
  options?: string[];
}

const SUGGESTION_TEMPLATES: Record<string, { questions: { text: string; type: QuestionType; options?: string[] }[] }> = {
  customer_feedback: {
    questions: [
      { text: 'How would you rate your overall experience?', type: 'rating' },
      { text: 'What did you like most about our service?', type: 'textarea' },
      { text: 'What could we improve?', type: 'textarea' },
      { text: 'How likely are you to recommend us to a friend?', type: 'rating' },
      { text: 'Which features do you use most?', type: 'checkbox', options: ['Product Quality', 'Customer Support', 'Pricing', 'User Interface', 'Speed'] },
      { text: 'Would you use our service again?', type: 'multiple_choice', options: ['Definitely', 'Probably', 'Not Sure', 'Probably Not', 'Definitely Not'] },
    ],
  },
  event_registration: {
    questions: [
      { text: 'What is your full name?', type: 'text' },
      { text: 'What is your email address?', type: 'text' },
      { text: 'Which sessions are you interested in?', type: 'checkbox', options: ['Keynote', 'Workshop A', 'Workshop B', 'Networking', 'Panel Discussion'] },
      { text: 'Do you have any dietary restrictions?', type: 'multiple_choice', options: ['None', 'Vegetarian', 'Vegan', 'Gluten-Free', 'Other'] },
      { text: 'How did you hear about this event?', type: 'multiple_choice', options: ['Social Media', 'Email', 'Friend', 'Website', 'Other'] },
      { text: 'Any special accommodations needed?', type: 'textarea' },
    ],
  },
  employee_survey: {
    questions: [
      { text: 'How satisfied are you with your current role?', type: 'rating' },
      { text: 'How would you rate the work-life balance?', type: 'rating' },
      { text: 'Do you feel your contributions are valued?', type: 'multiple_choice', options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'] },
      { text: 'What would improve your work experience?', type: 'textarea' },
      { text: 'How effective is communication within your team?', type: 'rating' },
      { text: 'Which benefits do you value most?', type: 'checkbox', options: ['Health Insurance', 'Flexible Hours', 'Remote Work', 'Professional Development', 'Team Events'] },
    ],
  },
  product_market_research: {
    questions: [
      { text: 'What is your age group?', type: 'multiple_choice', options: ['18-24', '25-34', '35-44', '45-54', '55+'] },
      { text: 'How often do you purchase products in this category?', type: 'multiple_choice', options: ['Daily', 'Weekly', 'Monthly', 'Rarely', 'Never'] },
      { text: 'What factors influence your purchase decisions?', type: 'checkbox', options: ['Price', 'Quality', 'Brand', 'Reviews', 'Availability'] },
      { text: 'How much would you pay for a premium version?', type: 'number' },
      { text: 'What problems do you face with current solutions?', type: 'textarea' },
      { text: 'Rate the importance of eco-friendly packaging', type: 'rating' },
    ],
  },
  course_evaluation: {
    questions: [
      { text: 'How would you rate the course content?', type: 'rating' },
      { text: 'Was the instructor effective?', type: 'rating' },
      { text: 'What was the most valuable part of the course?', type: 'textarea' },
      { text: 'Would you recommend this course?', type: 'multiple_choice', options: ['Definitely', 'Probably', 'Not Sure', 'Probably Not'] },
      { text: 'Which topics should be added?', type: 'checkbox', options: ['Advanced Techniques', 'Case Studies', 'Hands-on Labs', 'Group Projects', 'Guest Speakers'] },
      { text: 'Any additional comments?', type: 'textarea' },
    ],
  },
};

export function getSuggestionsForCategory(category: string): AISuggestion[] {
  const template = SUGGESTION_TEMPLATES[category];
  if (!template) return [];
  return template.questions;
}

export function getAvailableCategories(): { id: string; label: string }[] {
  return [
    { id: 'customer_feedback', label: 'Customer Feedback' },
    { id: 'event_registration', label: 'Event Registration' },
    { id: 'employee_survey', label: 'Employee Survey' },
    { id: 'product_market_research', label: 'Product & Market Research' },
    { id: 'course_evaluation', label: 'Course Evaluation' },
  ];
}

export function generateSmartSuggestions(formTitle: string, existingQuestions: string[]): AISuggestion[] {
  const titleLower = formTitle.toLowerCase();
  const allSuggestions: AISuggestion[] = [];

  for (const [, template] of Object.entries(SUGGESTION_TEMPLATES)) {
    for (const q of template.questions) {
      if (!existingQuestions.includes(q.text)) {
        allSuggestions.push({ text: q.text, type: q.type, options: q.options });
      }
    }
  }

  const scored = allSuggestions.map(s => {
    let score = 0;
    const words = titleLower.split(/\s+/);
    const qLower = s.text.toLowerCase();
    for (const word of words) {
      if (word.length > 2 && qLower.includes(word)) score += 2;
    }
    if (titleLower.includes('feedback') || titleLower.includes('review')) {
      if (s.type === 'rating' || s.type === 'textarea') score += 3;
    }
    if (titleLower.includes('event') || titleLower.includes('register')) {
      if (s.type === 'text' || s.type === 'checkbox') score += 3;
    }
    if (titleLower.includes('survey') || titleLower.includes('satisfaction')) {
      if (s.type === 'rating' || s.type === 'multiple_choice') score += 3;
    }
    return { ...s, score };
  });

  scored.sort((a, b) => b.score - a.score);

  const unique = new Map<string, AISuggestion>();
  for (const s of scored) {
    if (!unique.has(s.text) && !existingQuestions.includes(s.text)) {
      unique.set(s.text, s);
    }
    if (unique.size >= 6) break;
  }

  return Array.from(unique.values());
}
