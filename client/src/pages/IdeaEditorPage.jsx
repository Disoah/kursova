import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../api/client.js';
import { useApi, useTitle } from '../hooks/useApi.js';
import { useToast } from '../context/ToastContext.jsx';
import PageHeader from '../components/PageHeader.jsx';
import IdeaForm from '../components/IdeaForm.jsx';
import Loader from '../components/Loader.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';

/** Створення нової ідеї (/admin/new) або редагування існуючої (/admin/edit/:id). */
export default function IdeaEditorPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  useTitle(isEdit ? 'Редагування ідеї' : 'Нова ідея');
  const navigate = useNavigate();
  const toast = useToast();
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState(null);
  const existing = useApi(() => (isEdit ? api.ideas.get(id) : Promise.resolve(null)), [id]);

  async function handleSubmit(idea) {
    setSaving(true);
    setServerError(null);
    try {
      const saved = isEdit ? await api.ideas.update(id, idea) : await api.ideas.create(idea);
      toast.show(isEdit ? `Зміни в «${saved.title}» збережено` : `Ідею «${saved.title}» додано`);
      navigate('/admin');
    } catch (error) {
      setServerError(error);
      setSaving(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  if (existing.loading) return <Loader />;
  if (existing.error) return <ErrorMessage error={existing.error} onRetry={existing.reload} />;

  return (
    <>
      <PageHeader icon={isEdit ? '✏️' : '➕'} title={isEdit ? 'Редагування ідеї' : 'Нова ідея'} subtitle={isEdit ? existing.data.title : 'Поля з * є обов’язковими'} />
      <IdeaForm
        key={id || 'new'}
        initial={existing.data || undefined}
        onSubmit={handleSubmit}
        submitting={saving}
        serverError={serverError}
        submitText={isEdit ? 'Зберегти зміни' : 'Додати ідею'}
      />
    </>
  );
}
