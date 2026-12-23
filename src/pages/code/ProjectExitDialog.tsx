import {
  AlertDialog, AlertDialogContent, AlertDialogDescription, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { t } from '@/i18n';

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
          <AlertDialogTitle>{t('Alterações não salvas')}</AlertDialogTitle>
          <AlertDialogDescription>
            {onSave ? t('Salve o projeto no hub ou exporte uma cópia antes de sair.')
              : replacing ? t('Abrir o outro arquivo vai substituir as alterações atuais. Exporte uma cópia para guardá-las.')
              : t('Exporte uma cópia para guardar as alterações. Elas não serão gravadas no hub.')}
          </AlertDialogDescription>
        </AlertDialogHeader>
        {error && <p className="text-sm text-destructive" role="alert">{error}</p>}
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="outline" disabled={saving} onClick={onStay}>{t('Continuar editando')}</Button>
          <Button variant="ghost" className="text-destructive" disabled={saving} onClick={onDiscard}>
            {replacing ? t('Descartar e abrir') : t('Sair sem salvar')}
          </Button>
          <Button variant={onSave ? "outline" : "default"} disabled={saving} onClick={onExport}>
            {replacing ? t('Exportar e abrir') : t('Exportar e sair')}
          </Button>
          {onSave && <Button disabled={saving} onClick={onSave}>{t('Salvar e sair')}</Button>}
        </div>
        {saving && <p role="status" className="text-sm">{t('Aguarde a conclusão da operação…')}</p>}
      </AlertDialogContent>
    </AlertDialog>
  );
}
