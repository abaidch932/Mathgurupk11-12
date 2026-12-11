import {useCallback, useEffect, useMemo, useState} from 'react';
import {
  BookOpen,
  CheckCircle2,
  ExternalLink,
  FileText,
  HelpCircle,
  Layers,
  LogOut,
  Pencil,
  Plus,
  Settings,
  Trash2,
  Upload,
  Video,
} from 'lucide-react';
import {Link, useNavigate} from 'react-router-dom';
import {ConfirmDialog} from '../components/ConfirmDialog';
import {useSiteData} from '../context/SiteDataContext';
import {supabase} from '../lib/supabase';
import {
  extractYouTubeId,
  getErrorMessage,
  getSafeExternalUrl,
  setPageMeta,
  slugify,
} from '../lib/utils';
import type {
  ChapterItem,
  ClassItem,
  ExerciseItem,
  QuestionItem,
  SiteSettings,
  SubjectItem,
} from '../types/database';

type AdminTab = 'classes' | 'subjects' | 'chapters' | 'exercises' | 'questions' | 'settings';

interface DeletePromptState {
  title: string;
  message: string;
  onConfirm: () => Promise<void>;
}

export function AdminDashboardPage() {
  const {
    settings,
    classes,
    subjects,
    chapters,
    exercises,
    session,
    isAdmin,
    authLoading,
    refreshData,
    signOut,
  } = useSiteData();

  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<AdminTab>('exercises');
  const [statusMessage, setStatusMessage] = useState<{type: 'success' | 'error'; text: string} | null>(
    null
  );
  const [busy, setBusy] = useState(false);
  const [deletePrompt, setDeletePrompt] = useState<DeletePromptState | null>(null);

  // Class form state
  const [editingClassId, setEditingClassId] = useState<string | null>(null);
  const [className, setClassName] = useState('');
  const [classSlug, setClassSlug] = useState('');
  const [classDesc, setClassDesc] = useState('');
  const [classOrder, setClassOrder] = useState(1);

  // Subject form state
  const [editingSubjectId, setEditingSubjectId] = useState<string | null>(null);
  const [subjectClassId, setSubjectClassId] = useState('');
  const [subjectName, setSubjectName] = useState('');
  const [subjectSlug, setSubjectSlug] = useState('');
  const [subjectDesc, setSubjectDesc] = useState('');
  const [subjectOrder, setSubjectOrder] = useState(1);

  // Chapter form state
  const [editingChapterId, setEditingChapterId] = useState<string | null>(null);
  const [chapterSubjectId, setChapterSubjectId] = useState('');
  const [chapterNumber, setChapterNumber] = useState(1);
  const [chapterTitle, setChapterTitle] = useState('');
  const [chapterSlug, setChapterSlug] = useState('');
  const [chapterDesc, setChapterDesc] = useState('');
  const [chapterOrder, setChapterOrder] = useState(1);

  // Exercise form state
  const [editingExerciseId, setEditingExerciseId] = useState<string | null>(null);
  const [exerciseChapterId, setExerciseChapterId] = useState('');
  const [exerciseTitle, setExerciseTitle] = useState('');
  const [exerciseSlug, setExerciseSlug] = useState('');
  const [exerciseDesc, setExerciseDesc] = useState('');
  const [exerciseYoutube, setExerciseYoutube] = useState('');
  const [exerciseOrder, setExerciseOrder] = useState(1);
  const [exercisePdfFile, setExercisePdfFile] = useState<File | null>(null);

  // Questions state
  const [selectedQuestionExerciseId, setSelectedQuestionExerciseId] = useState('');
  const [questions, setQuestions] = useState<QuestionItem[]>([]);
  const [questionsLoading, setQuestionsLoading] = useState(false);
  const [editingQuestionId, setEditingQuestionId] = useState<string | null>(null);
  const [questionNumber, setQuestionNumber] = useState('');
  const [questionText, setQuestionText] = useState('');
  const [questionNotes, setQuestionNotes] = useState('');
  const [questionOrder, setQuestionOrder] = useState(1);

  // Settings form state
  const [settingsForm, setSettingsForm] = useState<SiteSettings>(settings);
  const [logoFile, setLogoFile] = useState<File | null>(null);

  useEffect(() => {
    setPageMeta(`Admin Dashboard — ${settings.site_name}`);
  }, [settings.site_name]);

  useEffect(() => {
    setSettingsForm(settings);
  }, [settings]);

  useEffect(() => {
    if (!authLoading && (!session || !isAdmin)) {
      navigate('/admin/login', {replace: true});
    }
  }, [authLoading, session, isAdmin, navigate]);

  // Default parent dropdown selections
  useEffect(() => {
    if (!subjectClassId && classes.length > 0) setSubjectClassId(classes[0].id);
  }, [classes, subjectClassId]);

  useEffect(() => {
    if (!chapterSubjectId && subjects.length > 0) setChapterSubjectId(subjects[0].id);
  }, [subjects, chapterSubjectId]);

  useEffect(() => {
    if (!exerciseChapterId && chapters.length > 0) setExerciseChapterId(chapters[0].id);
  }, [chapters, exerciseChapterId]);

  useEffect(() => {
    if (!selectedQuestionExerciseId && exercises.length > 0) {
      setSelectedQuestionExerciseId(exercises[0].id);
    }
  }, [exercises, selectedQuestionExerciseId]);

  const loadQuestionsForExercise = useCallback(async (exerciseId: string) => {
    if (!supabase || !exerciseId) {
      setQuestions([]);
      return;
    }
    setQuestionsLoading(true);
    const {data, error} = await supabase
      .from('questions')
      .select('*')
      .eq('exercise_id', exerciseId)
      .order('sort_order', {ascending: true})
      .order('question_number', {ascending: true});
    if (!error && data) {
      setQuestions(data);
    }
    setQuestionsLoading(false);
  }, []);

  useEffect(() => {
    if (activeTab === 'questions' && selectedQuestionExerciseId) {
      void loadQuestionsForExercise(selectedQuestionExerciseId);
    }
  }, [activeTab, selectedQuestionExerciseId, loadQuestionsForExercise]);

  const classMap = useMemo(() => new Map(classes.map((c) => [c.id, c])), [classes]);
  const subjectMap = useMemo(() => new Map(subjects.map((s) => [s.id, s])), [subjects]);
  const chapterMap = useMemo(() => new Map(chapters.map((ch) => [ch.id, ch])), [chapters]);

  const notify = (type: 'success' | 'error', text: string) => {
    setStatusMessage({type, text});
  };

  // ---------------- CLASS CRUD ----------------
  const resetClassForm = () => {
    setEditingClassId(null);
    setClassName('');
    setClassSlug('');
    setClassDesc('');
    setClassOrder(classes.length + 1);
  };

  const handleSaveClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setBusy(true);
    setStatusMessage(null);

    const generatedSlug = slugify(classSlug || className);
    if (!generatedSlug) {
      notify('error', 'Please enter a valid English URL slug (e.g. class-9).');
      setBusy(false);
      return;
    }

    const payload = {
      name: className.trim(),
      slug: generatedSlug,
      description: classDesc.trim(),
      sort_order: Number(classOrder) || 0,
    };

    try {
      if (editingClassId) {
        const {error} = await supabase.from('classes').update(payload).eq('id', editingClassId);
        if (error) throw error;
        notify('success', 'Class updated.');
      } else {
        const {error} = await supabase.from('classes').insert(payload);
        if (error) throw error;
        notify('success', 'Class added.');
      }
      resetClassForm();
      await refreshData();
    } catch (err) {
      notify('error', getErrorMessage(err, 'Failed to save class.'));
    } finally {
      setBusy(false);
    }
  };

  const editClass = (cls: ClassItem) => {
    setEditingClassId(cls.id);
    setClassName(cls.name);
    setClassSlug(cls.slug);
    setClassDesc(cls.description || '');
    setClassOrder(cls.sort_order);
  };

  const requestDeleteClass = (cls: ClassItem) => {
    setDeletePrompt({
      title: `Delete ${cls.name}?`,
      message: `Deleting "${cls.name}" will permanently remove all subjects, chapters, exercises, and questions inside it.`,
      onConfirm: async () => {
        if (!supabase) return;
        setBusy(true);
        try {
          const {error} = await supabase.from('classes').delete().eq('id', cls.id);
          if (error) throw error;
          notify('success', `${cls.name} deleted.`);
          if (editingClassId === cls.id) resetClassForm();
          await refreshData();
        } catch (err) {
          notify('error', getErrorMessage(err, 'Failed to delete class.'));
        } finally {
          setBusy(false);
          setDeletePrompt(null);
        }
      },
    });
  };

  // ---------------- SUBJECT CRUD ----------------
  const resetSubjectForm = () => {
    setEditingSubjectId(null);
    setSubjectName('');
    setSubjectSlug('');
    setSubjectDesc('');
    setSubjectOrder(subjects.length + 1);
  };

  const handleSaveSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !subjectClassId) return;
    setBusy(true);
    setStatusMessage(null);

    const payload = {
      class_id: subjectClassId,
      name: subjectName.trim(),
      slug: slugify(subjectSlug || subjectName),
      description: subjectDesc.trim(),
      sort_order: Number(subjectOrder) || 0,
    };

    try {
      if (editingSubjectId) {
        const {error} = await supabase.from('subjects').update(payload).eq('id', editingSubjectId);
        if (error) throw error;
        notify('success', 'Subject updated.');
      } else {
        const {error} = await supabase.from('subjects').insert(payload);
        if (error) throw error;
        notify('success', 'Subject added.');
      }
      resetSubjectForm();
      await refreshData();
    } catch (err) {
      notify('error', getErrorMessage(err, 'Failed to save subject.'));
    } finally {
      setBusy(false);
    }
  };

  const editSubject = (sub: SubjectItem) => {
    setEditingSubjectId(sub.id);
    setSubjectClassId(sub.class_id);
    setSubjectName(sub.name);
    setSubjectSlug(sub.slug);
    setSubjectDesc(sub.description || '');
    setSubjectOrder(sub.sort_order);
  };

  const requestDeleteSubject = (sub: SubjectItem) => {
    setDeletePrompt({
      title: `Delete ${sub.name}?`,
      message: `Deleting "${sub.name}" will permanently delete all chapters, exercises, and questions under it.`,
      onConfirm: async () => {
        if (!supabase) return;
        setBusy(true);
        try {
          const {error} = await supabase.from('subjects').delete().eq('id', sub.id);
          if (error) throw error;
          notify('success', `${sub.name} deleted.`);
          if (editingSubjectId === sub.id) resetSubjectForm();
          await refreshData();
        } catch (err) {
          notify('error', getErrorMessage(err, 'Failed to delete subject.'));
        } finally {
          setBusy(false);
          setDeletePrompt(null);
        }
      },
    });
  };

  // ---------------- CHAPTER CRUD ----------------
  const resetChapterForm = () => {
    setEditingChapterId(null);
    setChapterNumber(chapters.length + 1);
    setChapterTitle('');
    setChapterSlug('');
    setChapterDesc('');
    setChapterOrder(chapters.length + 1);
  };

  const handleSaveChapter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !chapterSubjectId) return;
    setBusy(true);
    setStatusMessage(null);

    const payload = {
      subject_id: chapterSubjectId,
      chapter_number: Number(chapterNumber) || 1,
      title: chapterTitle.trim(),
      slug: slugify(chapterSlug || `chapter-${chapterNumber}`),
      description: chapterDesc.trim(),
      sort_order: Number(chapterOrder) || 0,
    };

    try {
      if (editingChapterId) {
        const {error} = await supabase.from('chapters').update(payload).eq('id', editingChapterId);
        if (error) throw error;
        notify('success', 'Chapter updated.');
      } else {
        const {error} = await supabase.from('chapters').insert(payload);
        if (error) throw error;
        notify('success', 'Chapter added.');
      }
      resetChapterForm();
      await refreshData();
    } catch (err) {
      notify('error', getErrorMessage(err, 'Failed to save chapter.'));
    } finally {
      setBusy(false);
    }
  };

  const editChapter = (ch: ChapterItem) => {
    setEditingChapterId(ch.id);
    setChapterSubjectId(ch.subject_id);
    setChapterNumber(ch.chapter_number);
    setChapterTitle(ch.title);
    setChapterSlug(ch.slug);
    setChapterDesc(ch.description || '');
    setChapterOrder(ch.sort_order);
  };

  const requestDeleteChapter = (ch: ChapterItem) => {
    setDeletePrompt({
      title: `Delete Chapter ${ch.chapter_number}?`,
      message: `Deleting "Chapter ${ch.chapter_number}: ${ch.title}" will permanently remove all exercises and questions inside it.`,
      onConfirm: async () => {
        if (!supabase) return;
        setBusy(true);
        try {
          const {error} = await supabase.from('chapters').delete().eq('id', ch.id);
          if (error) throw error;
          notify('success', `Chapter ${ch.chapter_number} deleted.`);
          if (editingChapterId === ch.id) resetChapterForm();
          await refreshData();
        } catch (err) {
          notify('error', getErrorMessage(err, 'Failed to delete chapter.'));
        } finally {
          setBusy(false);
          setDeletePrompt(null);
        }
      },
    });
  };

  // ---------------- EXERCISE & PDF / YOUTUBE CRUD ----------------
  const resetExerciseForm = () => {
    setEditingExerciseId(null);
    setExerciseTitle('');
    setExerciseSlug('');
    setExerciseDesc('');
    setExerciseYoutube('');
    setExerciseOrder(exercises.length + 1);
    setExercisePdfFile(null);
  };

  const uploadExercisePdf = async (exerciseId: string, file: File, oldPdfPath: string | null) => {
    if (!supabase) throw new Error('Supabase unavailable.');
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      throw new Error('Only PDF files are allowed.');
    }

    const safeFileName = `${Date.now()}-${slugify(file.name.replace(/\.pdf$/i, '')) || 'notes'}.pdf`;
    // Isolated path per exerciseId so PDFs never bleed across exercises
    const storagePath = `exercises/${exerciseId}/${safeFileName}`;

    const {error: uploadError} = await supabase.storage
      .from('exercise-pdfs')
      .upload(storagePath, file, {
        contentType: 'application/pdf',
        upsert: true,
      });

    if (uploadError) throw uploadError;

    const {data: publicUrlData} = supabase.storage.from('exercise-pdfs').getPublicUrl(storagePath);

    if (oldPdfPath && oldPdfPath !== storagePath) {
      const cleanOldPath = oldPdfPath.replace(/^\/+/, '');
      if (cleanOldPath) {
        await supabase.storage.from('exercise-pdfs').remove([cleanOldPath]);
      }
    }

    return {
      pdf_url: publicUrlData.publicUrl,
      pdf_path: storagePath,
      pdf_filename: file.name,
    };
  };

  const handleSaveExercise = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !exerciseChapterId) return;

    const cleanYoutube = exerciseYoutube.trim();
    if (cleanYoutube && !extractYouTubeId(cleanYoutube)) {
      notify('error', 'Please enter a valid YouTube video URL (youtube.com or youtu.be).');
      return;
    }

    setBusy(true);
    setStatusMessage(null);

    try {
      const basePayload = {
        chapter_id: exerciseChapterId,
        title: exerciseTitle.trim(),
        slug: slugify(exerciseSlug || exerciseTitle),
        description: exerciseDesc.trim(),
        youtube_url: cleanYoutube || null,
        sort_order: Number(exerciseOrder) || 0,
      };

      if (editingExerciseId) {
        const existing = exercises.find((ex) => ex.id === editingExerciseId);
        let pdfFields: Partial<ExerciseItem> = {};
        if (exercisePdfFile) {
          pdfFields = await uploadExercisePdf(
            editingExerciseId,
            exercisePdfFile,
            existing?.pdf_path ?? null
          );
        }
        const {error} = await supabase
          .from('exercises')
          .update({...basePayload, ...pdfFields})
          .eq('id', editingExerciseId);
        if (error) throw error;
        notify('success', 'Exercise updated.');
      } else {
        const {data: inserted, error: insertError} = await supabase
          .from('exercises')
          .insert(basePayload)
          .select('*')
          .single();
        if (insertError || !inserted) throw insertError || new Error('Failed to create exercise.');

        if (exercisePdfFile) {
          const pdfFields = await uploadExercisePdf(inserted.id, exercisePdfFile, null);
          const {error: updateErr} = await supabase
            .from('exercises')
            .update(pdfFields)
            .eq('id', inserted.id);
          if (updateErr) throw updateErr;
        }
        notify('success', 'Exercise added.');
      }

      resetExerciseForm();
      await refreshData();
    } catch (err) {
      notify('error', getErrorMessage(err, 'Failed to save exercise.'));
    } finally {
      setBusy(false);
    }
  };

  const handleQuickReplacePdf = async (ex: ExerciseItem, file: File) => {
    if (!supabase) return;
    setBusy(true);
    setStatusMessage(null);
    try {
      const pdfFields = await uploadExercisePdf(ex.id, file, ex.pdf_path);
      const {error} = await supabase.from('exercises').update(pdfFields).eq('id', ex.id);
      if (error) throw error;
      notify('success', `PDF updated for ${ex.title}.`);
      await refreshData();
    } catch (err) {
      notify('error', getErrorMessage(err, 'Failed to upload PDF.'));
    } finally {
      setBusy(false);
    }
  };

  const requestDeleteExercisePdf = (ex: ExerciseItem) => {
    setDeletePrompt({
      title: `Delete PDF for ${ex.title}?`,
      message: `This will permanently remove the PDF file (${ex.pdf_filename || 'notes.pdf'}) from ${ex.title}. The exercise and YouTube video will remain.`,
      onConfirm: async () => {
        if (!supabase) return;
        setBusy(true);
        try {
          if (ex.pdf_path) {
            const cleanPath = ex.pdf_path.replace(/^\/+/, '');
            if (cleanPath) {
              await supabase.storage.from('exercise-pdfs').remove([cleanPath]);
            }
          }
          const {error} = await supabase
            .from('exercises')
            .update({pdf_url: null, pdf_path: null, pdf_filename: null})
            .eq('id', ex.id);
          if (error) throw error;
          notify('success', `PDF deleted from ${ex.title}.`);
          await refreshData();
        } catch (err) {
          notify('error', getErrorMessage(err, 'Failed to delete PDF.'));
        } finally {
          setBusy(false);
          setDeletePrompt(null);
        }
      },
    });
  };

  const editExercise = (ex: ExerciseItem) => {
    setEditingExerciseId(ex.id);
    setExerciseChapterId(ex.chapter_id);
    setExerciseTitle(ex.title);
    setExerciseSlug(ex.slug);
    setExerciseDesc(ex.description || '');
    setExerciseYoutube(ex.youtube_url || '');
    setExerciseOrder(ex.sort_order);
    setExercisePdfFile(null);
  };

  const requestDeleteExercise = (ex: ExerciseItem) => {
    setDeletePrompt({
      title: `Delete ${ex.title}?`,
      message: `Are you sure you want to delete "${ex.title}" along with its PDF and questions?`,
      onConfirm: async () => {
        if (!supabase) return;
        setBusy(true);
        try {
          if (ex.pdf_path) {
            const cleanPath = ex.pdf_path.replace(/^\/+/, '');
            if (cleanPath) {
              await supabase.storage.from('exercise-pdfs').remove([cleanPath]);
            }
          }
          const {error} = await supabase.from('exercises').delete().eq('id', ex.id);
          if (error) throw error;
          notify('success', `${ex.title} deleted.`);
          if (editingExerciseId === ex.id) resetExerciseForm();
          await refreshData();
        } catch (err) {
          notify('error', getErrorMessage(err, 'Failed to delete exercise.'));
        } finally {
          setBusy(false);
          setDeletePrompt(null);
        }
      },
    });
  };

  // ---------------- QUESTIONS CRUD ----------------
  const resetQuestionForm = () => {
    setEditingQuestionId(null);
    setQuestionNumber('');
    setQuestionText('');
    setQuestionNotes('');
    setQuestionOrder(questions.length + 1);
  };

  const handleSaveQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !selectedQuestionExerciseId) return;
    setBusy(true);
    setStatusMessage(null);

    const payload = {
      exercise_id: selectedQuestionExerciseId,
      question_number: questionNumber.trim(),
      question_text: questionText.trim(),
      solution_notes: questionNotes.trim(),
      sort_order: Number(questionOrder) || 0,
    };

    try {
      if (editingQuestionId) {
        const {error} = await supabase.from('questions').update(payload).eq('id', editingQuestionId);
        if (error) throw error;
        notify('success', 'Question updated.');
      } else {
        const {error} = await supabase.from('questions').insert(payload);
        if (error) throw error;
        notify('success', 'Question added.');
      }
      resetQuestionForm();
      await loadQuestionsForExercise(selectedQuestionExerciseId);
    } catch (err) {
      notify('error', getErrorMessage(err, 'Failed to save question.'));
    } finally {
      setBusy(false);
    }
  };

  const editQuestion = (q: QuestionItem) => {
    setEditingQuestionId(q.id);
    setQuestionNumber(q.question_number);
    setQuestionText(q.question_text);
    setQuestionNotes(q.solution_notes || '');
    setQuestionOrder(q.sort_order);
  };

  const requestDeleteQuestion = (q: QuestionItem) => {
    setDeletePrompt({
      title: `Delete ${q.question_number}?`,
      message: `Are you sure you want to delete "${q.question_number}" from this exercise?`,
      onConfirm: async () => {
        if (!supabase) return;
        setBusy(true);
        try {
          const {error} = await supabase.from('questions').delete().eq('id', q.id);
          if (error) throw error;
          notify('success', `${q.question_number} deleted.`);
          if (editingQuestionId === q.id) resetQuestionForm();
          await loadQuestionsForExercise(selectedQuestionExerciseId);
        } catch (err) {
          notify('error', getErrorMessage(err, 'Failed to delete question.'));
        } finally {
          setBusy(false);
          setDeletePrompt(null);
        }
      },
    });
  };

  // ---------------- SITE SETTINGS ----------------
  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;

    for (const [label, url] of [
      ['YouTube URL', settingsForm.youtube_url],
      ['WhatsApp URL', settingsForm.whatsapp_url],
      ['Facebook URL', settingsForm.facebook_url],
    ]) {
      if (url.trim() && !getSafeExternalUrl(url)) {
        notify('error', `Invalid ${label}. Must start with https:// or http://.`);
        return;
      }
    }

    setBusy(true);
    setStatusMessage(null);

    try {
      let nextLogoUrl = settingsForm.logo_url;
      let nextLogoPath = settingsForm.logo_path;

      if (logoFile) {
        const rawExt = logoFile.name.split('.').pop()?.toLowerCase() || 'png';
        const ext = rawExt.replace(/[^a-z0-9]/g, '') || 'png';
        const storagePath = `logo/site-logo-${Date.now()}.${ext}`;
        const {error: uploadErr} = await supabase.storage
          .from('site-assets')
          .upload(storagePath, logoFile, {upsert: true});
        if (uploadErr) throw uploadErr;

        if (settingsForm.logo_path) {
          const cleanLogoPath = settingsForm.logo_path.replace(/^\/+/, '');
          if (cleanLogoPath) {
            await supabase.storage.from('site-assets').remove([cleanLogoPath]);
          }
        }

        const {data: pub} = supabase.storage.from('site-assets').getPublicUrl(storagePath);
        nextLogoUrl = pub.publicUrl;
        nextLogoPath = storagePath;
      }

      const {error} = await supabase
        .from('site_settings')
        .upsert({
          id: 1,
          site_name: settingsForm.site_name.trim(),
          logo_url: nextLogoUrl,
          logo_path: nextLogoPath,
          hero_title: settingsForm.hero_title.trim(),
          hero_subtitle: settingsForm.hero_subtitle.trim(),
          syllabus_note: settingsForm.syllabus_note.trim(),
          youtube_url: settingsForm.youtube_url.trim(),
          whatsapp_url: settingsForm.whatsapp_url.trim(),
          facebook_url: settingsForm.facebook_url.trim(),
          privacy_policy: settingsForm.privacy_policy,
          disclaimer: settingsForm.disclaimer,
          updated_at: new Date().toISOString(),
        });

      if (error) throw error;
      setLogoFile(null);
      notify('success', 'Site settings and footer pages saved.');
      await refreshData();
    } catch (err) {
      notify('error', getErrorMessage(err, 'Failed to save settings.'));
    } finally {
      setBusy(false);
    }
  };

  const requestRemoveLogo = () => {
    setDeletePrompt({
      title: 'Remove Custom Logo?',
      message: 'This will delete the uploaded custom logo and restore the default Math Guru PK emblem.',
      onConfirm: async () => {
        if (!supabase) return;
        setBusy(true);
        try {
          if (settingsForm.logo_path) {
            const cleanLogoPath = settingsForm.logo_path.replace(/^\/+/, '');
            if (cleanLogoPath) {
              await supabase.storage.from('site-assets').remove([cleanLogoPath]);
            }
          }
          const {error} = await supabase
            .from('site_settings')
            .update({logo_url: null, logo_path: null, updated_at: new Date().toISOString()})
            .eq('id', 1);
          if (error) throw error;
          notify('success', 'Logo removed.');
          await refreshData();
        } catch (err) {
          notify('error', getErrorMessage(err, 'Failed to remove logo.'));
        } finally {
          setBusy(false);
          setDeletePrompt(null);
        }
      },
    });
  };

  if (authLoading || !session || !isAdmin) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-16 text-center text-sm text-slate-500">
        Verifying administrator session...
      </main>
    );
  }

  const tabs: Array<{id: AdminTab; label: string; icon: typeof BookOpen}> = [
    {id: 'exercises', label: 'Exercises & PDFs', icon: FileText},
    {id: 'chapters', label: 'Chapters', icon: Layers},
    {id: 'questions', label: 'Questions', icon: HelpCircle},
    {id: 'classes', label: 'Classes', icon: BookOpen},
    {id: 'subjects', label: 'Subjects', icon: BookOpen},
    {id: 'settings', label: 'Site & Footer', icon: Settings},
  ];

  const getExerciseLabel = (ex: ExerciseItem) => {
    const ch = chapterMap.get(ex.chapter_id);
    const sub = ch ? subjectMap.get(ch.subject_id) : undefined;
    const cls = sub ? classMap.get(sub.class_id) : undefined;
    return `${cls?.name ?? ''} · Ch ${ch?.chapter_number ?? ''} · ${ex.title}`;
  };

  const getExercisePublicUrl = (ex: ExerciseItem) => {
    const ch = chapterMap.get(ex.chapter_id);
    const sub = ch ? subjectMap.get(ch.subject_id) : undefined;
    const cls = sub ? classMap.get(sub.class_id) : undefined;
    if (!ch || !sub || !cls) return null;
    return `/${cls.slug}/${sub.slug}/${ch.slug}/${ex.slug}`;
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      {/* Admin Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">Admin Panel</h1>
          <p className="mt-1 text-xs text-slate-500">
            Signed in as <span className="font-medium text-slate-700">{session.user.email}</span>
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            <span>View Public Site</span>
          </Link>
          <button
            type="button"
            onClick={() => void signOut().then(() => navigate('/'))}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-red-700 hover:bg-red-50"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* Status Notification */}
      {statusMessage && (
        <div
          className={`mt-6 flex items-center justify-between rounded-lg border px-4 py-3 text-sm ${
            statusMessage.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-red-200 bg-red-50 text-red-900'
          }`}
        >
          <div className="flex items-center gap-2">
            {statusMessage.type === 'success' && <CheckCircle2 className="h-4 w-4 shrink-0" />}
            <span>{statusMessage.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setStatusMessage(null)}
            className="text-xs font-medium underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="mt-6 flex flex-wrap gap-1.5 rounded-xl border border-slate-200 bg-white p-1.5">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-emerald-700 text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: EXERCISES & PDFS / YOUTUBE */}
      {activeTab === 'exercises' && (
        <div className="mt-8 grid gap-8 lg:grid-cols-12">
          <form
            onSubmit={handleSaveExercise}
            className="h-fit space-y-4 rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5"
          >
            <h2 className="font-display text-lg font-bold text-slate-900">
              {editingExerciseId ? 'Edit Exercise' : 'Add New Exercise'}
            </h2>

            <div>
              <label className="block text-xs font-medium text-slate-700">Chapter</label>
              <select
                required
                value={exerciseChapterId}
                onChange={(e) => setExerciseChapterId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
              >
                <option value="">Select chapter...</option>
                {chapters.map((ch) => {
                  const sub = subjectMap.get(ch.subject_id);
                  const cls = sub ? classMap.get(sub.class_id) : undefined;
                  return (
                    <option key={ch.id} value={ch.id}>
                      {cls?.name} · {sub?.name} · Ch {ch.chapter_number}: {ch.title}
                    </option>
                  );
                })}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">Exercise Title</label>
              <input
                type="text"
                required
                value={exerciseTitle}
                onChange={(e) => {
                  setExerciseTitle(e.target.value);
                  if (!editingExerciseId) setExerciseSlug(slugify(e.target.value));
                }}
                placeholder="e.g. Exercise 4.3"
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700">URL Slug</label>
                <input
                  type="text"
                  required
                  value={exerciseSlug}
                  onChange={(e) => setExerciseSlug(slugify(e.target.value))}
                  placeholder="exercise-4-3"
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-xs focus:border-emerald-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">Sort Order</label>
                <input
                  type="number"
                  value={exerciseOrder}
                  onChange={(e) => setExerciseOrder(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">Description</label>
              <textarea
                rows={2}
                value={exerciseDesc}
                onChange={(e) => setExerciseDesc(e.target.value)}
                placeholder="Short summary of topics covered in this exercise..."
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                YouTube Video Link (Optional)
              </label>
              <input
                type="url"
                value={exerciseYoutube}
                onChange={(e) => setExerciseYoutube(e.target.value)}
                placeholder="https://www.youtube.com/watch?v=..."
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              />
              <p className="mt-1 text-xs text-slate-500">
                Leave blank to display &ldquo;Video solution coming soon&rdquo;.
              </p>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                {editingExerciseId ? 'Upload / Replace Exercise PDF' : 'Upload Exercise PDF (Optional)'}
              </label>
              <input
                type="file"
                accept="application/pdf,.pdf"
                onChange={(e) => setExercisePdfFile(e.target.files?.[0] ?? null)}
                className="mt-1 block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-emerald-50 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-emerald-700 hover:file:bg-emerald-100"
              />
              {exercisePdfFile && (
                <p className="mt-1 text-xs text-emerald-700">Selected: {exercisePdfFile.name}</p>
              )}
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="submit"
                disabled={busy}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>{editingExerciseId ? 'Update Exercise' : 'Save Exercise'}</span>
              </button>
              {editingExerciseId && (
                <button
                  type="button"
                  onClick={resetExerciseForm}
                  className="rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          <div className="space-y-3 lg:col-span-7">
            <h2 className="font-display text-lg font-bold text-slate-900">
              All Exercises ({exercises.length})
            </h2>

            {exercises.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                No exercises yet. Create a chapter first, then add exercises here.
              </div>
            ) : (
              exercises.map((ex) => {
                const publicUrl = getExercisePublicUrl(ex);
                return (
                  <div
                    key={ex.id}
                    className="rounded-xl border border-slate-200 bg-white p-5"
                  >
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                      <div className="min-w-0">
                        <p className="text-xs text-slate-500">{getExerciseLabel(ex)}</p>
                        <h3 className="mt-0.5 font-display text-base font-bold text-slate-900">
                          {ex.title}
                        </h3>
                        {publicUrl && (
                          <Link
                            to={publicUrl}
                            target="_blank"
                            className="mt-1 inline-flex items-center gap-1 font-mono text-xs text-emerald-700 hover:underline"
                          >
                            {publicUrl}
                            <ExternalLink className="h-3 w-3" />
                          </Link>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => editExercise(ex)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => requestDeleteExercise(ex)}
                          className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </button>
                      </div>
                    </div>

                    {/* PDF & YouTube Per-Exercise Management Bar */}
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 text-xs">
                      <div className="flex flex-wrap items-center gap-2">
                        <FileText className="h-3.5 w-3.5 text-slate-400" />
                        {ex.pdf_url ? (
                          <>
                            <a
                              href={ex.pdf_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="font-medium text-emerald-700 hover:underline"
                            >
                              {ex.pdf_filename || 'View PDF'}
                            </a>
                            <label className="cursor-pointer rounded border border-slate-200 px-2 py-1 font-medium text-slate-700 hover:bg-slate-50">
                              Replace PDF
                              <input
                                type="file"
                                accept="application/pdf,.pdf"
                                className="hidden"
                                onChange={(e) => {
                                  const f = e.target.files?.[0];
                                  if (f) void handleQuickReplacePdf(ex, f);
                                }}
                              />
                            </label>
                            <button
                              type="button"
                              onClick={() => requestDeleteExercisePdf(ex)}
                              className="rounded border border-red-200 px-2 py-1 font-medium text-red-700 hover:bg-red-50"
                            >
                              Delete PDF
                            </button>
                          </>
                        ) : (
                          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-medium text-emerald-800 hover:bg-emerald-100">
                            <Upload className="h-3 w-3" />
                            <span>Upload PDF</span>
                            <input
                              type="file"
                              accept="application/pdf,.pdf"
                              className="hidden"
                              onChange={(e) => {
                                const f = e.target.files?.[0];
                                if (f) void handleQuickReplacePdf(ex, f);
                              }}
                            />
                          </label>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 text-slate-500">
                        <Video className="h-3.5 w-3.5" />
                        <span>{ex.youtube_url ? 'YouTube Linked' : 'No Video'}</span>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* TAB 2: CHAPTERS */}
      {activeTab === 'chapters' && (
        <div className="mt-8 grid gap-8 lg:grid-cols-12">
          <form
            onSubmit={handleSaveChapter}
            className="h-fit space-y-4 rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5"
          >
            <h2 className="font-display text-lg font-bold text-slate-900">
              {editingChapterId ? 'Edit Chapter' : 'Add Chapter'}
            </h2>

            <div>
              <label className="block text-xs font-medium text-slate-700">Subject</label>
              <select
                required
                value={chapterSubjectId}
                onChange={(e) => setChapterSubjectId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              >
                <option value="">Select subject...</option>
                {subjects.map((sub) => (
                  <option key={sub.id} value={sub.id}>
                    {classMap.get(sub.class_id)?.name} · {sub.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700">Chapter Number</label>
                <input
                  type="number"
                  required
                  value={chapterNumber}
                  onChange={(e) => {
                    const num = Number(e.target.value);
                    setChapterNumber(num);
                    if (!editingChapterId) setChapterSlug(`chapter-${num}`);
                  }}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">Sort Order</label>
                <input
                  type="number"
                  value={chapterOrder}
                  onChange={(e) => setChapterOrder(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">Chapter Title</label>
              <input
                type="text"
                required
                value={chapterTitle}
                onChange={(e) => setChapterTitle(e.target.value)}
                placeholder="e.g. Factorization and Algebraic Manipulation"
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">URL Slug</label>
              <input
                type="text"
                required
                value={chapterSlug}
                onChange={(e) => setChapterSlug(slugify(e.target.value))}
                placeholder="chapter-4"
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-xs focus:border-emerald-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">Description</label>
              <textarea
                rows={2}
                value={chapterDesc}
                onChange={(e) => setChapterDesc(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="submit"
                disabled={busy}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
              >
                <Plus className="h-4 w-4" />
                <span>{editingChapterId ? 'Update Chapter' : 'Save Chapter'}</span>
              </button>
              {editingChapterId && (
                <button
                  type="button"
                  onClick={resetChapterForm}
                  className="rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          <div className="space-y-3 lg:col-span-7">
            <h2 className="font-display text-lg font-bold text-slate-900">
              All Chapters ({chapters.length})
            </h2>
            {chapters.map((ch) => {
              const sub = subjectMap.get(ch.subject_id);
              const cls = sub ? classMap.get(sub.class_id) : undefined;
              return (
                <div
                  key={ch.id}
                  className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4"
                >
                  <div>
                    <p className="text-xs text-slate-500">
                      {cls?.name} · {sub?.name} · <span className="font-mono">{ch.slug}</span>
                    </p>
                    <h3 className="mt-0.5 font-display text-base font-bold text-slate-900">
                      Chapter {ch.chapter_number}: {ch.title}
                    </h3>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => editChapter(ch)}
                      className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => requestDeleteChapter(ch)}
                      className="rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: QUESTIONS */}
      {activeTab === 'questions' && (
        <div className="mt-8 grid gap-8 lg:grid-cols-12">
          <form
            onSubmit={handleSaveQuestion}
            className="h-fit space-y-4 rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5"
          >
            <h2 className="font-display text-lg font-bold text-slate-900">
              {editingQuestionId ? 'Edit Question' : 'Add Question'}
            </h2>

            <div>
              <label className="block text-xs font-medium text-slate-700">Exercise</label>
              <select
                required
                value={selectedQuestionExerciseId}
                onChange={(e) => {
                  setSelectedQuestionExerciseId(e.target.value);
                  resetQuestionForm();
                }}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              >
                <option value="">Select exercise...</option>
                {exercises.map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    {getExerciseLabel(ex)}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700">Question Number</label>
                <input
                  type="text"
                  required
                  value={questionNumber}
                  onChange={(e) => setQuestionNumber(e.target.value)}
                  placeholder="e.g. Question 1 (i)"
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">Sort Order</label>
                <input
                  type="number"
                  value={questionOrder}
                  onChange={(e) => setQuestionOrder(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">Question Statement</label>
              <textarea
                rows={3}
                required
                value={questionText}
                onChange={(e) => setQuestionText(e.target.value)}
                placeholder="Factorize x^3 - 8y^3..."
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                Solution Steps / Answer Summary (Optional)
              </label>
              <textarea
                rows={3}
                value={questionNotes}
                onChange={(e) => setQuestionNotes(e.target.value)}
                placeholder="Key steps or final answer..."
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="submit"
                disabled={busy || !selectedQuestionExerciseId}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
              >
                <Plus className="h-4 w-4" />
                <span>{editingQuestionId ? 'Update Question' : 'Add Question'}</span>
              </button>
              {editingQuestionId && (
                <button
                  type="button"
                  onClick={resetQuestionForm}
                  className="rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          <div className="space-y-3 lg:col-span-7">
            <h2 className="font-display text-lg font-bold text-slate-900">
              Questions in Selected Exercise ({questions.length})
            </h2>
            {questionsLoading ? (
              <p className="text-sm text-slate-500">Loading questions...</p>
            ) : questions.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                No questions added for this exercise yet.
              </div>
            ) : (
              questions.map((q) => (
                <div
                  key={q.id}
                  className="flex items-start justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4"
                >
                  <div>
                    <div className="font-mono text-xs font-semibold text-emerald-700">
                      {q.question_number}
                    </div>
                    <p className="mt-1 text-sm font-medium text-slate-900">{q.question_text}</p>
                    {q.solution_notes && (
                      <p className="mt-1.5 whitespace-pre-line text-xs text-slate-600">
                        {q.solution_notes}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => editQuestion(q)}
                      className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => requestDeleteQuestion(q)}
                      className="rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 4: CLASSES */}
      {activeTab === 'classes' && (
        <div className="mt-8 grid gap-8 lg:grid-cols-12">
          <form
            onSubmit={handleSaveClass}
            className="h-fit space-y-4 rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5"
          >
            <h2 className="font-display text-lg font-bold text-slate-900">
              {editingClassId ? 'Edit Class' : 'Add Class'}
            </h2>
            <div>
              <label className="block text-xs font-medium text-slate-700">Class Name</label>
              <input
                type="text"
                required
                value={className}
                onChange={(e) => {
                  setClassName(e.target.value);
                  if (!editingClassId) setClassSlug(slugify(e.target.value));
                }}
                placeholder="e.g. Class 9"
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700">URL Slug</label>
                <input
                  type="text"
                  required
                  value={classSlug}
                  onChange={(e) => setClassSlug(slugify(e.target.value))}
                  placeholder="class-9"
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-xs focus:border-emerald-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">Sort Order</label>
                <input
                  type="number"
                  value={classOrder}
                  onChange={(e) => setClassOrder(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Description</label>
              <textarea
                rows={2}
                value={classDesc}
                onChange={(e) => setClassDesc(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>
            <div className="flex items-center gap-2 pt-2">
              <button
                type="submit"
                disabled={busy}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
              >
                <Plus className="h-4 w-4" />
                <span>{editingClassId ? 'Update Class' : 'Save Class'}</span>
              </button>
              {editingClassId && (
                <button
                  type="button"
                  onClick={resetClassForm}
                  className="rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          <div className="space-y-3 lg:col-span-7">
            <h2 className="font-display text-lg font-bold text-slate-900">
              All Classes ({classes.length})
            </h2>
            {classes.map((cls) => (
              <div
                key={cls.id}
                className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4"
              >
                <div>
                  <h3 className="font-display text-base font-bold text-slate-900">{cls.name}</h3>
                  <p className="mt-0.5 font-mono text-xs text-slate-500">/{cls.slug}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => editClass(cls)}
                    className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => requestDeleteClass(cls)}
                    className="rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: SUBJECTS */}
      {activeTab === 'subjects' && (
        <div className="mt-8 grid gap-8 lg:grid-cols-12">
          <form
            onSubmit={handleSaveSubject}
            className="h-fit space-y-4 rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5"
          >
            <h2 className="font-display text-lg font-bold text-slate-900">
              {editingSubjectId ? 'Edit Subject' : 'Add Subject'}
            </h2>
            <div>
              <label className="block text-xs font-medium text-slate-700">Class</label>
              <select
                required
                value={subjectClassId}
                onChange={(e) => setSubjectClassId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              >
                <option value="">Select class...</option>
                {classes.map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    {cls.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Subject Name</label>
              <input
                type="text"
                required
                value={subjectName}
                onChange={(e) => {
                  setSubjectName(e.target.value);
                  if (!editingSubjectId) setSubjectSlug(slugify(e.target.value));
                }}
                placeholder="e.g. Mathematics"
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700">URL Slug</label>
                <input
                  type="text"
                  required
                  value={subjectSlug}
                  onChange={(e) => setSubjectSlug(slugify(e.target.value))}
                  placeholder="mathematics"
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-xs focus:border-emerald-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">Sort Order</label>
                <input
                  type="number"
                  value={subjectOrder}
                  onChange={(e) => setSubjectOrder(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Description</label>
              <textarea
                rows={2}
                value={subjectDesc}
                onChange={(e) => setSubjectDesc(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>
            <div className="flex items-center gap-2 pt-2">
              <button
                type="submit"
                disabled={busy}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
              >
                <Plus className="h-4 w-4" />
                <span>{editingSubjectId ? 'Update Subject' : 'Save Subject'}</span>
              </button>
              {editingSubjectId && (
                <button
                  type="button"
                  onClick={resetSubjectForm}
                  className="rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          <div className="space-y-3 lg:col-span-7">
            <h2 className="font-display text-lg font-bold text-slate-900">
              All Subjects ({subjects.length})
            </h2>
            {subjects.map((sub) => (
              <div
                key={sub.id}
                className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4"
              >
                <div>
                  <p className="text-xs text-slate-500">{classMap.get(sub.class_id)?.name}</p>
                  <h3 className="font-display text-base font-bold text-slate-900">{sub.name}</h3>
                  <p className="font-mono text-xs text-slate-500">/{sub.slug}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => editSubject(sub)}
                    className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => requestDeleteSubject(sub)}
                    className="rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 6: SITE SETTINGS, LOGO, SOCIAL LINKS & FOOTER PAGES */}
      {activeTab === 'settings' && (
        <form
          onSubmit={handleSaveSettings}
          className="mt-8 space-y-8 rounded-xl border border-slate-200 bg-white p-6 sm:p-8"
        >
          <div className="grid gap-6 md:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">Site Name</label>
              <input
                type="text"
                required
                value={settingsForm.site_name}
                onChange={(e) => setSettingsForm({...settingsForm, site_name: e.target.value})}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">Site Logo (Optional)</label>
              <div className="mt-1 flex flex-wrap items-center gap-3">
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  onChange={(e) => setLogoFile(e.target.files?.[0] ?? null)}
                  className="block text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-emerald-50 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-emerald-700"
                />
                {settingsForm.logo_url && (
                  <button
                    type="button"
                    onClick={requestRemoveLogo}
                    className="rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
                  >
                    Remove Logo
                  </button>
                )}
              </div>
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-700">Homepage Hero Title</label>
              <input
                type="text"
                required
                value={settingsForm.hero_title}
                onChange={(e) => setSettingsForm({...settingsForm, hero_title: e.target.value})}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-700">Homepage Hero Subtitle</label>
              <textarea
                rows={2}
                required
                value={settingsForm.hero_subtitle}
                onChange={(e) => setSettingsForm({...settingsForm, hero_subtitle: e.target.value})}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-700">Syllabus / Footer Note</label>
              <input
                type="text"
                required
                value={settingsForm.syllabus_note}
                onChange={(e) => setSettingsForm({...settingsForm, syllabus_note: e.target.value})}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="border-t border-slate-100 pt-6">
            <h3 className="font-display text-base font-bold text-slate-900">Social Links</h3>
            <div className="mt-4 grid gap-4 md:grid-cols-3">
              <div>
                <label className="block text-xs font-medium text-slate-700">YouTube URL</label>
                <input
                  type="url"
                  value={settingsForm.youtube_url}
                  onChange={(e) => setSettingsForm({...settingsForm, youtube_url: e.target.value})}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">WhatsApp Channel URL</label>
                <input
                  type="url"
                  value={settingsForm.whatsapp_url}
                  onChange={(e) => setSettingsForm({...settingsForm, whatsapp_url: e.target.value})}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">Facebook URL</label>
                <input
                  type="url"
                  value={settingsForm.facebook_url}
                  onChange={(e) => setSettingsForm({...settingsForm, facebook_url: e.target.value})}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="grid gap-6 border-t border-slate-100 pt-6 md:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">Privacy Policy Text</label>
              <textarea
                rows={8}
                required
                value={settingsForm.privacy_policy}
                onChange={(e) => setSettingsForm({...settingsForm, privacy_policy: e.target.value})}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">Disclaimer Text</label>
              <textarea
                rows={8}
                required
                value={settingsForm.disclaimer}
                onChange={(e) => setSettingsForm({...settingsForm, disclaimer: e.target.value})}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end border-t border-slate-100 pt-6">
            <button
              type="submit"
              disabled={busy}
              className="rounded-lg bg-emerald-700 px-6 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
            >
              {busy ? 'Saving...' : 'Save Site Settings'}
            </button>
          </div>
        </form>
      )}

      <ConfirmDialog
        open={Boolean(deletePrompt)}
        title={deletePrompt?.title || 'Confirm Delete'}
        message={deletePrompt?.message || ''}
        busy={busy}
        onCancel={() => setDeletePrompt(null)}
        onConfirm={() => {
          if (deletePrompt) void deletePrompt.onConfirm();
        }}
      />
    </main>
  );
}
