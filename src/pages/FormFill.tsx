import { useState, useEffect, useCallback } from 'react';
import { ArrowLeft, Send, CheckCircle2, AlertCircle } from 'lucide-react';
import { supabase, type Form, type Question } from '../lib/supabase';
import type { Route } from '../hooks/useRouter';

interface FormFillProps {
  formId: string;
  navigate: (route: Route) => void;
}

export function FormFill({ formId, navigate }: FormFillProps) {
  const [form, setForm] = useState<Form | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [respondentName, setRespondentName] = useState('');
  const [respondentEmail, setRespondentEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    const { data: formData } = await supabase.from('forms').select('*').eq('id', formId).maybeSingle();
    if (formData) setForm(formData);
    const { data: qData } = await supabase.from('questions').select('*').eq('form_id', formId).order('order_index');
    if (qData) setQuestions(qData);
    setLoading(false);
  }, [formId]);

  useEffect(() => { loadData(); }, [loadData]);

  const setAnswer = (questionId: string, value: string) => {
    setAnswers(prev => ({ ...prev, [questionId]: value }));
  };

  const setCheckboxAnswer = (questionId: string, option: string, checked: boolean) => {
    const current = (answers[questionId] || '').split(',').filter(Boolean);
    const updated = checked
      ? [...current, option]
      : current.filter(v => v !== option);
    setAnswers(prev => ({ ...prev, [questionId]: updated.join(',') }));
  };

  const handleSubmit = async () => {
    const missing = questions.filter(q => q.required && !answers[q.id]?.trim());
    if (missing.length > 0) {
      setError(`Please answer all required questions. ${missing.length} question(s) missing.`);
      return;
    }

    setSubmitting(true);
    setError('');

    const { data: resp, error: respError } = await supabase
      .from('responses')
      .insert({
        form_id: formId,
        respondent_name: respondentName,
        respondent_email: respondentEmail,
      })
      .select()
      .single();

    if (respError || !resp) {
      setError('Failed to submit. Please try again.');
      setSubmitting(false);
      return;
    }

    const answerInserts = Object.entries(answers)
      .filter(([, v]) => v.trim())
      .map(([questionId, answer_value]) => ({
        response_id: resp.id,
        question_id: questionId,
        answer_value,
      }));

    if (answerInserts.length > 0) {
      const { error: ansError } = await supabase.from('answers').insert(answerInserts);
      if (ansError) {
        setError('Failed to save answers. Please try again.');
        setSubmitting(false);
        return;
      }
    }

    setSubmitted(true);
    setSubmitting(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-6 h-6 border-2 border-teal-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!form) {
    return (
      <div className="text-center py-20">
        <AlertCircle className="w-12 h-12 text-slate-400 mx-auto mb-4" />
        <h2 className="text-lg font-semibold text-slate-900 mb-2">Form not found</h2>
        <p className="text-slate-500 mb-4">This form may have been deleted or is unavailable.</p>
        <button onClick={() => navigate({ page: 'dashboard' })} className="text-teal-600 hover:text-teal-700 text-sm font-medium">
          Return to Dashboard
        </button>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="max-w-lg mx-auto text-center py-20">
        <div className="w-16 h-16 bg-emerald-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
          <CheckCircle2 className="w-8 h-8 text-emerald-600" />
        </div>
        <h2 className="text-xl font-bold text-slate-900 mb-2">Response Submitted</h2>
        <p className="text-slate-500 mb-6">Thank you for completing this form!</p>
        <button
          onClick={() => navigate({ page: 'dashboard' })}
          className="px-4 py-2.5 bg-teal-600 text-white rounded-lg text-sm font-medium hover:bg-teal-700 transition-colors"
        >
          Back to Dashboard
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto">
      <button
        onClick={() => navigate({ page: 'dashboard' })}
        className="flex items-center gap-2 text-sm text-slate-600 hover:text-slate-900 transition-colors mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Dashboard
      </button>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="bg-gradient-to-r from-teal-600 to-teal-500 px-8 py-8 text-white">
          <h1 className="text-2xl font-bold">{form.title || 'Untitled Form'}</h1>
          {form.description && <p className="mt-2 text-teal-100">{form.description}</p>}
        </div>

        <div className="p-8 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-6 border-b border-slate-100">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Your Name</label>
              <input
                type="text"
                value={respondentName}
                onChange={e => setRespondentName(e.target.value)}
                placeholder="John Doe"
                className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Your Email</label>
              <input
                type="email"
                value={respondentEmail}
                onChange={e => setRespondentEmail(e.target.value)}
                placeholder="john@example.com"
                className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
              />
            </div>
          </div>

          {questions.map((q, idx) => (
            <div key={q.id} className="pb-6 border-b border-slate-100 last:border-0 last:pb-0">
              <label className="block text-sm font-medium text-slate-800 mb-2">
                <span className="text-slate-400 mr-1">{idx + 1}.</span>
                {q.question_text}
                {q.required && <span className="text-red-500 ml-1">*</span>}
              </label>

              {q.question_type === 'text' && (
                <input
                  type="text"
                  value={answers[q.id] || ''}
                  onChange={e => setAnswer(q.id, e.target.value)}
                  placeholder="Your answer"
                  className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
                />
              )}

              {q.question_type === 'textarea' && (
                <textarea
                  value={answers[q.id] || ''}
                  onChange={e => setAnswer(q.id, e.target.value)}
                  placeholder="Your answer"
                  rows={4}
                  className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500 resize-none"
                />
              )}

              {q.question_type === 'multiple_choice' && (
                <div className="space-y-2.5">
                  {(q.options as string[] || []).filter(Boolean).map((opt, i) => (
                    <label
                      key={i}
                      className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                        answers[q.id] === opt
                          ? 'border-teal-300 bg-teal-50'
                          : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <input
                        type="radio"
                        name={`q-${q.id}`}
                        checked={answers[q.id] === opt}
                        onChange={() => setAnswer(q.id, opt)}
                        className="text-teal-600 focus:ring-teal-500"
                      />
                      <span className="text-sm text-slate-700">{opt}</span>
                    </label>
                  ))}
                </div>
              )}

              {q.question_type === 'checkbox' && (
                <div className="space-y-2.5">
                  {(q.options as string[] || []).filter(Boolean).map((opt, i) => {
                    const checked = (answers[q.id] || '').split(',').includes(opt);
                    return (
                      <label
                        key={i}
                        className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                          checked
                            ? 'border-teal-300 bg-teal-50'
                            : 'border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={e => setCheckboxAnswer(q.id, opt, e.target.checked)}
                          className="rounded text-teal-600 focus:ring-teal-500"
                        />
                        <span className="text-sm text-slate-700">{opt}</span>
                      </label>
                    );
                  })}
                </div>
              )}

              {q.question_type === 'rating' && (
                <div className="flex gap-2">
                  {[1, 2, 3, 4, 5].map(n => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setAnswer(q.id, String(n))}
                      className={`w-12 h-12 rounded-xl text-base font-semibold transition-all ${
                        parseInt(answers[q.id] || '0') >= n
                          ? 'bg-teal-600 text-white shadow-sm'
                          : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              )}

              {q.question_type === 'number' && (
                <input
                  type="number"
                  value={answers[q.id] || ''}
                  onChange={e => setAnswer(q.id, e.target.value)}
                  placeholder="0"
                  className="w-full max-w-xs px-3 py-2.5 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
                />
              )}
            </div>
          ))}

          {questions.length === 0 && (
            <div className="text-center py-8">
              <p className="text-slate-500">This form has no questions yet.</p>
            </div>
          )}

          {error && (
            <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              {error}
            </div>
          )}

          {questions.length > 0 && (
            <button
              onClick={handleSubmit}
              disabled={submitting}
              className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-teal-600 text-white rounded-lg font-medium hover:bg-teal-700 transition-colors disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
              {submitting ? 'Submitting...' : 'Submit Response'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
