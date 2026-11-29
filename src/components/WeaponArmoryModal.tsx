import { Check, Lock, Shield, Sparkles, Sword, X } from 'lucide-react';
import { STAGES, WEAPONS } from '../data/rpgData';
import { soundFx } from '../utils/audio';
import { WeaponSvg } from './RpgIcons';

interface WeaponArmoryModalProps {
  unlockedWeaponIds: string[];
  equippedWeaponId: string;
  onEquipWeapon: (weaponId: string) => void;
  onClose: () => void;
}

export function WeaponArmoryModal({
  unlockedWeaponIds,
  equippedWeaponId,
  onEquipWeapon,
  onClose,
}: WeaponArmoryModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="神兵武器庫"
      className="fixed inset-0 z-50 bg-[#0A101B]/85 flex items-center justify-center p-3 sm:p-6"
    >
      <div className="w-full max-w-[980px] max-h-[88vh] rounded-2xl bg-[#152032] border-2 border-amber-400/45 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 bg-[#111926] border-b border-slate-700/80 flex items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <Sword className="w-5 h-5 text-amber-400" />
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[#FFF8E7]">
                神兵武器庫
              </h2>
              <span className="font-num text-sm text-amber-300">
                已解鎖 {unlockedWeaponIds.length}/{WEAPONS.length}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              通過不同年級與類別關卡即可贏得專屬神兵，裝備更強武器可大幅提升攻擊力、暴擊率與護盾。
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="關閉武器庫"
            className="w-10 h-10 rounded-lg bg-[#1E2C42] hover:bg-[#293B57] text-slate-200 flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Weapons Grid */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {WEAPONS.map((weapon) => {
              const isUnlocked = unlockedWeaponIds.includes(weapon.id);
              const isEquipped = equippedWeaponId === weapon.id;
              const unlockStage = weapon.unlockStageId
                ? STAGES.find((s) => s.id === weapon.unlockStageId)
                : null;

              return (
                <div
                  key={weapon.id}
                  className={`rounded-xl border p-4 flex flex-col justify-between gap-3.5 ${
                    isEquipped
                      ? 'bg-[#1D2D45] border-amber-400 shadow-[0_6px_20px_rgba(0,0,0,0.35)]'
                      : isUnlocked
                      ? 'bg-[#182436] border-slate-700 hover:border-amber-400/50'
                      : 'bg-[#111926] border-slate-800/90 opacity-70'
                  }`}
                >
                  <div>
                    <div className="flex items-start gap-3">
                      <div className="w-13 h-13 rounded-xl bg-[#0E1522] border border-slate-700 flex items-center justify-center shrink-0 relative">
                        <WeaponSvg
                          type={weapon.icon}
                          accentColor={isUnlocked ? weapon.accentColor : '#64748B'}
                          className="w-9 h-9"
                        />
                        {!isUnlocked && (
                          <div className="absolute -right-1 -bottom-1 w-5 h-5 rounded-full bg-slate-900 border border-slate-700 flex items-center justify-center">
                            <Lock className="w-3 h-3 text-slate-400" />
                          </div>
                        )}
                      </div>

                      <div className="min-w-0">
                        <div className="text-[11px] text-amber-300/90">
                          {weapon.rarity}神兵
                        </div>
                        <h3 className="font-display text-lg font-bold text-[#FFF8E7] truncate">
                          {weapon.name}
                        </h3>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs font-num text-slate-300">
                          <span>ATK {weapon.atk}</span>
                          <span aria-hidden="true" className="text-slate-600">
                            ·
                          </span>
                          <span className="inline-flex items-center gap-0.5 text-amber-300">
                            <Sparkles className="w-3 h-3" />
                            {Math.round(weapon.critChance * 100)}%
                          </span>
                          {weapon.bonusShield > 0 && (
                            <>
                              <span aria-hidden="true" className="text-slate-600">
                                ·
                              </span>
                              <span className="inline-flex items-center gap-0.5 text-sky-300">
                                <Shield className="w-3 h-3" />
                                {weapon.bonusShield}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <p className="mt-3 text-xs text-slate-300 leading-relaxed">
                      {weapon.description}
                    </p>
                  </div>

                  <div>
                    {isUnlocked ? (
                      <button
                        type="button"
                        disabled={isEquipped}
                        onClick={() => {
                          soundFx.playClick();
                          onEquipWeapon(weapon.id);
                        }}
                        className={`w-full min-h-[40px] rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
                          isEquipped
                            ? 'bg-emerald-700/80 text-emerald-100 border border-emerald-400/50 cursor-default'
                            : 'bg-[#D97706] hover:bg-[#EA8C12] text-[#111926] cursor-pointer'
                        }`}
                      >
                        {isEquipped ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>目前裝備中</span>
                          </>
                        ) : (
                          <span>裝備此武器</span>
                        )}
                      </button>
                    ) : (
                      <div className="text-[11px] text-slate-400 bg-[#0D1420] border border-slate-800 rounded-lg px-3 py-2 text-center">
                        通關「小{unlockStage ? ['一', '二', '三', '四', '五', '六'][unlockStage.grade - 1] : ''} ·{' '}
                        {unlockStage?.name ?? '指定關卡'}」即可獲得
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
