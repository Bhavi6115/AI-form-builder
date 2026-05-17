import type { Question, Answer, FormResponse } from './supabase';

export interface QuestionAnalytics {
  question: Question;
  totalResponses: number;
  distribution: Record<string, number>;
  average?: number;
  textResponses?: string[];
}

export function analyzeQuestion(
  question: Question,
  answers: Answer[],
  _responses: FormResponse[]
): QuestionAnalytics {
  const questionAnswers = answers.filter(a => a.question_id === question.id);
  const totalResponses = questionAnswers.length;
  const distribution: Record<string, number> = {};

  if (question.question_type === 'rating' || question.question_type === 'number') {
    const numericValues = questionAnswers
      .map(a => parseFloat(a.answer_value))
      .filter(v => !isNaN(v));

    for (const v of numericValues) {
      const key = question.question_type === 'rating' ? String(v) : String(Math.round(v));
      distribution[key] = (distribution[key] || 0) + 1;
    }

    const average = numericValues.length > 0
      ? numericValues.reduce((a, b) => a + b, 0) / numericValues.length
      : undefined;

    return { question, totalResponses, distribution, average };
  }

  if (question.question_type === 'multiple_choice') {
    for (const a of questionAnswers) {
      distribution[a.answer_value] = (distribution[a.answer_value] || 0) + 1;
    }
    return { question, totalResponses, distribution };
  }

  if (question.question_type === 'checkbox') {
    for (const a of questionAnswers) {
      const values = a.answer_value.split(',').map(v => v.trim()).filter(Boolean);
      for (const v of values) {
        distribution[v] = (distribution[v] || 0) + 1;
      }
    }
    return { question, totalResponses, distribution };
  }

  return {
    question,
    totalResponses,
    distribution,
    textResponses: questionAnswers.map(a => a.answer_value).filter(Boolean),
  };
}

export function generateSummary(analytics: QuestionAnalytics[]): string {
  if (analytics.length === 0) return 'No data available for analysis.';

  const lines: string[] = [];

  for (const a of analytics) {
    const q = a.question;
    if (a.totalResponses === 0) {
      lines.push(`"${q.question_text}" - No responses yet.`);
      continue;
    }

    if (q.question_type === 'rating') {
      const avg = a.average?.toFixed(1) ?? 'N/A';
      const maxKey = Object.entries(a.distribution).sort(([,a],[,b]) => b - a)[0];
      lines.push(
        `"${q.question_text}" - Average: ${avg}/5, Most common: ${maxKey ? maxKey[0] : 'N/A'} (${a.totalResponses} responses)`
      );
    } else if (q.question_type === 'number') {
      const avg = a.average?.toFixed(1) ?? 'N/A';
      lines.push(`"${q.question_text}" - Average: ${avg} (${a.totalResponses} responses)`);
    } else if (q.question_type === 'multiple_choice' || q.question_type === 'checkbox') {
      const sorted = Object.entries(a.distribution).sort(([,a],[,b]) => b - a);
      const top = sorted.slice(0, 3).map(([k, v]) => `${k} (${v})`).join(', ');
      lines.push(`"${q.question_text}" - Top answers: ${top} (${a.totalResponses} responses)`);
    } else {
      lines.push(`"${q.question_text}" - ${a.totalResponses} text responses collected.`);
    }
  }

  return lines.join('\n\n');
}

export function exportToCSV(
  questions: Question[],
  responses: FormResponse[],
  answers: Answer[]
): string {
  const headers = ['Respondent', 'Email', 'Submitted At', ...questions.map(q => q.question_text)];
  const rows: string[][] = [];

  for (const response of responses) {
    const row = [
      response.respondent_name || 'Anonymous',
      response.respondent_email || '',
      new Date(response.submitted_at).toLocaleString(),
    ];

    for (const question of questions) {
      const answer = answers.find(
        a => a.response_id === response.id && a.question_id === question.id
      );
      row.push(answer?.answer_value || '');
    }

    rows.push(row);
  }

  const escape = (val: string) => {
    if (val.includes(',') || val.includes('"') || val.includes('\n')) {
      return `"${val.replace(/"/g, '""')}"`;
    }
    return val;
  };

  return [headers.map(escape).join(','), ...rows.map(r => r.map(escape).join(','))].join('\n');
}
