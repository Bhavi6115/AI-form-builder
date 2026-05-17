import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export interface Form {
  id: string;
  title: string;
  description: string;
  is_published: boolean;
  creator_id: string;
  created_at: string;
  updated_at: string;
}

export interface Question {
  id: string;
  form_id: string;
  question_text: string;
  question_type: 'text' | 'textarea' | 'multiple_choice' | 'checkbox' | 'rating' | 'number';
  options: string[];
  required: boolean;
  order_index: number;
  created_at: string;
}

export interface FormResponse {
  id: string;
  form_id: string;
  respondent_name: string;
  respondent_email: string;
  submitted_at: string;
}

export interface Answer {
  id: string;
  response_id: string;
  question_id: string;
  answer_value: string;
  created_at: string;
}

export type QuestionType = Question['question_type'];

export const QUESTION_TYPES: { value: QuestionType; label: string }[] = [
  { value: 'text', label: 'Short Text' },
  { value: 'textarea', label: 'Long Text' },
  { value: 'multiple_choice', label: 'Multiple Choice' },
  { value: 'checkbox', label: 'Checkboxes' },
  { value: 'rating', label: 'Rating (1-5)' },
  { value: 'number', label: 'Number' },
];
