import { useState, useEffect, useCallback } from 'react';
import {
  ArrowLeft, BarChart3, Download, FileText, Users, TrendingUp,
  MessageSquare, Star, Hash,
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from 'recharts';
import { supabase, type Form, type Question, type FormResponse, type Answer } from '../lib/supabase';
import { analyzeQuestion, generateSummary, exportToCSV, type QuestionAnalytics } from '../lib/analytics';
import type { Route } from '../hooks/useRouter';

interface AnalyticsProps {
  formId: string;
  navigate: (route: Route) => void;
}

const COLORS = ['#0d9488', '#f59e0b', '#6366f1', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6', '#f97316'];

export function Analytics({ formId, navigate }: AnalyticsProps) {
  const [form, setForm] = useState<Form | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [responses, setResponses] = useState<FormResponse[]>([]);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [loading, setLoading] = useState(true);
  const [analytics, setAnalytics] = useState<QuestionAnalytics[]>([]);
  const [summary, setSummary] = useState('');
  const [showSummary, setShowSummary] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    const { data: formData } = await supabase.from('forms').select('*').eq('id', formId).maybeSingle();
    if (formData) setForm(formData);

    const { data: qData } = await supabase.from('questions').select('*').eq('form_id', formId).order('order_index');
    if (qData) setQuestions(qData);

    const { data: rData } = await supabase.from('responses').select('*').eq('form_id', formId).order('submitted_at', { ascending: false });
    if (rData) setResponses(rData);

    const { data: aData } = await supabase.from('answers').select('*, responses!inner(form_id)').eq('responses.form_id', formId);
    if (aData) setAnswers(aData as unknown as Answer[]);

    setLoading(false);
  }, [formId]);

  useEffect(() => { loadData(); }, [loadData]);

  useEffect(() => {
    if (questions.length > 0 && answers.length >= 0) {
      const results = questions.map(q => analyzeQuestion(q, answers, responses));
      setAnalytics(results);
      setSummary(generateSummary(results));
    }
  }, [questions, answers, responses]);

  const handleExport = () => {
    const csv = exportToCSV(questions, responses, answers);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${form?.title || 'form'}-responses.csv`;
    a.click();
    URL.revokeObjectURL(url);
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
        <h2 className="text-lg font-semibold text-slate-900 mb-2">Form not found</h2>
        <button onClick={() => navigate({ page: 'dashboard' })} className="text-teal-600 hover:text-teal-700 text-sm font-medium">
          Return to Dashboard
        </button>
      </div>
    );
  }

  const totalResponses = responses.length;
  const avgCompletionRate = questions.length > 0
    ? Math.round((answers.length / (totalResponses * questions.length)) * 100)
    : 0;

  return (
    <div className="max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate({ page: 'dashboard' })}
            className="flex items-center gap-2 text-sm text-slate-600 hover:text-slate-900 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </button>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowSummary(!showSummary)}
            className="flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <FileText className="w-4 h-4" />
            AI Summary
          </button>
          <button
            onClick={handleExport}
            disabled={totalResponses === 0}
            className="flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-teal-600 hover:bg-teal-50 rounded-lg transition-colors disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
        </div>
      </div>

      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">{form.title || 'Untitled Form'}</h1>
        {form.description && <p className="text-slate-500 mt-1">{form.description}</p>}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-teal-50 rounded-lg flex items-center justify-center">
              <Users className="w-5 h-5 text-teal-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">{totalResponses}</p>
              <p className="text-sm text-slate-500">Total Responses</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-amber-50 rounded-lg flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">{avgCompletionRate}%</p>
              <p className="text-sm text-slate-500">Completion Rate</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-50 rounded-lg flex items-center justify-center">
              <BarChart3 className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">{questions.length}</p>
              <p className="text-sm text-slate-500">Questions</p>
            </div>
          </div>
        </div>
      </div>

      {showSummary && (
        <div className="bg-gradient-to-br from-teal-50 to-emerald-50 rounded-xl border border-teal-200 p-6 mb-8">
          <div className="flex items-center gap-2 mb-3">
            <FileText className="w-5 h-5 text-teal-600" />
            <h3 className="font-semibold text-teal-900">AI-Generated Summary</h3>
          </div>
          <div className="text-sm text-teal-800 whitespace-pre-line leading-relaxed">
            {summary || 'No data available for analysis yet.'}
          </div>
        </div>
      )}

      {totalResponses === 0 ? (
        <div className="text-center py-16 bg-white rounded-xl border border-slate-200">
          <BarChart3 className="w-12 h-12 text-slate-300 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-slate-900 mb-2">No responses yet</h3>
          <p className="text-slate-500">Share your form to start collecting data</p>
        </div>
      ) : (
        <div className="space-y-6">
          {analytics.map((qa, idx) => {
            const q = qa.question;
            const chartData = Object.entries(qa.distribution).map(([name, value]) => ({ name, value }));

            return (
              <div key={q.id} className="bg-white rounded-xl border border-slate-200 p-6">
                <div className="flex items-start gap-3 mb-4">
                  <div className="w-8 h-8 bg-slate-100 rounded-lg flex items-center justify-center flex-shrink-0">
                    {q.question_type === 'rating' ? (
                      <Star className="w-4 h-4 text-amber-500" />
                    ) : q.question_type === 'number' ? (
                      <Hash className="w-4 h-4 text-blue-500" />
                    ) : q.question_type === 'textarea' || q.question_type === 'text' ? (
                      <MessageSquare className="w-4 h-4 text-slate-500" />
                    ) : (
                      <BarChart3 className="w-4 h-4 text-teal-500" />
                    )}
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-slate-900">
                      <span className="text-slate-400 mr-1">{idx + 1}.</span>
                      {q.question_text}
                    </h3>
                    <p className="text-sm text-slate-500 mt-0.5">
                      {qa.totalResponses} response{qa.totalResponses !== 1 ? 's' : ''}
                      {qa.average !== undefined && ` | Average: ${qa.average.toFixed(1)}`}
                    </p>
                  </div>
                </div>

                {chartData.length > 0 && (q.question_type === 'rating' || q.question_type === 'number') && (
                  <div className="h-48">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData}>
                        <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                        <Tooltip
                          contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '13px' }}
                        />
                        <Bar dataKey="value" fill="#0d9488" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}

                {chartData.length > 0 && (q.question_type === 'multiple_choice' || q.question_type === 'checkbox') && (
                  <div className="h-56">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={chartData}
                          cx="50%"
                          cy="50%"
                          innerRadius={50}
                          outerRadius={80}
                          paddingAngle={3}
                          dataKey="value"
                          label={({ name, percent }: { name?: string; percent?: number }) => `${name ?? ''} (${((percent ?? 0) * 100).toFixed(0)}%)`}
                        >
                          {chartData.map((_, i) => (
                            <Cell key={i} fill={COLORS[i % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip
                          contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '13px' }}
                        />
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                )}

                {qa.textResponses && qa.textResponses.length > 0 && (
                  <div className="mt-4 space-y-2 max-h-64 overflow-y-auto">
                    {qa.textResponses.map((text, i) => (
                      <div key={i} className="p-3 bg-slate-50 rounded-lg text-sm text-slate-700">
                        {text}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {responses.length > 0 && (
        <div className="mt-8 bg-white rounded-xl border border-slate-200 p-6">
          <h3 className="font-semibold text-slate-900 mb-4">Recent Responses</h3>
          <div className="space-y-3 max-h-96 overflow-y-auto">
            {responses.slice(0, 20).map(r => (
              <div key={r.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                <div>
                  <p className="text-sm font-medium text-slate-900">{r.respondent_name || 'Anonymous'}</p>
                  {r.respondent_email && <p className="text-xs text-slate-500">{r.respondent_email}</p>}
                </div>
                <span className="text-xs text-slate-400">
                  {new Date(r.submitted_at).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
