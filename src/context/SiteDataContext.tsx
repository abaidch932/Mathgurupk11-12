import React, {createContext, useCallback, useContext, useEffect, useState} from 'react';
import type {Session} from '@supabase/supabase-js';
import {DEFAULT_SITE_SETTINGS, isSupabaseConfigured, supabase} from '../lib/supabase';
import {getErrorMessage} from '../lib/utils';
import type {
  ChapterItem,
  ClassItem,
  ExerciseItem,
  SearchHit,
  SiteSettings,
  SubjectItem,
} from '../types/database';

interface SiteDataContextValue {
  settings: SiteSettings;
  classes: ClassItem[];
  subjects: SubjectItem[];
  chapters: ChapterItem[];
  exercises: ExerciseItem[];
  loading: boolean;
  error: string | null;
  session: Session | null;
  isAdmin: boolean;
  authLoading: boolean;
  refreshData: () => Promise<void>;
  searchContent: (query: string) => Promise<SearchHit[]>;
  signOut: () => Promise<void>;
}

const SiteDataContext = createContext<SiteDataContextValue | undefined>(undefined);

export function SiteDataProvider({children}: {children: React.ReactNode}) {
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [subjects, setSubjects] = useState<SubjectItem[]>([]);
  const [chapters, setChapters] = useState<ChapterItem[]>([]);
  const [exercises, setExercises] = useState<ExerciseItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [session, setSession] = useState<Session | null>(null);
  const [isAdmin, setIsAdmin] = useState<boolean>(false);
  const [authLoading, setAuthLoading] = useState<boolean>(true);

  const verifyAdminSession = useCallback(async (activeSession: Session | null) => {
    if (!supabase || !activeSession?.user) {
      setIsAdmin(false);
      setAuthLoading(false);
      return;
    }

    try {
      const {data, error: rpcError} = await supabase.rpc('is_admin');
      if (rpcError) {
        setIsAdmin(false);
      } else {
        setIsAdmin(Boolean(data));
      }
    } catch {
      setIsAdmin(false);
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const refreshData = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      setSettings(DEFAULT_SITE_SETTINGS);
      setClasses([]);
      setSubjects([]);
      setChapters([]);
      setExercises([]);
      setLoading(false);
      setError(null);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const [settingsRes, classesRes, subjectsRes, chaptersRes, exercisesRes] = await Promise.all([
        supabase.from('site_settings').select('*').eq('id', 1).maybeSingle(),
        supabase.from('classes').select('*').order('sort_order', {ascending: true}).order('name', {ascending: true}),
        supabase.from('subjects').select('*').order('sort_order', {ascending: true}).order('name', {ascending: true}),
        supabase
          .from('chapters')
          .select('*')
          .order('sort_order', {ascending: true})
          .order('chapter_number', {ascending: true}),
        supabase
          .from('exercises')
          .select('*')
          .order('sort_order', {ascending: true})
          .order('title', {ascending: true}),
      ]);

      if (classesRes.error) throw classesRes.error;
      if (subjectsRes.error) throw subjectsRes.error;
      if (chaptersRes.error) throw chaptersRes.error;
      if (exercisesRes.error) throw exercisesRes.error;

      if (settingsRes.data) {
        setSettings({...DEFAULT_SITE_SETTINGS, ...settingsRes.data});
      } else {
        setSettings(DEFAULT_SITE_SETTINGS);
      }

      setClasses(classesRes.data ?? []);
      setSubjects(subjectsRes.data ?? []);
      setChapters(chaptersRes.data ?? []);
      setExercises(exercisesRes.data ?? []);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load syllabus data from Supabase.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshData();
  }, [refreshData]);

  useEffect(() => {
    if (!supabase) {
      setAuthLoading(false);
      return;
    }

    let mounted = true;
    supabase.auth.getSession().then(({data}) => {
      if (!mounted) return;
      setSession(data.session ?? null);
      void verifyAdminSession(data.session ?? null);
    });

    const {data: subscription} = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession ?? null);
      setAuthLoading(true);
      void verifyAdminSession(nextSession ?? null);
    });

    return () => {
      mounted = false;
      subscription.subscription.unsubscribe();
    };
  }, [verifyAdminSession]);

  const signOut = useCallback(async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setSession(null);
    setIsAdmin(false);
  }, []);

  const searchContent = useCallback(
    async (rawQuery: string): Promise<SearchHit[]> => {
      const q = rawQuery.trim().toLowerCase();
      if (!q) return [];

      const hits: SearchHit[] = [];

      const classMap = new Map(classes.map((c) => [c.id, c]));
      const subjectMap = new Map(subjects.map((s) => [s.id, s]));
      const chapterMap = new Map(chapters.map((ch) => [ch.id, ch]));
      const exerciseMap = new Map(exercises.map((ex) => [ex.id, ex]));

      for (const c of classes) {
        if (c.name.toLowerCase().includes(q) || c.description.toLowerCase().includes(q)) {
          hits.push({
            id: `class-${c.id}`,
            type: 'class',
            title: c.name,
            subtitle: 'Class · Punjab Board (PCTB)',
            path: `/${c.slug}`,
          });
        }
      }

      for (const s of subjects) {
        const c = classMap.get(s.class_id);
        if (!c) continue;
        if (s.name.toLowerCase().includes(q) || s.description.toLowerCase().includes(q)) {
          hits.push({
            id: `subject-${s.id}`,
            type: 'subject',
            title: `${s.name} (${c.name})`,
            subtitle: `${c.name} · Subject`,
            path: `/${c.slug}/${s.slug}`,
          });
        }
      }

      for (const ch of chapters) {
        const s = subjectMap.get(ch.subject_id);
        const c = s ? classMap.get(s.class_id) : undefined;
        if (!s || !c) continue;
        const label = `Chapter ${ch.chapter_number}: ${ch.title}`;
        if (
          label.toLowerCase().includes(q) ||
          ch.description.toLowerCase().includes(q) ||
          String(ch.chapter_number) === q
        ) {
          hits.push({
            id: `chapter-${ch.id}`,
            type: 'chapter',
            title: label,
            subtitle: `${c.name} · ${s.name}`,
            path: `/${c.slug}/${s.slug}/${ch.slug}`,
          });
        }
      }

      for (const ex of exercises) {
        const ch = chapterMap.get(ex.chapter_id);
        const s = ch ? subjectMap.get(ch.subject_id) : undefined;
        const c = s ? classMap.get(s.class_id) : undefined;
        if (!ch || !s || !c) continue;
        if (ex.title.toLowerCase().includes(q) || ex.description.toLowerCase().includes(q)) {
          hits.push({
            id: `exercise-${ex.id}`,
            type: 'exercise',
            title: ex.title,
            subtitle: `${c.name} · Chapter ${ch.chapter_number}: ${ch.title}`,
            path: `/${c.slug}/${s.slug}/${ch.slug}/${ex.slug}`,
          });
        }
      }

      if (supabase && q.length >= 2) {
        const {data: matchedQuestions} = await supabase
          .from('questions')
          .select('id, exercise_id, question_number, question_text')
          .or(`question_text.ilike.%${rawQuery.trim()}%,question_number.ilike.%${rawQuery.trim()}%`)
          .limit(12);

        if (matchedQuestions) {
          for (const question of matchedQuestions) {
            const ex = exerciseMap.get(question.exercise_id);
            const ch = ex ? chapterMap.get(ex.chapter_id) : undefined;
            const s = ch ? subjectMap.get(ch.subject_id) : undefined;
            const c = s ? classMap.get(s.class_id) : undefined;
            if (!ex || !ch || !s || !c) continue;
            hits.push({
              id: `question-${question.id}`,
              type: 'question',
              title: `${question.question_number}: ${question.question_text}`,
              subtitle: `${c.name} · ${ex.title}`,
              path: `/${c.slug}/${s.slug}/${ch.slug}/${ex.slug}`,
            });
          }
        }
      }

      return hits.slice(0, 24);
    },
    [classes, subjects, chapters, exercises]
  );

  return (
    <SiteDataContext.Provider
      value={{
        settings,
        classes,
        subjects,
        chapters,
        exercises,
        loading,
        error,
        session,
        isAdmin,
        authLoading,
        refreshData,
        searchContent,
        signOut,
      }}
    >
      {children}
    </SiteDataContext.Provider>
  );
}

export function useSiteData() {
  const ctx = useContext(SiteDataContext);
  if (!ctx) {
    throw new Error('useSiteData must be used inside SiteDataProvider');
  }
  return ctx;
}
