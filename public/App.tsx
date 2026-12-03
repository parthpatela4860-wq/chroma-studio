import { useCallback, useEffect, useRef, useState } from 'react';
import { Dashboard } from './components/Dashboard';
import { PhotoEditor } from './components/PhotoEditor';
import { applyPreset } from './data/presets';
import {
  createThumbnailDataUrl,
  deleteProject,
  listProjects,
  loadImageFromBlob,
  renameProject,
  saveProject,
} from './storage/projectDb';
import {
  createDefaultAdjustments,
  type EditorCategory,
  type ProjectRecord,
} from './types/editor';
import { generateSampleBlob, type SamplePhotoSpec } from './utils/sampleImages';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface ActiveSession {
  project: ProjectRecord;
  image: HTMLImageElement;
  objectUrl: string;
  initialCategory?: EditorCategory;
}

export function App() {
  const [projects, setProjects] = useState<ProjectRecord[]>([]);
  const [session, setSession] = useState<ActiveSession | null>(null);
  const [isOnline, setIsOnline] = useState(() => navigator.onLine);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const activeUrlRef = useRef<string | null>(null);

  // Load recent projects from IndexedDB
  useEffect(() => {
    listProjects()
      .then(setProjects)
      .catch(() => {});
  }, []);

  // Online/Offline & PWA Install listeners
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
    };
  }, []);

  // Cleanup active object URL on unmount
  useEffect(() => {
    return () => {
      if (activeUrlRef.current) {
        URL.revokeObjectURL(activeUrlRef.current);
      }
    };
  }, []);

  const releaseActiveSession = useCallback(() => {
    if (activeUrlRef.current) {
      URL.revokeObjectURL(activeUrlRef.current);
      activeUrlRef.current = null;
    }
    setSession(null);
  }, []);

  const openBlobAsNewProject = useCallback(
    async (
      blob: Blob,
      name: string,
      initialCategory?: EditorCategory,
      initialPresetId?: string
    ) => {
      const { image, objectUrl, width, height } = await loadImageFromBlob(blob);

      if (activeUrlRef.current) {
        URL.revokeObjectURL(activeUrlRef.current);
      }
      activeUrlRef.current = objectUrl;

      const baseAdj = createDefaultAdjustments();
      const adjustments = initialPresetId
        ? applyPreset(initialPresetId, baseAdj.transform)
        : baseAdj;

      const project: ProjectRecord = {
        id: crypto.randomUUID(),
        name,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        width,
        height,
        mimeType: blob.type || 'image/jpeg',
        imageBlob: blob,
        thumbnailDataUrl: createThumbnailDataUrl(image, width, height),
        adjustments,
      };

      await saveProject(project);
      setProjects((prev) => [project, ...prev]);
      setSession({ project, image, objectUrl, initialCategory });
    },
    []
  );

  const handleUploadFile = async (
    file: File,
    initialCategory?: EditorCategory,
    initialPresetId?: string
  ) => {
    const cleanName = file.name.replace(/\.[^.]+$/, '') || 'Untitled Photo';
    await openBlobAsNewProject(file, cleanName, initialCategory, initialPresetId);
  };

  const handleOpenSample = async (
    sample: SamplePhotoSpec,
    initialCategory?: EditorCategory,
    initialPresetId?: string
  ) => {
    const blob = await generateSampleBlob(sample);
    await openBlobAsNewProject(blob, sample.name, initialCategory, initialPresetId);
  };

  const handleOpenProject = async (project: ProjectRecord) => {
    const { image, objectUrl } = await loadImageFromBlob(project.imageBlob);
    if (activeUrlRef.current) {
      URL.revokeObjectURL(activeUrlRef.current);
    }
    activeUrlRef.current = objectUrl;
    setSession({ project, image, objectUrl });
  };

  const handleSaveProject = useCallback(
    async (updated: ProjectRecord, editedCanvas?: HTMLCanvasElement) => {
      const nextThumb = editedCanvas
        ? createThumbnailDataUrl(editedCanvas, editedCanvas.width, editedCanvas.height)
        : updated.thumbnailDataUrl;

      const record: ProjectRecord = {
        ...updated,
        thumbnailDataUrl: nextThumb,
      };

      await saveProject(record);
      setProjects((prev) => {
        const filtered = prev.filter((p) => p.id !== record.id);
        return [record, ...filtered].sort((a, b) => b.updatedAt - a.updatedAt);
      });
    },
    []
  );

  const handleRenameProject = async (id: string, newName: string) => {
    await renameProject(id, newName);
    setProjects((prev) =>
      prev.map((p) => (p.id === id ? { ...p, name: newName, updatedAt: Date.now() } : p))
    );
  };

  const handleDeleteProject = async (id: string) => {
    await deleteProject(id);
    setProjects((prev) => prev.filter((p) => p.id !== id));
  };

  const handleInstallApp = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  };

  if (session) {
    return (
      <PhotoEditor
        key={session.project.id}
        project={session.project}
        sourceImage={session.image}
        initialCategory={session.initialCategory}
        onBack={releaseActiveSession}
        onSaveProject={handleSaveProject}
      />
    );
  }

  return (
    <Dashboard
      projects={projects}
      isOnline={isOnline}
      canInstall={Boolean(installPrompt)}
      onInstallApp={handleInstallApp}
      onUploadFile={handleUploadFile}
      onOpenSample={handleOpenSample}
      onOpenProject={handleOpenProject}
      onRenameProject={handleRenameProject}
      onDeleteProject={handleDeleteProject}
    />
  );
}

export default App;
