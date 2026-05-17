import { useState, useEffect, useCallback } from 'react';
import {
  ArrowLeft, Plus, Trash2, GripVertical, Sparkles, Eye, Save,
  ChevronDown, ChevronUp, X, Settings2, ToggleLeft, ToggleRight,
} from 'lucide-react';
import { supabase, type Form, type Question, type QuestionType, QUESTION_TYPES } from '../lib/supabase';
import { getAvailableCategories, getSuggestionsForCategory, generateSmartSuggestions, type AISuggestion } from '../lib/ai-suggestions';
import type { Route } from '../hooks/useRouter';

interface FormBuilderProps {
  formId?: string;
  navigate: (route: Route) => void;
}

export function FormBuilder({ formId, navigate }: FormBuilderProps) {
  const [form, setForm] = useState<Form | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [showAI, setShowAI] = useState(false);
  const [aiCategory, setAiCategory] = useState('');
  const [aiSuggestions, setAiSuggestions] = useState<AISuggestion[]>([]);
  const [smartSuggestions, setSmartSuggestions] = useState<AISuggestion[]>([]);
  const [showPreview, setShowPreview] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!formId) { setLoading(false); return; }
    setLoading(true);
    const { data: formData } = await supabase.from('forms').select('*').eq('id', formId).maybeSingle();
    if (formData) {
      setForm(formData);
      setTitle(formData.title);
      setDescription(formData.description);
    }
    const { data: qData } = await supabase.from('questions').select('*').eq('form_id', formId).order('order_index');
    if (qData) setQuestions(qData);
    setLoading(false);
  }, [formId]);

  useEffect(() => { loadData(); }, [loadData]);

  useEffect(() => {
    if (title.length > 3) {
      const existing = questions.map(q => q.question_text);
      setSmartSuggestions(generateSmartSuggestions(title, existing));
    } else {
      setSmartSuggestions([]);
    }
  }, [title, questions]);

  const saveForm = async () => {
    if (!formId) return;
    setSaving(true);
    const { data } = await supabase
      .from('forms')
      .update({ title, description, updated_at: new Date().toISOString() })
      .eq('id', formId)
      .select()
      .single();
    if (data) setForm(data);
    setSaving(false);
  };

  const togglePublish = async () => {
    if (!formId || !form) return;
    const { data } = await supabase
      .from('forms')
      .update({ is_published: !form.is_published, updated_at: new Date().toISOString() })
      .eq('id', formId)
      .select()
      .single();
    if (data) setForm(data);
  };

  const addQuestion = async (type: QuestionType = 'text', text = '', options: string[] = []) => {
    if (!formId) return;
    const { data } = await supabase
      .from('questions')
      .insert({
        form_id: formId,
        question_text: text || 'New Question',
        question_type: type,
        options,
        required: false,
        order_index: questions.length,
      })
      .select()
      .single();
    if (data) {
      setQuestions(prev => [...prev, data]);
      setEditingQuestion(data.id);
    }
  };

  const updateQuestion = async (id: string, updates: Partial<Question>) => {
    setQuestions(prev => prev.map(q => q.id === id ? { ...q, ...updates } : q));
    await supabase.from('questions').update(updates).eq('id', id);
  };

  const deleteQuestion = async (id: string) => {
    setQuestions(prev => prev.filter(q => q.id !== id));
    await supabase.from('questions').delete().eq('id', id);
  };

  const moveQuestion = async (id: string, direction: 'up' | 'down') => {
    const idx = questions.findIndex(q => q.id === id);
    if ((direction === 'up' && idx === 0) || (direction === 'down' && idx === questions.length - 1)) return;
    const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
    const newQuestions = [...questions];
    [newQuestions[idx], newQuestions[swapIdx]] = [newQuestions[swapIdx], newQuestions[idx]];
    const reordered = newQuestions.map((q, i) => ({ ...q, order_index: i }));
    setQuestions(reordered);
    await Promise.all(reordered.map(q => supabase.from('questions').update({ order_index: q.order_index }).eq('id', q.id)));
  };

  const applyAISuggestion = async (suggestion: AISuggestion) => {
    await addQuestion(suggestion.type, suggestion.text, suggestion.options || []);
    setAiSuggestions(prev => prev.filter(s => s.text !== suggestion.text));
    setSmartSuggestions(prev => prev.filter(s => s.text !== suggestion.text));
  };

  const applyCategorySuggestions = () => {
    if (!aiCategory) return;
    const suggestions = getSuggestionsForCategory(aiCategory);
    setAiSuggestions(suggestions);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-6 h-6 border-2 border-teal-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <button
          onClick={() => navigate({ page: 'dashboard' })}
          className="flex items-center gap-2 text-sm text-slate-600 hover:text-slate-900 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Dashboard
        </button>
        <div className="flex items-center gap-2">
          <button
            onClick={saveForm}
            disabled={saving}
            className="flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save'}
          </button>
          <button
            onClick={() => setShowPreview(!showPreview)}
            className="flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <Eye className="w-4 h-4" />
            Preview
          </button>
          <button
            onClick={togglePublish}
            className={`flex items-center gap-1.5 px-3 py-2 text-sm font-medium rounded-lg transition-colors ${
              form?.is_published
                ? 'text-amber-600 hover:bg-amber-50'
                : 'text-emerald-600 hover:bg-emerald-50'
            }`}
          >
            {form?.is_published ? (
              <><ToggleRight className="w-4 h-4" /> Unpublish</>
            ) : (
              <><ToggleLeft className="w-4 h-4" /> Publish</>
            )}
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-6 mb-6">
        <input
          type="text"
          value={title}
          onChange={e => setTitle(e.target.value)}
          placeholder="Form Title"
          className="w-full text-2xl font-bold text-slate-900 placeholder-slate-300 border-0 outline-none bg-transparent mb-3"
          onBlur={saveForm}
        />
        <textarea
          value={description}
          onChange={e => setDescription(e.target.value)}
          placeholder="Add a description for your form..."
          rows={2}
          className="w-full text-slate-600 placeholder-slate-300 border-0 outline-none bg-transparent resize-none"
          onBlur={saveForm}
        />
      </div>

      <div className="mb-6">
        <div className="flex items-center gap-3 mb-3">
          <button
            onClick={() => setShowAI(!showAI)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors ${
              showAI ? 'bg-teal-50 text-teal-700 border border-teal-200' : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            AI Suggestions
          </button>
          <button
            onClick={() => addQuestion('text')}
            className="flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-200 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add Question
          </button>
        </div>

        {smartSuggestions.length > 0 && !showAI && (
          <div className="flex flex-wrap gap-2">
            {smartSuggestions.map((s, i) => (
              <button
                key={i}
                onClick={() => applyAISuggestion(s)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-teal-50 border border-teal-200 rounded-full text-xs font-medium text-teal-700 hover:bg-teal-100 transition-colors"
              >
                <Sparkles className="w-3 h-3" />
                {s.text.length > 40 ? s.text.slice(0, 40) + '...' : s.text}
              </button>
            ))}
          </div>
        )}

        {showAI && (
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <h3 className="text-sm font-semibold text-slate-900 mb-3">Generate questions from a template</h3>
            <div className="flex gap-2 mb-4">
              <select
                value={aiCategory}
                onChange={e => setAiCategory(e.target.value)}
                className="flex-1 px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
              >
                <option value="">Select a category...</option>
                {getAvailableCategories().map(c => (
                  <option key={c.id} value={c.id}>{c.label}</option>
                ))}
              </select>
              <button
                onClick={applyCategorySuggestions}
                disabled={!aiCategory}
                className="px-4 py-2 bg-teal-600 text-white rounded-lg text-sm font-medium hover:bg-teal-700 disabled:opacity-50 transition-colors"
              >
                Generate
              </button>
            </div>

            {aiSuggestions.length > 0 && (
              <div className="space-y-2">
                {aiSuggestions.map((s, i) => (
                  <div key={i} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-slate-900">{s.text}</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {QUESTION_TYPES.find(t => t.value === s.type)?.label}
                        {s.options && s.options.length > 0 && ` - ${s.options.length} options`}
                      </p>
                    </div>
                    <button
                      onClick={() => applyAISuggestion(s)}
                      className="ml-3 px-3 py-1.5 bg-teal-600 text-white rounded-md text-xs font-medium hover:bg-teal-700 transition-colors"
                    >
                      Add
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <div className="space-y-3">
        {questions.map((q, idx) => (
          <div
            key={q.id}
            className={`bg-white rounded-xl border transition-all ${
              editingQuestion === q.id ? 'border-teal-300 shadow-md' : 'border-slate-200 hover:border-slate-300'
            }`}
          >
            <div className="flex items-start gap-3 p-4">
              <div className="flex flex-col items-center gap-1 pt-1">
                <button
                  onClick={() => moveQuestion(q.id, 'up')}
                  disabled={idx === 0}
                  className="p-0.5 text-slate-400 hover:text-slate-600 disabled:opacity-30 transition-colors"
                >
                  <ChevronUp className="w-4 h-4" />
                </button>
                <GripVertical className="w-4 h-4 text-slate-300" />
                <button
                  onClick={() => moveQuestion(q.id, 'down')}
                  disabled={idx === questions.length - 1}
                  className="p-0.5 text-slate-400 hover:text-slate-600 disabled:opacity-30 transition-colors"
                >
                  <ChevronDown className="w-4 h-4" />
                </button>
              </div>

              <div className="flex-1 min-w-0">
                {editingQuestion === q.id ? (
                  <div className="space-y-3">
                    <input
                      type="text"
                      value={q.question_text}
                      onChange={e => updateQuestion(q.id, { question_text: e.target.value })}
                      onBlur={() => setEditingQuestion(null)}
                      className="w-full text-base font-medium text-slate-900 border-0 outline-none bg-transparent"
                      autoFocus
                    />
                    <div className="flex items-center gap-3">
                      <select
                        value={q.question_type}
                        onChange={e => updateQuestion(q.id, { question_type: e.target.value as QuestionType })}
                        className="px-2 py-1.5 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                      >
                        {QUESTION_TYPES.map(t => (
                          <option key={t.value} value={t.value}>{t.label}</option>
                        ))}
                      </select>
                      <label className="flex items-center gap-2 text-sm text-slate-600">
                        <input
                          type="checkbox"
                          checked={q.required}
                          onChange={e => updateQuestion(q.id, { required: e.target.checked })}
                          className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                        />
                        Required
                      </label>
                    </div>
                    {(q.question_type === 'multiple_choice' || q.question_type === 'checkbox') && (
                      <div className="space-y-2">
                        <label className="text-xs font-medium text-slate-500 uppercase tracking-wide">Options</label>
                        {((q.options as string[]) || []).map((opt, optIdx) => (
                          <div key={optIdx} className="flex items-center gap-2">
                            <input
                              type="text"
                              value={opt}
                              onChange={e => {
                                const newOpts = [...(q.options as string[])];
                                newOpts[optIdx] = e.target.value;
                                updateQuestion(q.id, { options: newOpts });
                              }}
                              className="flex-1 px-2 py-1.5 border border-slate-200 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                            />
                            <button
                              onClick={() => {
                                const newOpts = (q.options as string[]).filter((_, i) => i !== optIdx);
                                updateQuestion(q.id, { options: newOpts });
                              }}
                              className="p-1 text-slate-400 hover:text-red-500 transition-colors"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                        <button
                          onClick={() => {
                            const newOpts = [...(q.options as string[] || []), ''];
                            updateQuestion(q.id, { options: newOpts });
                          }}
                          className="flex items-center gap-1 text-xs text-teal-600 hover:text-teal-700 font-medium"
                        >
                          <Plus className="w-3 h-3" />
                          Add Option
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-medium text-slate-400">{idx + 1}.</span>
                      <h4 className="text-sm font-medium text-slate-900">{q.question_text}</h4>
                      {q.required && (
                        <span className="text-red-500 text-xs">*</span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      {QUESTION_TYPES.find(t => t.value === q.question_type)?.label}
                      {(q.question_type === 'multiple_choice' || q.question_type === 'checkbox') && q.options && (
                        <span className="ml-1">- {(q.options as string[]).filter(Boolean).join(', ')}</span>
                      )}
                    </p>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-1">
                <button
                  onClick={() => setEditingQuestion(editingQuestion === q.id ? null : q.id)}
                  className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                >
                  <Settings2 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => deleteQuestion(q.id)}
                  className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ))}

        {questions.length === 0 && (
          <div className="text-center py-12 bg-white rounded-xl border border-dashed border-slate-300">
            <p className="text-slate-500 mb-2">No questions yet</p>
            <p className="text-sm text-slate-400">Use AI suggestions or add questions manually</p>
          </div>
        )}
      </div>

      {showPreview && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4" onClick={() => setShowPreview(false)}>
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[80vh] overflow-y-auto p-6" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-semibold text-slate-900">Form Preview</h2>
              <button onClick={() => setShowPreview(false)} className="p-1.5 hover:bg-slate-100 rounded-lg">
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>
            <h3 className="text-xl font-bold text-slate-900 mb-2">{title || 'Untitled Form'}</h3>
            {description && <p className="text-slate-600 mb-6">{description}</p>}
            <div className="space-y-5">
              {questions.map((q, idx) => (
                <div key={q.id}>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    {idx + 1}. {q.question_text}
                    {q.required && <span className="text-red-500 ml-1">*</span>}
                  </label>
                  {q.question_type === 'text' && (
                    <input type="text" disabled className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-slate-50" placeholder="Short answer" />
                  )}
                  {q.question_type === 'textarea' && (
                    <textarea disabled rows={3} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-slate-50 resize-none" placeholder="Long answer" />
                  )}
                  {q.question_type === 'multiple_choice' && (
                    <div className="space-y-2">
                      {(q.options as string[] || []).map((opt, i) => (
                        <label key={i} className="flex items-center gap-2 text-sm text-slate-600">
                          <input type="radio" disabled name={`preview-${q.id}`} />
                          {opt || `Option ${i + 1}`}
                        </label>
                      ))}
                    </div>
                  )}
                  {q.question_type === 'checkbox' && (
                    <div className="space-y-2">
                      {(q.options as string[] || []).map((opt, i) => (
                        <label key={i} className="flex items-center gap-2 text-sm text-slate-600">
                          <input type="checkbox" disabled />
                          {opt || `Option ${i + 1}`}
                        </label>
                      ))}
                    </div>
                  )}
                  {q.question_type === 'rating' && (
                    <div className="flex gap-2">
                      {[1, 2, 3, 4, 5].map(n => (
                        <span key={n} className="w-8 h-8 flex items-center justify-center border border-slate-200 rounded-lg text-sm text-slate-400">{n}</span>
                      ))}
                    </div>
                  )}
                  {q.question_type === 'number' && (
                    <input type="number" disabled className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-slate-50" placeholder="0" />
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
