import {
  AlertDialog, AlertDialogContent, AlertDialogDescription, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

type Props = {
  replacing: boolean;
  saving: boolean;
  error: string;
  onStay(): void;
  onDiscard(): void;
  onExport(): void;
  onSave?: () => void;
};

export function ProjectExitDialog({ replacing, saving, error, onStay, onDiscard, onExport, onSave }: Props) {
  return (
    <AlertDialog open onOpenChange={open => { if (!open && !saving) onStay(); }}>
      <AlertDialogContent className="sm:max-w-xl" onEscapeKeyDown={event => {
        if (saving) event.preventDefault();
      }}>
        <AlertDialogHeader>
          <AlertDialogTitle>Alterações não salvas</AlertDialogTitle>
          <AlertDialogDescription>
            {onSave ? "Salve o projeto no hub ou exporte uma cópia antes de sair."
              : replacing ? "Abrir o outro arquivo vai substituir as alterações atuais. Exporte uma cópia para guardá-las."
              : "Exporte uma cópia para guardar as alterações. Elas não serão gravadas no hub."}
          </AlertDialogDescription>
        </AlertDialogHeader>
        {error && <p className="text-sm text-destructive" role="alert">{error}</p>}
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="outline" disabled={saving} onClick={onStay}>Continuar editando</Button>
          <Button variant="ghost" className="text-destructive" disabled={saving} onClick={onDiscard}>
            {replacing ? "Descartar e abrir" : "Sair sem salvar"}
          </Button>
          <Button variant={onSave ? "outline" : "default"} disabled={saving} onClick={onExport}>
            {replacing ? "Exportar e abrir" : "Exportar e sair"}
          </Button>
          {onSave && <Button disabled={saving} onClick={onSave}>Salvar e sair</Button>}
        </div>
        {saving && <p role="status" className="text-sm">Aguarde a conclusão da operação…</p>}
      </AlertDialogContent>
    </AlertDialog>
  );
}
