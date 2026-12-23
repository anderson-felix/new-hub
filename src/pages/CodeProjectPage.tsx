import { lazy, useEffect, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { useUser } from "@/hooks/useUser";
import { readProject, type LoadedProject } from "./code/readProject";
import { ProjectEditor } from "./code/ProjectEditor";
import { projectScope, recoverProject } from "./code/projectSession";
import { t } from '@/i18n';

const CodeIdePage = lazy(() => import("./CodeIdePage"));
const folder = "/experimentos/code";

function ProjectFromFolder({ folderId, projectId }: { folderId: string; projectId: string }) {
  const [scope] = useState(() => projectScope(folderId, projectId));
  const { refreshUser, user } = useUser();
  const [result, setResult] = useState<LoadedProject | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const back = `/code/${encodeURIComponent(folderId)}`;
  useEffect(() => {
    // Another tab can invalidate or replace the credentials without a route change.
    const verify = () => { if (!scope.isCurrent()) void refreshUser(); };
    window.addEventListener("storage", verify);
    window.addEventListener("focus", verify);
    document.addEventListener("visibilitychange", verify);
    return () => {
      window.removeEventListener("storage", verify);
      window.removeEventListener("focus", verify);
      document.removeEventListener("visibilitychange", verify);
    };
  }, [scope, refreshUser]);

  useEffect(() => {
    const request = new AbortController();
    const timeout = window.setTimeout(() => {
      request.abort();
      setError(t('O tempo de leitura do projeto se esgotou.'));
    }, 30000);
    readProject(folderId, projectId, request.signal, user?.id)
      .then(data => recoverProject(scope.key, data, request.signal))
      .then(data => { if (!request.signal.aborted && scope.isCurrent()) setResult(data); })
      .catch(reason => { if (!request.signal.aborted) setError(reason.message); })
      .finally(() => clearTimeout(timeout));
    return () => {
      clearTimeout(timeout);
      request.abort();
    };
  }, [folderId, projectId, attempt, scope, user?.id]);
  if (result?.kind === "legacy") return <CodeIdePage initialProject={result.project} />;
  if (result?.kind === "sb3") return <ProjectEditor scope={scope} mode={result.mode} remote={result} back={back} />;
  return <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background p-6 text-center">
    <p role={error ? "alert" : "status"}>{error || t('Carregando projeto…')}</p>
    {error && <button className="rounded-lg bg-primary px-4 py-2 text-primary-foreground" onClick={() => {
      setError("");
      setAttempt(value => value + 1);
    }}>{t('Tentar novamente')}</button>}
    <Link className="underline" to={back}>{t('Voltar à pasta')}</Link>
  </main>;
}

export default function CodeProjectPage() {
  const { modo, folderId, projectId } = useParams();
  const { user, isLoadingSession, chosenSchool, isTeacher } = useUser();
  if (folderId && projectId) {
    if (isLoadingSession) return <p role="status">{t('Verificando sessão…')}</p>;
    if (!user) return <Navigate replace to="/" />;
    if (isTeacher && !chosenSchool) return <p role="status">{t('Carregando dados da escola ativa...')}</p>;
    const key = JSON.stringify([user.id, chosenSchool?.hub_school_id, folderId, projectId]);
    return <ProjectFromFolder key={key} folderId={folderId} projectId={projectId} />;
  }
  if (modo === "upload" || modo === "palco") return <ProjectEditor key={modo} mode={modo} />;
  return <main style={{ padding: 24 }}>
    <h1>{t('Projetos locais do Code')}</h1>
    <p>{t('Ao trocar de editor pelos botões, o projeto fica em memória nesta aba. Exporte o arquivo para guardá-lo.')}</p>
    <nav style={{ display: "flex", gap: 20 }}>
      <Link to={folder + "/upload"}>{t('Abrir Upload')}</Link>
      <Link to={folder + "/palco"}>{t('Abrir Palco')}</Link>
      <Link to="/dashboard">Dashboard</Link>
    </nav>
  </main>;
}
