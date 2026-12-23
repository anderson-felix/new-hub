import { useEffect, useRef, useState } from "react";
import { Link, useBlocker, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ProjectExitDialog } from "./ProjectExitDialog";
import { createProjectWriter } from "./projectFile";
import { connectMobile } from "./mobileCode";
import type { EngineMode as Mode } from "./readProject";
import {
  clearInterruptedDraft, keepInterruptedDraft, type ProjectScope, type RemoteProject,
} from "./projectSession";
import { t } from '@/i18n';

type Session = { exportProject(): Promise<Blob>; markSaved(): void; dispose(): void };
type Mobile = NonNullable<ReturnType<typeof connectMobile>>;
type EngineEvents = {
  onChange(): void;
  onReady(): void;
  onError(message: string): void;
  onBoardBusy(busy: boolean): void;
  onNativeUpload?: Mobile["upload"];
  onNativeExport?(): void;
};
type Engine = { mount(node: HTMLElement, bytes: ArrayBuffer, events: EngineEvents): Session };
const titles = { upload: "Upload", palco: t('Palco') };
const folder = "/experimentos/code";
const drafts = new Map<Mode, Blob>();
const engines = new Map<Mode, Promise<Engine>>();

function loadEngine(mode: Mode) {
  const existing = engines.get(mode);
  if (existing) return existing;
  const loading = new Promise<Engine>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = `/code-engines/${mode}/editor.js`;
    script.onload = () => {
      const engine = (window as Window & Partial<Record<`PicodeEngine_${Mode}`, Engine>>)[`PicodeEngine_${mode}`];
      if (engine) resolve(engine);
      else reject(new Error(t('O pacote carregado não registrou o editor.')));
    };
    script.onerror = () => reject(new Error(t('Falha ao carregar o pacote do editor.')));
    document.head.append(script);
  }).catch((error: unknown) => {
    engines.delete(mode);
    throw error;
  });
  engines.set(mode, loading);
  return loading;
}

async function example(mode: Mode) {
  const response = await fetch(`/code-engines/${mode}/exemplo.sb3`);
  if (!response.ok) throw new Error(t('A amostra do editor está indisponível.'));
  return response.arrayBuffer();
}

type Props = { mode: Mode; remote?: RemoteProject; scope?: ProjectScope; back?: string };
type Transfer = "save" | "export" | "draft";

function serialize(editor: Session, signal: AbortSignal) {
  return new Promise<Blob>((resolve, reject) => {
    if (signal.aborted) return reject(new Error());
    signal.addEventListener("abort", () => reject(new Error()), { once: true });
    editor.exportProject().then(resolve, reject);
  });
}

function download(file: Blob, name: string) {
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = name + ".sb3";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function ProjectEditor({ mode, remote, scope, back = folder }: Props) {
  const navigate = useNavigate();
  const node = useRef<HTMLDivElement>(null);
  const session = useRef<Session | null>(null);
  const mobile = useRef<Mobile | null>(null);
  const [connection, setConnection] = useState("");
  const [project, setProject] = useState<Blob | undefined>(() => remote ? undefined : drafts.get(mode));
  const [incoming, setIncoming] = useState<File>();
  const [ready, setReady] = useState(false);
  const [revision, setRevision] = useState(remote?.writableRevision);
  const [writer] = useState(() => remote && scope ? createProjectWriter(remote.id, scope.isCurrent) : undefined);
  const [dirty, setDirty] = useState(!!remote?.recovered);
  const [boardBusy, setBoardBusy] = useState(false);
  const [transfer, setTransfer] = useState<Transfer>();
  const [leaving, setLeaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const busy = !!transfer || boardBusy;
  const writable = revision !== undefined;
  const other = mode === "upload" ? "palco" : "upload";

  // Navigation and VM callbacks may run before React commits the next render.
  const edits = useRef({ version: 0, clean: remote?.recovered ? -1 : 0, revision });
  const board = useRef(false);
  const request = useRef<AbortController | null>(null);
  const needsProtection = () => edits.current.version !== edits.current.clean || board.current || !!request.current;
  const blocker = useBlocker(({ currentLocation, nextLocation }) =>
    currentLocation.pathname !== nextLocation.pathname && (!scope || scope.isCurrent()) && needsProtection());
  const confirming = (blocker.state === "blocked" || !!incoming) && (leaving || (dirty && !busy));
  const onMobileBack = useRef<() => void>(() => {});
  const onMobileExport = useRef<() => void>(() => {});
  useEffect(() => {
    onMobileExport.current = () => { if (!confirming) void run("export"); };
    onMobileBack.current = () => {
      if (board.current || request.current) return;
      if (confirming) stay();
      else navigate(back, { replace: true });
    };
  });

  // A Back gesture during a transfer must not become a delayed exit.
  useEffect(() => {
    if (blocker.state === "blocked" && !leaving && (busy || !dirty)) blocker.reset();
  }, [blocker, busy, dirty, leaving]);

  useEffect(() => {
    if (node.current) node.current.inert = !!transfer || confirming;
  }, [transfer, confirming]);

  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (!needsProtection()) return;
      event.preventDefault();
      event.returnValue = true;
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);

  useEffect(() => {
    let active = true;
    const container = node.current!;
    const edit = edits.current;
    board.current = false;
    setBoardBusy(false);
    setReady(false);
    setError("");
    setNotice("");
    const app = connectMobile({
      back: () => onMobileBack.current(),
      status: setConnection,
      current: () => active && (!scope || scope.isCurrent()),
    });
    mobile.current = app;
    const pendingBytes = remote ? remote.bytes : project?.arrayBuffer() ?? example(mode);
    Promise.all([loadEngine(mode), pendingBytes])
      .then(([engine, bytes]) => {
        if (!active) return;
        session.current = engine.mount(container, bytes, {
          onNativeUpload: app?.upload,
          onNativeExport: app ? () => onMobileExport.current() : undefined,
          onReady: () => active && setReady(true),
          onChange() {
            if (!active) return;
            edit.version++;
            setDirty(true);
            setNotice("");
          },
          onBoardBusy(value) {
            if (!active) return;
            board.current = value;
            setBoardBusy(value);
          },
          onError(message) {
            if (!active) return;
            setReady(false);
            setError(remote ? t('O editor não conseguiu abrir o .sb3. Verifique o modo e as extensões do projeto.') : message);
          },
        });
      })
      .catch(() => active && setError(t('Não foi possível iniciar o editor.')));
    return () => {
      active = false;
      request.current?.abort();
      app?.dispose();
      mobile.current = null;
      if (scope && !scope.isCurrent() && session.current && edit.version !== edit.clean) {
        // VM serialization must start before dispose clears the targets.
        try {
          keepInterruptedDraft(scope.key, mode, edit.revision, session.current.exportProject());
        } catch { /* Never prevent disposal when the account changes. */ }
      }
      session.current?.dispose();
      session.current = null;
    };
  }, [mode, project, remote, scope]);

  function markClean() {
    edits.current.clean = edits.current.version;
    setDirty(false);
    if (scope) clearInterruptedDraft(scope.key);
    session.current?.markSaved();
  }

  function stay() {
    setIncoming(undefined);
    if (blocker.state === "blocked") blocker.reset();
  }

  function leave() {
    if (board.current || request.current) return;
    if (scope) clearInterruptedDraft(scope.key);
    if (incoming) {
      if (blocker.state === "blocked") blocker.reset();
      edits.current.clean = edits.current.version;
      setDirty(false);
      setProject(incoming);
      setIncoming(undefined);
    } else if (blocker.state === "blocked") blocker.proceed();
  }

  async function run(action: Transfer, exit = false, destination?: string) {
    const editor = session.current;
    if (!editor || !ready || request.current || board.current || (scope && !scope.isCurrent())) return;
    const controller = new AbortController();
    request.current = controller;
    const timeout = window.setTimeout(() => controller.abort(), action === "export" && mobile.current ? 180000 : 90000);
    const valid = () => session.current === editor && !controller.signal.aborted && (!scope || scope.isCurrent());
    const change = edits.current.version;
    setTransfer(action);
    setLeaving(exit);
    setError("");
    setNotice("");
    try {
      let committed = change;
      if (action === "save") {
        if (!writer || revision === undefined) return;
        const result = await writer(revision, change, () => serialize(editor, controller.signal), controller.signal);
        if (!valid()) return;
        committed = result.change;
        edits.current.revision = result.revision;
        setRevision(result.revision);
        setNotice(t('Revisão {0} salva', result.revision));
      } else {
        const file = await serialize(editor, controller.signal);
        if (!valid()) return;
        if (!remote) drafts.set(mode, file);
        if (action === "export") {
          if (mobile.current) await mobile.current.save(file, remote?.name || mode, controller.signal);
          else download(file, remote?.name || mode);
          if (!valid()) return;
          setNotice(t('Cópia exportada'));
        }
      }
      if (committed !== edits.current.version || board.current) {
        setError(t('Há mudanças posteriores à cópia. Guarde as alterações antes de sair.'));
        return;
      }
      // Exporting a writable project never confirms the remote revision.
      if (action === "save" || !writable) markClean();
      request.current = null;
      if (exit) leave();
      else if (destination) navigate(destination);
    } catch (reason) {
      if (session.current !== editor) return;
      setError(controller.signal.aborted ? t('O tempo da operação se esgotou. Tente novamente.') :
        (action === "save" || mobile.current) && reason instanceof Error ? reason.message : t('Falha ao exportar o arquivo.'));
    } finally {
      clearTimeout(timeout);
      if (request.current === controller) request.current = null;
      if (session.current === editor) {
        setTransfer(undefined);
        setLeaving(false);
      }
    }
  }

  // Capture before the standalone editor's document handler and the browser's Save Page.
  useEffect(() => {
    const shortcut = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.altKey || event.key.toLowerCase() !== "s") return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (!event.repeat && !confirming) void run(writable ? "save" : "export");
    };
    window.addEventListener("keydown", shortcut, true);
    return () => window.removeEventListener("keydown", shortcut, true);
  });

  const disabled = !ready || busy;
  const status = boardBusy ? t('Operação com a placa em andamento…') :
    transfer ? (transfer === "save" ? t('Salvando projeto…') : t('Preparando arquivo…')) :
    error || (!ready ? t('Abrindo projeto…') : dirty ? t('Alterações não salvas') : notice || t('Projeto aberto'));

  return <main className="flex h-dvh flex-col">
    <nav aria-label={t('Projeto do Code')} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b bg-background px-4 py-2 text-sm">
      <strong className="max-w-xs truncate">{remote ? `${remote.name} · ${titles[mode]}` : titles[mode]}</strong>
      {remote ? <span className="text-muted-foreground">
        {remote.exportOnlyDraft ? t('Salvamento no hub indisponível. Exporte o .sb3 para guardar suas alterações.') :
          !writable ? t('Somente leitura') : revision === 0 ? t('Primeiro salvamento pendente') : t('Revisão {0}', revision)}
      </span> :
      <label>{t('Abrir .sb3')} <input type="file" accept=".sb3" disabled={busy || (!ready && !error)} onChange={event => {
        const file = event.currentTarget.files?.[0];
        if (file) {
          if (dirty) setIncoming(file);
          else setProject(file);
        }
        event.currentTarget.value = "";
      }} /></label>}
      {remote?.recovered && dirty && <span>{t('Rascunho recuperado nesta aba.')}</span>}
      {connection && <span className="text-xs text-muted-foreground" aria-live="polite">
        {mode === "upload" ? connection : t('Palco no aplicativo · sem controle USB')}
      </span>}
      <span role="status" className={error ? "text-destructive" : dirty ? "font-medium" : "text-muted-foreground"}>
        {confirming && error ? t('Alterações não salvas') : status}
      </span>
      <div className="ml-auto flex flex-wrap items-center gap-3">
        {writable && <Button disabled={disabled} onClick={() => run("save")}>{t('Salvar projeto')}</Button>}
        <Button variant="outline" disabled={disabled} onClick={() => run("export")}>{t('Exportar .sb3')}</Button>
        {!remote && <button disabled={disabled} onClick={() => run("draft", false, `${folder}/${other}`)}>{t('Ir para')} {titles[other]}</button>}
        {!remote && ready ? <button disabled={busy} onClick={() => run("draft", false, folder)}>{t('Voltar à pasta')}</button>
          : busy ? <button disabled>{t('Voltar à pasta')}</button> : <Link className="underline" to={back}>{t('Voltar à pasta')}</Link>}
      </div>
    </nav>
    <div ref={node} style={{ position: "relative", flex: 1, minHeight: 0, overflow: "hidden", isolation: "isolate" }} />
    {confirming && <ProjectExitDialog replacing={!!incoming} saving={busy} error={error} onStay={stay} onDiscard={leave}
      onExport={() => run("export", true)} onSave={writable ? () => run("save", true) : undefined} />}
  </main>;
}
