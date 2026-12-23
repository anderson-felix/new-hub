import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Users, ArrowUpRight, Download, Trash2, Loader2, AlertTriangle } from 'lucide-react';
import { Turma } from './turmasData';
import { getColorByGrade } from '@/_base/utils';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { t } from '@/i18n';

interface Props {
  turmas: Turma[];
  onSelectTurma: (turma: Turma) => void;
  onAddTurma: () => void;
  onExportEvaluations?: () => void;
  isExporting?: boolean;
  onRemoveTurma?: (turma: Turma) => void;
  isRemoving?: boolean;
}

const TurmasList = ({
  turmas,
  onSelectTurma,
  onAddTurma,
  onExportEvaluations,
  isExporting = false,
  onRemoveTurma,
  isRemoving = false,
}: Props) => {
  const [classToRemove, setClassToRemove] = useState<Turma | null>(null);

  const handleConfirmRemove = () => {
    if (classToRemove && onRemoveTurma) {
      onRemoveTurma(classToRemove);
      setClassToRemove(null);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
    >
      {/* Top Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
            <Users className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-foreground tracking-tight">{t('Turmas')}</h1>
            <p className="text-sm text-muted-foreground mt-0.5">{t('Gerencie suas turmas e alunos')}</p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 w-full md:w-auto">
          {onExportEvaluations && (
            <button
              type="button"
              disabled={isExporting || turmas.length === 0}
              onClick={onExportEvaluations}
              aria-label={isExporting ? t('Gerando relatório de avaliações') : t('Exportar Avaliações')}
              className="flex-auto md:flex-initial flex [@media(pointer:coarse)]:min-h-11 items-center justify-center gap-2 whitespace-nowrap px-3 sm:px-4 py-2.5 rounded-xl border border-border/80 bg-card hover:bg-accent/60 text-foreground font-semibold text-sm transition-all shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isExporting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-primary" />
                  <span>{t('Gerando')}<span className="hidden sm:inline"> {t('relatório')}</span>...</span>
                </>
              ) : (
                <>
                  <Download className="w-4 h-4 text-muted-foreground" />
                  <span>{t('Exportar')}<span className="hidden sm:inline"> {t('Avaliações')}</span></span>
                </>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={onAddTurma}
            data-tour="add-turma-btn"
            className="flex-auto md:flex-initial flex [@media(pointer:coarse)]:min-h-11 items-center justify-center gap-2 whitespace-nowrap px-3 sm:px-4 py-2.5 rounded-xl bg-primary text-primary-foreground font-semibold text-sm hover:brightness-105 transition-all shadow-md"
          >
            <Plus className="w-4 h-4" />
            <span>{t('Adicionar Turma')}</span>
          </button>
        </div>
      </div>

      {/* Grid */}
      {turmas.length === 0 ? (
        <div className="glass-card p-6 sm:p-12 text-center rounded-2xl border border-border/60 bg-card/60 space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-muted/60 flex items-center justify-center mx-auto text-muted-foreground">
            <Users className="w-6 h-6" />
          </div>
          <p className="text-base font-semibold text-foreground">{t('Nenhuma turma encontrada')}</p>
          <p className="text-sm text-muted-foreground max-w-sm mx-auto">
            {t('Você ainda não possui turmas vinculadas ao seu painel. Clique em "Adicionar Turma" para começar.')}
          </p>
        </div>
      ) : (
        <div data-tour="turmas-grid" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {turmas.map((turma, i) => {
            const gradeColor = getColorByGrade(turma.grade);
            const cleanCode = turma.code ? turma.code.replace(/^#+/, '') : undefined;

            return (
              <motion.div
                key={turma.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04, duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                whileHover={{ y: -3 }}
                whileTap={{ scale: 0.99 }}
                tabIndex={-1}
                className="group relative w-full overflow-hidden rounded-2xl border border-border/50 bg-card text-left transition-all duration-300 hover:border-border hover:shadow-[0_12px_32px_-16px_rgba(0,0,0,0.18)]"
              >
                {/* Soft accent gradient background */}
                <div
                  className="pointer-events-none absolute inset-0 opacity-60 transition-opacity duration-500 group-hover:opacity-100"
                  style={{
                    background: `radial-gradient(120% 80% at 100% 0%, ${gradeColor}26 0%, ${gradeColor}0d 35%, transparent 65%)`,
                  }}
                />

                {/* Left accent bar */}
                <span
                  className="pointer-events-none absolute left-0 bottom-5 h-12 w-[3px] rounded-r-full opacity-80 transition-all duration-300 group-hover:h-16 group-hover:opacity-100"
                  style={{ backgroundColor: gradeColor }}
                />

                <button
                  type="button"
                  onClick={() => onSelectTurma(turma)}
                  className="relative block w-full rounded-2xl p-5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                >
                  {/* Top: icon + code */}
                  <div className="flex items-start justify-between mb-8">
                    <div
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-transform duration-300 group-hover:scale-110"
                      style={{
                        backgroundColor: `${gradeColor}1a`,
                        boxShadow: `inset 0 0 0 1px ${gradeColor}33`,
                      }}
                    >
                      <Users className="h-[18px] w-[18px]" style={{ color: gradeColor }} strokeWidth={2.2} />
                    </div>
                    {cleanCode && (
                      <span
                        className="inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold tabular-nums backdrop-blur-md"
                        style={{
                          backgroundColor: `${gradeColor}1f`,
                          color: gradeColor,
                          border: `1px solid ${gradeColor}33`,
                        }}
                      >
                        #{cleanCode}
                      </span>
                    )}
                  </div>

                  {/* Name */}
                  <h3 className="text-base font-semibold text-foreground tracking-tight truncate mb-1">
                    {turma.name}
                  </h3>

                  {/* Footer */}
                  <div className="flex items-center justify-between mt-3">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-xs text-muted-foreground tabular-nums">
                        {turma.studentCount} {turma.studentCount === 1 ? t('Aluno') : t('Alunos')}
                      </span>
                      {turma.studentCount > 0 && turma.students?.length > 0 && (
                        <div className="flex -space-x-1.5">
                          {turma.students.slice(0, 3).map((s) => (
                            <div
                              key={s.id}
                              className="flex h-5 w-5 items-center justify-center rounded-full text-[8px] font-bold text-white ring-2 ring-card"
                              style={{ backgroundColor: s.color || gradeColor }}
                            >
                              {s.initials}
                            </div>
                          ))}
                          {turma.studentCount > 3 && (
                            <div className="flex h-5 w-5 items-center justify-center rounded-full bg-muted text-[8px] font-bold text-muted-foreground ring-2 ring-card">
                              +{turma.studentCount - 3}
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    <ArrowUpRight className="h-4 w-4 shrink-0 text-muted-foreground/40 transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-foreground" />
                  </div>
                </button>

                {/* Remove: sempre visível no toque; com mouse, aparece no hover ou no foco */}
                {onRemoveTurma && (
                  <button
                    type="button"
                    title={t('Remover turma')}
                    aria-label={t('Remover {0}', turma.name)}
                    onClick={() => setClassToRemove(turma)}
                    className="absolute right-2 top-10 flex h-11 w-11 items-center justify-center rounded-xl text-muted-foreground/70 transition-all hover:bg-destructive/10 hover:text-destructive focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring [@media(hover:hover)_and_(pointer:fine)]:opacity-0 [@media(hover:hover)_and_(pointer:fine)]:group-hover:opacity-100"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Remove Confirmation Modal */}
      <Dialog open={!!classToRemove} onOpenChange={(open) => !open && setClassToRemove(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-destructive/10 flex items-center justify-center text-destructive shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <DialogTitle>{t('Remover turma')}</DialogTitle>
                <DialogDescription>
                  {classToRemove?.name} (#{classToRemove?.code?.replace(/^#+/, '')})
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
          <div className="py-2 text-sm text-muted-foreground">
            {t('Tem certeza que deseja remover esta turma do seu painel? Você não perderá os dados, mas precisará adicioná-la novamente para acessá-la.')}
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <button
              type="button"
              disabled={isRemoving}
              onClick={() => setClassToRemove(null)}
              className="[@media(pointer:coarse)]:min-h-11 px-4 py-2 rounded-xl text-sm font-semibold text-muted-foreground hover:bg-accent transition-colors"
            >
              {t('Cancelar')}
            </button>
            <button
              type="button"
              disabled={isRemoving}
              onClick={handleConfirmRemove}
              className="flex [@media(pointer:coarse)]:min-h-11 items-center justify-center gap-2 px-4 py-2 rounded-xl bg-destructive text-destructive-foreground text-sm font-bold shadow-sm hover:brightness-105 transition-all"
            >
              {isRemoving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  {t('Removendo...')}
                </>
              ) : (
                t('Sim, remover')
              )}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
};

export default TurmasList;
