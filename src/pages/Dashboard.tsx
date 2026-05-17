import { useState, useEffect, useCallback } from 'react';
import { Plus, FileText, BarChart3, ExternalLink, MoreHorizontal, Users, Clock } from 'lucide-react';
import { supabase, type Form } from '../lib/supabase';
import type { Route } from '../hooks/useRouter';

interface DashboardProps {
  navigate: (route: Route) => void;
}

export function Dashboard({ navigate }: DashboardProps) {
  const [forms, setForms] = useState<Form[]>([]);
  const [loading, setLoading] = useState(true);
  const [showNewForm, setShowNewForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [responseCounts, setResponseCounts] = useState<Record<string, number>>({});
  const [menuOpen, setMenuOpen] = useState<string | null>(null);

  const fetchForms = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase.from('forms').select('*').order('updated_at', { ascending: false });
    if (data) setForms(data);

    if (data && data.length > 0) {
      const counts: Record<string, number> = {};
      for (const form of data) {
        const { count } = await supabase
          .from('responses')
          .select('*', { count: 'exact', head: true })
          .eq('form_id', form.id);
        counts[form.id] = count ?? 0;
      }
      setResponseCounts(counts);
    }
    setLoading(false);
  }, []);

  useEffect(() => { fetchForms(); }, [fetchForms]);

  const createForm = async () => {
    if (!newTitle.trim()) return;
    const { data } = await supabase
      .from('forms')
      .insert({ title: newTitle.trim(), description: newDesc.trim(), is_published: false })
      .select()
      .single();

    if (data) {
      navigate({ page: 'builder', formId: data.id });
    }
    setShowNewForm(false);
    setNewTitle('');
    setNewDesc('');
  };

  const deleteForm = async (id: string) => {
    await supabase.from('forms').delete().eq('id', id);
    setForms(prev => prev.filter(f => f.id !== id));
    setMenuOpen(null);
  };

  const togglePublish = async (form: Form) => {
    const { data } = await supabase
      .from('forms')
      .update({ is_published: !form.is_published, updated_at: new Date().toISOString() })
      .eq('id', form.id)
      .select()
      .single();
    if (data) setForms(prev => prev.map(f => f.id === form.id ? data : f));
    setMenuOpen(null);
  };

  const totalResponses = Object.values(responseCounts).reduce((a, b) => a + b, 0);
  const publishedCount = forms.filter(f => f.is_published).length;

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Your Forms</h1>
          <p className="text-slate-500 mt-1">Create, manage, and analyze your forms</p>
        </div>
        <button
          onClick={() => setShowNewForm(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-teal-600 text-white rounded-lg font-medium text-sm hover:bg-teal-700 transition-colors shadow-sm"
        >
          <Plus className="w-4 h-4" />
          New Form
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-teal-50 rounded-lg flex items-center justify-center">
              <FileText className="w-5 h-5 text-teal-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">{forms.length}</p>
              <p className="text-sm text-slate-500">Total Forms</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-emerald-50 rounded-lg flex items-center justify-center">
              <ExternalLink className="w-5 h-5 text-emerald-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">{publishedCount}</p>
              <p className="text-sm text-slate-500">Published</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-amber-50 rounded-lg flex items-center justify-center">
              <Users className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">{totalResponses}</p>
              <p className="text-sm text-slate-500">Total Responses</p>
            </div>
          </div>
        </div>
      </div>

      {showNewForm && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4" onClick={() => setShowNewForm(false)}>
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6" onClick={e => e.stopPropagation()}>
            <h2 className="text-lg font-semibold text-slate-900 mb-4">Create New Form</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Form Title</label>
                <input
                  type="text"
                  value={newTitle}
                  onChange={e => setNewTitle(e.target.value)}
                  placeholder="e.g., Customer Satisfaction Survey"
                  className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
                  autoFocus
                  onKeyDown={e => e.key === 'Enter' && createForm()}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Description</label>
                <textarea
                  value={newDesc}
                  onChange={e => setNewDesc(e.target.value)}
                  placeholder="Brief description of your form..."
                  rows={3}
                  className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500 resize-none"
                />
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => setShowNewForm(false)}
                  className="flex-1 px-4 py-2.5 border border-slate-300 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={createForm}
                  disabled={!newTitle.trim()}
                  className="flex-1 px-4 py-2.5 bg-teal-600 text-white rounded-lg text-sm font-medium hover:bg-teal-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Create Form
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="w-6 h-6 border-2 border-teal-600 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : forms.length === 0 ? (
        <div className="text-center py-20">
          <div className="w-16 h-16 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <FileText className="w-8 h-8 text-slate-400" />
          </div>
          <h3 className="text-lg font-semibold text-slate-900 mb-2">No forms yet</h3>
          <p className="text-slate-500 mb-6">Create your first form to start collecting responses</p>
          <button
            onClick={() => setShowNewForm(true)}
            className="px-4 py-2.5 bg-teal-600 text-white rounded-lg font-medium text-sm hover:bg-teal-700 transition-colors"
          >
            Create Your First Form
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {forms.map(form => (
            <div
              key={form.id}
              className="bg-white rounded-xl border border-slate-200 hover:border-slate-300 hover:shadow-md transition-all group"
            >
              <div className="p-5">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-slate-900 truncate">{form.title || 'Untitled Form'}</h3>
                    {form.description && (
                      <p className="text-sm text-slate-500 mt-1 line-clamp-2">{form.description}</p>
                    )}
                  </div>
                  <div className="relative ml-2">
                    <button
                      onClick={() => setMenuOpen(menuOpen === form.id ? null : form.id)}
                      className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors"
                    >
                      <MoreHorizontal className="w-4 h-4" />
                    </button>
                    {menuOpen === form.id && (
                      <div className="absolute right-0 top-8 bg-white border border-slate-200 rounded-lg shadow-lg py-1 z-10 w-44">
                        <button
                          onClick={() => { navigate({ page: 'builder', formId: form.id }); setMenuOpen(null); }}
                          className="w-full text-left px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
                        >
                          Edit Form
                        </button>
                        <button
                          onClick={() => togglePublish(form)}
                          className="w-full text-left px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
                        >
                          {form.is_published ? 'Unpublish' : 'Publish'}
                        </button>
                        <button
                          onClick={() => deleteForm(form.id)}
                          className="w-full text-left px-3 py-2 text-sm text-red-600 hover:bg-red-50"
                        >
                          Delete Form
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-4 text-sm text-slate-500 mb-4">
                  <span className="flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5" />
                    {responseCounts[form.id] ?? 0} responses
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5" />
                    {new Date(form.updated_at).toLocaleDateString()}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                    form.is_published
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-slate-100 text-slate-600'
                  }`}>
                    {form.is_published ? 'Published' : 'Draft'}
                  </span>
                </div>
              </div>

              <div className="border-t border-slate-100 px-5 py-3 flex items-center gap-2">
                <button
                  onClick={() => navigate({ page: 'builder', formId: form.id })}
                  className="flex-1 flex items-center justify-center gap-1.5 py-1.5 text-sm font-medium text-teal-600 hover:bg-teal-50 rounded-lg transition-colors"
                >
                  <FileText className="w-3.5 h-3.5" />
                  Edit
                </button>
                {form.is_published && (
                  <button
                    onClick={() => navigate({ page: 'fill', formId: form.id })}
                    className="flex-1 flex items-center justify-center gap-1.5 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-50 rounded-lg transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Fill
                  </button>
                )}
                <button
                  onClick={() => navigate({ page: 'analytics', formId: form.id })}
                  className="flex-1 flex items-center justify-center gap-1.5 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-50 rounded-lg transition-colors"
                >
                  <BarChart3 className="w-3.5 h-3.5" />
                  Analytics
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
