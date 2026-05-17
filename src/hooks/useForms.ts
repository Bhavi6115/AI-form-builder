import { useState, useEffect, useCallback } from 'react';
import { supabase, type Form, type Question, type FormResponse, type Answer } from '../lib/supabase';

export function useForms() {
  const [forms, setForms] = useState<Form[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchForms = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('forms')
      .select('*')
      .order('updated_at', { ascending: false });

    if (!error && data) setForms(data);
    setLoading(false);
  }, []);

  useEffect(() => { fetchForms(); }, [fetchForms]);

  const createForm = useCallback(async (title: string, description: string) => {
    const { data, error } = await supabase
      .from('forms')
      .insert({ title, description, is_published: false })
      .select()
      .single();

    if (!error && data) {
      setForms(prev => [data, ...prev]);
      return data;
    }
    return null;
  }, []);

  const updateForm = useCallback(async (id: string, updates: Partial<Form>) => {
    const { data, error } = await supabase
      .from('forms')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();

    if (!error && data) {
      setForms(prev => prev.map(f => f.id === id ? data : f));
      return data;
    }
    return null;
  }, []);

  const deleteForm = useCallback(async (id: string) => {
    const { error } = await supabase.from('forms').delete().eq('id', id);
    if (!error) setForms(prev => prev.filter(f => f.id !== id));
  }, []);

  return { forms, loading, createForm, updateForm, deleteForm, refetch: fetchForms };
}

export function useQuestions(formId: string | undefined) {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchQuestions = useCallback(async () => {
    if (!formId) { setQuestions([]); setLoading(false); return; }
    setLoading(true);
    const { data, error } = await supabase
      .from('questions')
      .select('*')
      .eq('form_id', formId)
      .order('order_index', { ascending: true });

    if (!error && data) setQuestions(data);
    setLoading(false);
  }, [formId]);

  useEffect(() => { fetchQuestions(); }, [fetchQuestions]);

  const addQuestion = useCallback(async (question: Omit<Question, 'id' | 'created_at'>) => {
    const { data, error } = await supabase
      .from('questions')
      .insert(question)
      .select()
      .single();

    if (!error && data) {
      setQuestions(prev => [...prev, data]);
      return data;
    }
    return null;
  }, []);

  const updateQuestion = useCallback(async (id: string, updates: Partial<Question>) => {
    const { data, error } = await supabase
      .from('questions')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (!error && data) {
      setQuestions(prev => prev.map(q => q.id === id ? data : q));
      return data;
    }
    return null;
  }, []);

  const deleteQuestion = useCallback(async (id: string) => {
    const { error } = await supabase.from('questions').delete().eq('id', id);
    if (!error) setQuestions(prev => prev.filter(q => q.id !== id));
  }, []);

  const reorderQuestions = useCallback(async (reordered: Question[]) => {
    setQuestions(reordered);
    const updates = reordered.map((q, i) =>
      supabase.from('questions').update({ order_index: i }).eq('id', q.id)
    );
    await Promise.all(updates);
  }, []);

  return { questions, loading, addQuestion, updateQuestion, deleteQuestion, reorderQuestions, refetch: fetchQuestions };
}

export function useResponses(formId: string | undefined) {
  const [responses, setResponses] = useState<FormResponse[]>([]);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    if (!formId) { setResponses([]); setAnswers([]); setLoading(false); return; }
    setLoading(true);

    const [respResult, ansResult] = await Promise.all([
      supabase.from('responses').select('*').eq('form_id', formId).order('submitted_at', { ascending: false }),
      supabase.from('answers').select('*, responses!inner(form_id)').eq('responses.form_id', formId),
    ]);

    if (!respResult.error && respResult.data) setResponses(respResult.data);
    if (!ansResult.error && ansResult.data) setAnswers(ansResult.data as unknown as Answer[]);
    setLoading(false);
  }, [formId]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const submitResponse = useCallback(async (
    respondentName: string,
    respondentEmail: string,
    answerMap: Record<string, string>
  ) => {
    if (!formId) return false;

    const { data: resp, error: respError } = await supabase
      .from('responses')
      .insert({ form_id: formId, respondent_name: respondentName, respondent_email: respondentEmail })
      .select()
      .single();

    if (respError || !resp) return false;

    const answerInserts = Object.entries(answerMap).map(([questionId, answer_value]) => ({
      response_id: resp.id,
      question_id: questionId,
      answer_value,
    }));

    if (answerInserts.length > 0) {
      const { error: ansError } = await supabase.from('answers').insert(answerInserts);
      if (ansError) return false;
    }

    setResponses(prev => [resp, ...prev]);
    return true;
  }, [formId]);

  return { responses, answers, loading, submitResponse, refetch: fetchData };
}
