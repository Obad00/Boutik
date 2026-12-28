import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { Card } from '../ui/Card';

export function CashSummaryCard({ balance, cashIn, cashOut }: { balance: number; cashIn: number; cashOut: number }) {
  return (
    <Card raised className="bg-[var(--color-primary)]! border-transparent text-white">
      <p className="text-white/90 text-sm font-medium mb-1">Solde de caisse aujourd'hui</p>
      <p className="font-display font-extrabold text-4xl font-mono-num mb-5">
        {balance.toLocaleString('fr-FR')} <span className="text-lg font-semibold opacity-85">FCFA</span>
      </p>
      <div className="flex gap-3">
        <div className="flex-1 bg-white/10 rounded-2xl p-3.5 flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center shrink-0">
            <ArrowUpRight size={16} className="text-white" />
          </div>
          <div className="min-w-0">
            <p className="text-xs text-white/85">Entrées</p>
            <p className="font-mono-num font-semibold text-sm truncate">{cashIn.toLocaleString('fr-FR')}</p>
          </div>
        </div>
        <div className="flex-1 bg-white/10 rounded-2xl p-3.5 flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center shrink-0">
            <ArrowDownRight size={16} className="text-white" />
          </div>
          <div className="min-w-0">
            <p className="text-xs text-white/85">Sorties</p>
            <p className="font-mono-num font-semibold text-sm truncate">{cashOut.toLocaleString('fr-FR')}</p>
          </div>
        </div>
      </div>
    </Card>
  );
}
