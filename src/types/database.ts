export interface SiteSettings {
  id: number;
  site_name: string;
  logo_url: string | null;
  logo_path: string | null;
  hero_title: string;
  hero_subtitle: string;
  syllabus_note: string;
  youtube_url: string;
  whatsapp_url: string;
  facebook_url: string;
  privacy_policy: string;
  disclaimer: string;
  updated_at?: string;
}

export interface ClassItem {
  id: string;
  name: string;
  slug: string;
  description: string;
  sort_order: number;
  created_at?: string;
}

export interface SubjectItem {
  id: string;
  class_id: string;
  name: string;
  slug: string;
  description: string;
  sort_order: number;
  created_at?: string;
}

export interface ChapterItem {
  id: string;
  subject_id: string;
  chapter_number: number;
  title: string;
  slug: string;
  description: string;
  sort_order: number;
  created_at?: string;
}

export interface ExerciseItem {
  id: string;
  chapter_id: string;
  title: string;
  slug: string;
  description: string;
  pdf_url: string | null;
  pdf_path: string | null;
  pdf_filename: string | null;
  youtube_url: string | null;
  sort_order: number;
  created_at?: string;
}

export interface QuestionItem {
  id: string;
  exercise_id: string;
  question_number: string;
  question_text: string;
  solution_notes: string;
  sort_order: number;
  created_at?: string;
}

export interface SearchHit {
  id: string;
  type: 'class' | 'subject' | 'chapter' | 'exercise' | 'question';
  title: string;
  subtitle: string;
  path: string;
}
