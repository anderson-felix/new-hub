import { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Shuffle, ChevronDown, Lock, Coins } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';
import { formatCoin } from '@/_base/utils';
import { useStudentAvatar } from '@/hooks/useStudentAvatar';
import { t } from '@/i18n';

/**
 * DiceBear "Avataaars" — clássico cartoon estilo Bitmoji.
 * Docs: https://www.dicebear.com/styles/avataaars/
 */

interface AvatarConfig {
  seed: string;
  skinColor: string;
  top: string;
  hairColor: string;
  facialHair: string;
  facialHairColor: string;
  facialHairProbability: number;
  eyebrows: string;
  eyes: string;
  mouth: string;
  accessories: string;
  accessoriesProbability: number;
  clothing: string;
  clothesColor: string;
  clothingGraphic: string;
  backgroundColor: string;
}

// Cores em HEX (a API espera hex, não nomes)
const SKIN_COLORS: string[] = [
  'fdd7c4', 'edb98a', 'f8d25c', 'fd9841', 'd08b5b', 'ae5d29', '614335',
];

const HAIR_COLORS: string[] = [
  '2c1b18', '4a312c', '724133', 'a55728', 'c93305',
  'b58143', 'd6b370', 'ecdcbf', 'e8e1e1', 'f59797',
];

const BG_COLORS = ['b6e3f4', 'c0aede', 'd1d4f9', 'ffd5dc', 'ffdfbf', 'transparent'];

const TOP_OPTIONS = [
  { value: 'shortFlat', label: t('Curto Liso') },
  { value: 'shortRound', label: t('Curto Redondo') },
  { value: 'shortCurly', label: t('Curto Cacheado') },
  { value: 'shortWaved', label: t('Curto Ondulado') },
  { value: 'theCaesar', label: 'Caesar' },
  { value: 'theCaesarAndSidePart', label: t('Caesar Lateral') },
  { value: 'frizzle', label: 'Frizzle' },
  { value: 'sides', label: t('Lados') },
  { value: 'shavedSides', label: t('Raspado dos Lados') },
  { value: 'dreads01', label: 'Dreads 1' },
  { value: 'dreads02', label: 'Dreads 2' },
  { value: 'shaggy', label: t('Despojado') },
  { value: 'shaggyMullet', label: 'Mullet' },
  { value: 'bigHair', label: t('Volumoso') },
  { value: 'bob', label: t('Chanel') },
  { value: 'bun', label: t('Coque') },
  { value: 'curly', label: t('Cacheado Longo') },
  { value: 'curvy', label: t('Ondulado Longo') },
  { value: 'dreads', label: t('Dreads Longo') },
  { value: 'fro', label: t('Black Power') },
  { value: 'froBand', label: t('Black Power c/ Faixa') },
  { value: 'frida', label: 'Frida' },
  { value: 'miaWallace', label: 'Mia Wallace' },
  { value: 'straight01', label: t('Liso Longo') },
  { value: 'straight02', label: t('Liso Longo 2') },
  { value: 'straightAndStrand', label: t('Liso c/ Mecha') },
  { value: 'longButNotTooLong', label: t('Médio') },
  { value: 'hat', label: t('Chapéu') },
  { value: 'hijab', label: 'Hijab' },
  { value: 'turban', label: t('Turbante') },
  { value: 'winterHat1', label: t('Gorro 1') },
  { value: 'winterHat02', label: t('Gorro 2') },
  { value: 'winterHat03', label: t('Gorro 3') },
  { value: 'winterHat04', label: t('Gorro 4') },
];

const EYEBROWS_OPTIONS = [
  { value: 'default', label: t('Padrão') },
  { value: 'defaultNatural', label: 'Natural' },
  { value: 'flatNatural', label: t('Reta') },
  { value: 'raisedExcited', label: t('Animada') },
  { value: 'raisedExcitedNatural', label: t('Animada Nat.') },
  { value: 'sadConcerned', label: t('Triste') },
  { value: 'sadConcernedNatural', label: t('Triste Nat.') },
  { value: 'upDown', label: t('Cético') },
  { value: 'upDownNatural', label: t('Cético Nat.') },
  { value: 'angry', label: t('Bravo') },
  { value: 'angryNatural', label: t('Bravo Nat.') },
  { value: 'frownNatural', label: t('Carrancudo') },
  { value: 'unibrowNatural', label: 'Unibrow' },
];

const EYES_OPTIONS = [
  { value: 'default', label: t('Padrão') },
  { value: 'happy', label: t('Feliz') },
  { value: 'wink', label: t('Piscando') },
  { value: 'winkWacky', label: t('Travesso') },
  { value: 'hearts', label: t('Coração') },
  { value: 'squint', label: t('Apertado') },
  { value: 'surprised', label: t('Surpreso') },
  { value: 'side', label: t('De Lado') },
  { value: 'closed', label: t('Fechado') },
  { value: 'cry', label: t('Chorando') },
  { value: 'eyeRoll', label: t('Revirando') },
  { value: 'xDizzy', label: t('Tonto') },
];

const MOUTH_OPTIONS = [
  { value: 'default', label: t('Padrão') },
  { value: 'smile', label: t('Sorriso') },
  { value: 'twinkle', label: t('Brilho') },
  { value: 'tongue', label: t('Língua') },
  { value: 'serious', label: t('Sério') },
  { value: 'sad', label: t('Triste') },
  { value: 'screamOpen', label: t('Gritando') },
  { value: 'eating', label: t('Comendo') },
  { value: 'grimace', label: t('Careta') },
  { value: 'concerned', label: t('Preocupado') },
  { value: 'disbelief', label: t('Descrente') },
  { value: 'vomit', label: t('Vomitando') },
];

const FACIAL_HAIR_OPTIONS = [
  { value: 'beardLight', label: t('Barba Leve') },
  { value: 'beardMedium', label: t('Barba Média') },
  { value: 'beardMajestic', label: t('Barba Cheia') },
  { value: 'moustacheFancy', label: t('Bigode Fancy') },
  { value: 'moustacheMagnum', label: t('Bigode Magnum') },
];

const ACCESSORIES_OPTIONS = [
  { value: 'kurt', label: 'Kurt' },
  { value: 'prescription01', label: t('Grau 1') },
  { value: 'prescription02', label: t('Grau 2') },
  { value: 'round', label: t('Redondo') },
  { value: 'sunglasses', label: t('Escuros') },
  { value: 'wayfarers', label: 'Wayfarers' },
];

const CLOTHING_OPTIONS = [
  { value: 'shirtCrewNeck', label: t('Camiseta') },
  { value: 'shirtScoopNeck', label: t('Decote U') },
  { value: 'shirtVNeck', label: t('Decote V') },
  { value: 'hoodie', label: t('Moletom') },
  { value: 'collarAndSweater', label: t('Suéter c/ Gola') },
  { value: 'graphicShirt', label: t('Camisa Estampa') },
  { value: 'blazerAndShirt', label: t('Blazer + Camisa') },
  { value: 'blazerAndSweater', label: t('Blazer + Suéter') },
  { value: 'overall', label: t('Jardineira') },
];

const CLOTHES_COLORS: string[] = [
  '262e33', '65c9ff', '5199e4', '25557c', 'e6e6e6', '929598', '3c4f5c',
  'b1e2ff', 'a7ffc4', 'ffafb9', 'ffffb1', 'ff488e', 'ff5c5c', 'ffffff',
];

const GRAPHIC_OPTIONS = [
  { value: 'bat', label: t('Morcego') },
  { value: 'cumbia', label: 'Cumbia' },
  { value: 'deer', label: t('Cervo') },
  { value: 'diamond', label: t('Diamante') },
  { value: 'hola', label: 'Hola' },
  { value: 'pizza', label: 'Pizza' },
  { value: 'resist', label: 'Resist' },
  { value: 'skull', label: t('Caveira') },
  { value: 'skullOutline', label: t('Caveira Linha') },
  { value: 'bear', label: t('Urso') },
];

export type AvatarShopCategory =
  | 'top'
  | 'eyes'
  | 'eyebrows'
  | 'mouth'
  | 'accessories'
  | 'facialHair'
  | 'clothing'
  | 'clothingGraphic';

export type ShopItem = {
  category: AvatarShopCategory;
  value: string;
  price: number;
};

export const SHOP_ITEMS: ShopItem[] = [
  { category: 'top', value: 'froBand', price: 120 },
  { category: 'top', value: 'miaWallace', price: 140 },
  { category: 'top', value: 'straightAndStrand', price: 160 },
  { category: 'top', value: 'winterHat04', price: 90 },
  { category: 'eyes', value: 'hearts', price: 75 },
  { category: 'eyes', value: 'winkWacky', price: 80 },
  { category: 'mouth', value: 'vomit', price: 60 },
  { category: 'accessories', value: 'sunglasses', price: 110 },
  { category: 'accessories', value: 'wayfarers', price: 95 },
  { category: 'facialHair', value: 'beardMajestic', price: 130 },
  { category: 'clothing', value: 'blazerAndShirt', price: 150 },
  { category: 'clothing', value: 'graphicShirt', price: 100 },
  { category: 'clothingGraphic', value: 'diamond', price: 85 },
  { category: 'clothingGraphic', value: 'skull', price: 95 },
];

export const itemKey = (category: AvatarShopCategory, value: string) => `${category}:${value}`;

export const getShopItem = (category: AvatarShopCategory, value: string) =>
  SHOP_ITEMS.find((item) => item.category === category && item.value === value);

export const getEquippedPaidItemKeys = (cfg?: Partial<AvatarConfig> | null): string[] => {
  if (!cfg) return [];
  const keys: string[] = [];
  SHOP_ITEMS.forEach((item) => {
    if (cfg[item.category] === item.value) {
      keys.push(itemKey(item.category, item.value));
    }
  });
  return keys;
};

const isUnlocked = (unlockedItems: Set<string>, category: AvatarShopCategory, value: string) => {
  const shopItem = getShopItem(category, value);
  return !shopItem || unlockedItems.has(itemKey(category, value));
};

const unlockedOptions = (
  options: { value: string; label: string }[],
  category: AvatarShopCategory,
  unlockedItems: Set<string>,
) => options.filter((option) => isUnlocked(unlockedItems, category, option.value));

export const DEFAULT_AVATAR: AvatarConfig = {
  seed: 'picode',
  skinColor: 'edb98a',
  top: 'shortFlat',
  hairColor: '724133',
  facialHair: 'beardLight',
  facialHairColor: '724133',
  facialHairProbability: 0,
  eyebrows: 'default',
  eyes: 'happy',
  mouth: 'smile',
  accessories: 'prescription02',
  accessoriesProbability: 0,
  clothing: 'hoodie',
  clothesColor: '5199e4',
  clothingGraphic: 'bear',
  backgroundColor: 'b6e3f4',
};

export const buildAvatarUrl = (cfg: AvatarConfig) => {
  const params = new URLSearchParams();
  params.set('seed', cfg.seed);
  params.set('skinColor', cfg.skinColor);
  params.set('top', cfg.top);
  params.set('hairColor', cfg.hairColor);
  params.set('facialHair', cfg.facialHair);
  params.set('facialHairColor', cfg.facialHairColor ?? cfg.hairColor);
  params.set('facialHairProbability', String(cfg.facialHairProbability));
  params.set('eyebrows', cfg.eyebrows);
  params.set('eyes', cfg.eyes === 'dizzy' ? 'xDizzy' : cfg.eyes);
  params.set('mouth', cfg.mouth);
  params.set('accessories', cfg.accessories);
  params.set('accessoriesProbability', String(cfg.accessoriesProbability));
  params.set('clothing', cfg.clothing);
  params.set('clothesColor', cfg.clothesColor);
  params.set('clothingGraphic', cfg.clothingGraphic);
  if (cfg.backgroundColor !== 'transparent') {
    params.set('backgroundColor', cfg.backgroundColor);
  }
  params.set('radius', '50');
  return `https://api.dicebear.com/9.x/avataaars/svg?${params.toString()}`;
};

interface AvatarPreviewProps {
  config: AvatarConfig;
  className?: string;
}

const AvatarPreview = ({ config, className }: AvatarPreviewProps) => {
  const url = useMemo(() => buildAvatarUrl(config), [config]);
  return (
    <img
      src={url}
      alt="Avatar"
      className={cn('h-full w-full object-cover', className)}
      draggable={false}
    />
  );
};

/* ---------- UI helpers ---------- */

// Zoom & posicionamento das miniaturas — destaca a parte que está mudando.
type FocusArea = 'head' | 'eyes' | 'mouth' | 'body' | 'full';

// Avataaars SVG: cabeça ocupa ~y 15-55%, olhos ~35%, boca ~50%, torso ~65-95%.
// O translate reposiciona o avatar dentro do recorte circular sem afetar o contorno do card.
const FOCUS_STYLE: Record<FocusArea, React.CSSProperties> = {
  // cabeça inteira (cabelo, sobrancelhas, óculos, barba)
  head: { transform: 'translateY(8%) scale(1.85)', transformOrigin: '50% 34%' },
  // olhos
  eyes: { transform: 'translateY(12%) scale(2.35)', transformOrigin: '50% 38%' },
  // boca
  mouth: { transform: 'translateY(-2%) scale(2.35)', transformOrigin: '50% 50%' },
  // torso/roupa
  body: { transform: 'translateY(-10%) scale(1.65)', transformOrigin: '50% 74%' },
  // sem zoom (estampa, fundo, etc.)
  full: {},
};

const FOCUS_BY_KEY: Partial<Record<keyof AvatarConfig, FocusArea>> = {
  top: 'head',
  hairColor: 'head',
  eyebrows: 'head',
  eyes: 'eyes',
  mouth: 'mouth',
  facialHair: 'head',
  accessories: 'eyes',
  clothing: 'body',
  clothesColor: 'body',
  clothingGraphic: 'body',
  skinColor: 'head',
};

interface ThumbnailPickerProps {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (v: string) => void;
  onLockedSelect: (item: ShopItem, label: string) => void;
  baseConfig: AvatarConfig;
  configKey: AvatarShopCategory;
  unlockedItems: Set<string>;
}

const ThumbnailPicker = ({
  label,
  value,
  options,
  onChange,
  onLockedSelect,
  baseConfig,
  configKey,
  unlockedItems,
}: ThumbnailPickerProps) => {
  const [open, setOpen] = useState(false);
  const current = options.find((o) => o.value === value);
  const focus = FOCUS_BY_KEY[configKey] ?? 'full';
  const focusStyle = FOCUS_STYLE[focus];

  const thumbs = useMemo(
    () =>
      options.map((opt) => ({
        ...opt,
        url: buildAvatarUrl({ ...baseConfig, [configKey]: opt.value }),
      })),
    [options, baseConfig, configKey],
  );

  return (
    <div className="rounded-2xl border border-border/60 bg-card/80 px-3 py-2.5">
      <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
        {label}
      </p>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            className="flex w-full items-center justify-between gap-2 rounded-xl bg-background/60 px-3 py-1.5 text-sm font-semibold text-foreground transition-colors hover:bg-muted"
          >
            <span className="truncate">{current?.label ?? '—'}</span>
            <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
          </button>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          sideOffset={8}
          onWheelCapture={(event) => event.stopPropagation()}
          onTouchMoveCapture={(event) => event.stopPropagation()}
          className="z-[60] w-[min(380px,calc(100vw-2rem))] rounded-2xl border-border/40 bg-popover/95 p-3 shadow-2xl backdrop-blur-xl"
        >
          <p className="mb-2 px-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            {label}
          </p>
          <div className="grid max-h-[320px] grid-cols-3 gap-2 overflow-y-auto overscroll-contain p-0.5 pr-1.5 touch-pan-y">
            {thumbs.map((opt) => {
              const active = opt.value === value;
              const shopItem = getShopItem(configKey, opt.value);
              const locked = Boolean(shopItem && !unlockedItems.has(itemKey(configKey, opt.value)));
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    if (locked && shopItem) {
                      onLockedSelect(shopItem, opt.label);
                    } else {
                      onChange(opt.value);
                    }
                  }}
                  className={cn(
                    'group relative flex flex-col items-center gap-1.5 rounded-xl border-2 p-2 transition-all',
                    active
                      ? 'border-primary bg-primary/10'
                      : 'border-transparent hover:bg-muted/60',
                    locked && 'bg-muted/30',
                  )}
                  title={opt.label}
                >
                  <div className="relative h-16 w-16 overflow-hidden rounded-full bg-muted ring-1 ring-border">
                    <img
                      src={opt.url}
                      alt={opt.label}
                      className="h-full w-full object-cover"
                      style={focusStyle}
                      loading="lazy"
                      draggable={false}
                    />
                    {locked && (
                      <div className="absolute inset-0 flex items-center justify-center bg-background/55 backdrop-blur-[1px]">
                        <Lock className="h-4 w-4 text-foreground" />
                      </div>
                    )}
                  </div>
                  <span className="line-clamp-2 min-h-[2.2em] w-full text-center text-[10px] font-medium leading-tight text-foreground">
                    {opt.label}
                  </span>
                  {locked && shopItem && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2 py-0.5 text-[9px] font-bold text-amber-600 dark:text-amber-400">
                      <Coins className="h-2.5 w-2.5" />
                      {formatCoin(shopItem.price)}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
};

interface SwatchPickerProps {
  label: string;
  value: string;
  swatches: { value: string; hex: string }[] | string[];
  onChange: (v: string) => void;
}

const SwatchPicker = ({ label, value, swatches, onChange }: SwatchPickerProps) => {
  const items = swatches.map((s) =>
    typeof s === 'string' ? { value: s, hex: s } : s,
  );
  return (
    <div className="rounded-2xl border border-border/60 bg-card/80 px-3 py-2.5">
      <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
        {label}
      </p>
      <div className="flex flex-wrap gap-1.5">
        {items.map(({ value: v, hex }) => {
          const isTransparent = hex === 'transparent';
          const active = value === v;
          return (
            <button
              key={v}
              type="button"
              onClick={() => onChange(v)}
              aria-label={v}
              className={cn(
                'h-7 w-7 rounded-full ring-offset-2 ring-offset-background transition-all',
                active ? 'ring-2 ring-foreground scale-110' : 'ring-1 ring-border hover:scale-105',
              )}
              style={{
                background: isTransparent
                  ? 'repeating-conic-gradient(#cbd5e1 0% 25%, #ffffff 0% 50%) 50% / 10px 10px'
                  : `#${hex}`,
              }}
            />
          );
        })}
      </div>
    </div>
  );
};

interface ToggleWithVariantProps {
  label: string;
  enabled: boolean;
  onToggle: (v: boolean) => void;
  value: string;
  options: { value: string; label: string }[];
  onChange: (v: string) => void;
  onLockedSelect: (item: ShopItem, label: string) => void;
  baseConfig: AvatarConfig;
  configKey: AvatarShopCategory;
  unlockedItems: Set<string>;
}

const ToggleWithVariant = ({
  label,
  enabled,
  onToggle,
  value,
  options,
  onChange,
  onLockedSelect,
  baseConfig,
  configKey,
  unlockedItems,
}: ToggleWithVariantProps) => {
  return (
    <div className="rounded-2xl border border-border/60 bg-card/80 px-3 py-2.5">
      <div className="flex items-center justify-between">
        <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          {label}
        </p>
        <Switch checked={enabled} onCheckedChange={onToggle} />
      </div>
      {enabled && (
        <div className="mt-2">
          <ThumbnailPicker
            label={label}
            value={value}
            options={options}
            onChange={onChange}
            onLockedSelect={onLockedSelect}
            baseConfig={baseConfig}
            configKey={configKey}
            unlockedItems={unlockedItems}
          />
        </div>
      )}
    </div>
  );
};

/* ---------- Main ---------- */

interface AvatarCustomizerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initial?: AvatarConfig;
  balance: number;
  onBalanceChange: (balance: number) => void;
  onUnlockItem?: (
    itemKeyStr: string,
    newBalance: number,
    updatedConfig: AvatarConfig,
    updatedUnlocked: string[],
  ) => void;
  onConfirm: (config: AvatarConfig) => void;
}

const randomFrom = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];

const AvatarCustomizer = ({
  open,
  onOpenChange,
  initial,
  balance,
  onBalanceChange,
  onUnlockItem,
  onConfirm,
}: AvatarCustomizerProps) => {
  const { unlockedItems: unlockedList, unlockAvatarItem, setAvatar } = useStudentAvatar();
  const [config, setConfig] = useState<AvatarConfig>(initial ?? DEFAULT_AVATAR);
  const [pendingPurchase, setPendingPurchase] = useState<{ item: ShopItem; label: string } | null>(null);

  useEffect(() => {
    if (open && initial) {
      setConfig(initial);
    }
  }, [open, initial]);

  const unlockedItems = useMemo(() => {
    const set = new Set<string>(unlockedList);
    getEquippedPaidItemKeys(initial).forEach((k) => set.add(k));
    return set;
  }, [unlockedList, initial]);

  const update = <K extends keyof AvatarConfig>(key: K, value: AvatarConfig[K]) =>
    setConfig((c) => ({ ...c, [key]: value }));

  const requestPurchase = (item: ShopItem, label: string) => setPendingPurchase({ item, label });

  const confirmPurchase = () => {
    if (!pendingPurchase || balance < pendingPurchase.item.price) return;

    const { item } = pendingPurchase;
    const key = itemKey(item.category, item.value);
    const newBalance = balance - item.price;

    const updatedConfig: AvatarConfig = {
      ...config,
      [item.category]: item.value,
      ...(item.category === 'accessories' ? { accessoriesProbability: 100 } : {}),
      ...(item.category === 'facialHair' ? { facialHairProbability: 100 } : {}),
    };

    const updatedUnlocked = unlockAvatarItem(key);
    setConfig(updatedConfig);
    setAvatar(updatedConfig);
    onBalanceChange(newBalance);
    onUnlockItem?.(key, newBalance, updatedConfig, updatedUnlocked);
    setPendingPurchase(null);
  };

  const randomize = () => {
    const clothing = randomFrom(unlockedOptions(CLOTHING_OPTIONS, 'clothing', unlockedItems)).value;
    setConfig({
      seed: Math.random().toString(36).slice(2, 10),
      skinColor: randomFrom(SKIN_COLORS),
      top: randomFrom(unlockedOptions(TOP_OPTIONS, 'top', unlockedItems)).value,
      hairColor: randomFrom(HAIR_COLORS),
      facialHair: randomFrom(unlockedOptions(FACIAL_HAIR_OPTIONS, 'facialHair', unlockedItems)).value,
      facialHairColor: randomFrom(HAIR_COLORS),
      facialHairProbability: Math.random() > 0.8 ? 100 : 0,
      eyebrows: randomFrom(EYEBROWS_OPTIONS).value,
      eyes: randomFrom(unlockedOptions(EYES_OPTIONS, 'eyes', unlockedItems)).value,
      mouth: randomFrom(unlockedOptions(MOUTH_OPTIONS, 'mouth', unlockedItems)).value,
      accessories: randomFrom(unlockedOptions(ACCESSORIES_OPTIONS, 'accessories', unlockedItems)).value,
      accessoriesProbability: Math.random() > 0.7 ? 100 : 0,
      clothing,
      clothesColor: randomFrom(CLOTHES_COLORS),
      clothingGraphic: randomFrom(unlockedOptions(GRAPHIC_OPTIONS, 'clothingGraphic', unlockedItems)).value,
      backgroundColor: randomFrom(BG_COLORS),
    });
  };

  const pendingHasEnoughBalance = pendingPurchase ? balance >= pendingPurchase.item.price : false;

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="w-[calc(100vw-1.5rem)] max-w-3xl max-h-[90dvh] flex flex-col overflow-hidden rounded-3xl border-border/40 bg-background/95 p-0 backdrop-blur-xl gap-0">
          <DialogTitle className="sr-only">{t('Customizar Avatar')}</DialogTitle>

          {/* Header */}
          <div className="shrink-0 border-b border-border/40 px-4 py-3.5 sm:p-5 pr-11 sm:pr-12 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10">
                <Sparkles className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-foreground truncate">{t('Customizar Avatar')}</p>
                <p className="text-[11px] text-muted-foreground truncate">{t('Estilo Avataaars')}</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/10 border border-amber-500/20 px-2.5 py-1 sm:px-3 sm:py-1.5 text-[11px] sm:text-xs font-bold text-amber-600 dark:text-amber-400">
                <Coins className="h-3.5 w-3.5 shrink-0 text-amber-500" />
                <span className="tabular-nums">{formatCoin(balance)}</span>
              </div>
              <button
                type="button"
                onClick={randomize}
                className="flex h-8 sm:h-9 items-center gap-1.5 rounded-full border border-border bg-card px-2.5 sm:px-3 text-xs font-semibold text-foreground transition-colors hover:bg-muted shrink-0"
              >
                <Shuffle className="h-3.5 w-3.5" />
                <span>{t('Aleatório')}</span>
              </button>
            </div>
          </div>

          {/* Body */}
          <div className="flex-1 min-h-0 flex flex-col md:grid md:grid-cols-[220px,1fr] gap-4 md:gap-6 px-4 sm:px-6 py-4 overflow-hidden">
            {/* Avatar preview */}
            <div className="flex flex-col items-center justify-center shrink-0">
              <AnimatePresence mode="wait">
                <motion.div
                  key={JSON.stringify(config)}
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.2 }}
                  className="relative"
                >
                  <div className="absolute -inset-1 rounded-full bg-gradient-to-tr from-primary via-primary/40 to-amber-400 opacity-60 blur-md md:blur-lg" />
                  <div
                    className="relative h-28 w-28 sm:h-36 sm:w-36 md:h-44 md:w-44 shrink-0 overflow-hidden rounded-full ring-4 ring-background shadow-xl"
                    style={{
                      background:
                        config.backgroundColor === 'transparent'
                          ? 'transparent'
                          : `#${config.backgroundColor}`,
                    }}
                  >
                    <AvatarPreview config={config} />
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Controls */}
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain space-y-3 pr-1 pb-2">
              {/* Cores principais */}
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <SwatchPicker
                  label={t('Cor da pele')}
                  value={config.skinColor}
                  swatches={SKIN_COLORS}
                  onChange={(v) => update('skinColor', v)}
                />
                <SwatchPicker
                  label={t('Cor do cabelo')}
                  value={config.hairColor}
                  swatches={HAIR_COLORS}
                  onChange={(v) => update('hairColor', v)}
                />
              </div>

              {/* Rosto */}
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <ThumbnailPicker
                  label={t('Cabelo / Topo')}
                  value={config.top}
                  options={TOP_OPTIONS}
                  onChange={(v) => update('top', v)}
                  onLockedSelect={requestPurchase}
                  baseConfig={config}
                  configKey="top"
                  unlockedItems={unlockedItems}
                />
                <ThumbnailPicker
                  label={t('Olhos')}
                  value={config.eyes}
                  options={EYES_OPTIONS}
                  onChange={(v) => update('eyes', v)}
                  onLockedSelect={requestPurchase}
                  baseConfig={config}
                  configKey="eyes"
                  unlockedItems={unlockedItems}
                />
                <ThumbnailPicker
                  label={t('Sobrancelhas')}
                  value={config.eyebrows}
                  options={EYEBROWS_OPTIONS}
                  onChange={(v) => update('eyebrows', v)}
                  onLockedSelect={requestPurchase}
                  baseConfig={config}
                  configKey="eyebrows"
                  unlockedItems={unlockedItems}
                />
                <ThumbnailPicker
                  label={t('Boca')}
                  value={config.mouth}
                  options={MOUTH_OPTIONS}
                  onChange={(v) => update('mouth', v)}
                  onLockedSelect={requestPurchase}
                  baseConfig={config}
                  configKey="mouth"
                  unlockedItems={unlockedItems}
                />
              </div>

              {/* Roupa */}
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <ThumbnailPicker
                  label={t('Roupa')}
                  value={config.clothing}
                  options={CLOTHING_OPTIONS}
                  onChange={(v) => update('clothing', v)}
                  onLockedSelect={requestPurchase}
                  baseConfig={config}
                  configKey="clothing"
                  unlockedItems={unlockedItems}
                />
                <SwatchPicker
                  label={t('Cor da roupa')}
                  value={config.clothesColor}
                  swatches={CLOTHES_COLORS}
                  onChange={(v) => update('clothesColor', v)}
                />
              </div>

              {config.clothing === 'graphicShirt' && (
                <ThumbnailPicker
                  label={t('Estampa da camisa')}
                  value={config.clothingGraphic}
                  options={GRAPHIC_OPTIONS}
                  onChange={(v) => update('clothingGraphic', v)}
                  onLockedSelect={requestPurchase}
                  baseConfig={config}
                  configKey="clothingGraphic"
                  unlockedItems={unlockedItems}
                />
              )}

              {/* Toggles */}
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <ToggleWithVariant
                  label={t('Óculos')}
                  enabled={config.accessoriesProbability === 100}
                  onToggle={(v) => update('accessoriesProbability', v ? 100 : 0)}
                  value={config.accessories}
                  options={ACCESSORIES_OPTIONS}
                  onChange={(v) => update('accessories', v)}
                  onLockedSelect={requestPurchase}
                  baseConfig={{ ...config, accessoriesProbability: 100 }}
                  configKey="accessories"
                  unlockedItems={unlockedItems}
                />
                <ToggleWithVariant
                  label={t('Barba / Bigode')}
                  enabled={config.facialHairProbability === 100}
                  onToggle={(v) => update('facialHairProbability', v ? 100 : 0)}
                  value={config.facialHair}
                  options={FACIAL_HAIR_OPTIONS}
                  onChange={(v) => update('facialHair', v)}
                  onLockedSelect={requestPurchase}
                  baseConfig={{ ...config, facialHairProbability: 100 }}
                  configKey="facialHair"
                  unlockedItems={unlockedItems}
                />
              </div>

              {config.facialHairProbability === 100 && (
                <SwatchPicker
                  label={t('Cor da barba')}
                  value={config.facialHairColor}
                  swatches={HAIR_COLORS}
                  onChange={(v) => update('facialHairColor', v)}
                />
              )}

              <SwatchPicker
                label={t('Cor de fundo')}
                value={config.backgroundColor}
                swatches={BG_COLORS}
                onChange={(v) => update('backgroundColor', v)}
              />
            </div>
          </div>

          {/* Footer */}
          <div className="shrink-0 border-t border-border/40 bg-background/95 px-4 py-3.5 sm:p-5 flex items-center justify-end sm:justify-center gap-3">
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="flex-1 sm:flex-initial rounded-full border border-border bg-background px-6 sm:px-8 py-2.5 text-sm font-semibold text-foreground transition-all hover:bg-muted"
            >
              {t('Cancelar')}
            </button>
            <button
              type="button"
              onClick={() => {
                onConfirm(config);
                onOpenChange(false);
              }}
              className="flex-1 sm:flex-initial rounded-full bg-foreground px-6 sm:px-8 py-2.5 text-sm font-semibold text-background transition-all hover:scale-[1.02] hover:opacity-90"
            >
              {t('Confirmar')}
            </button>
          </div>
        </DialogContent>
      </Dialog>

      <AlertDialog open={Boolean(pendingPurchase)} onOpenChange={(isOpen) => !isOpen && setPendingPurchase(null)}>
        <AlertDialogContent className="rounded-3xl border-border/40 bg-background/95 backdrop-blur-xl">
          <AlertDialogHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <AlertDialogTitle>{t('Comprar item?')}</AlertDialogTitle>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/10 border border-amber-500/25 px-3 py-1 text-xs font-bold text-amber-600 dark:text-amber-400">
                <Coins className="h-4 w-4 text-amber-500 shrink-0" />
                <span>{t('Seu saldo:')}</span>
                <span className="tabular-nums">{formatCoin(balance)}</span>
              </div>
            </div>
            <AlertDialogDescription>
              {pendingPurchase
                ? t('Desbloqueie "{0}" por {1} para personalizar seu avatar.', pendingPurchase.label, formatCoin(pendingPurchase.item.price))
                : t('Desbloqueie este item exclusivo para personalizar seu avatar.')}
            </AlertDialogDescription>
          </AlertDialogHeader>

          {pendingPurchase && (() => {
            const cat = pendingPurchase.item.category as keyof AvatarConfig;
            const previewConfig = {
              ...config,
              [cat]: pendingPurchase.item.value,
              ...(cat === 'accessories' ? { accessoriesProbability: 100 } : {}),
              ...(cat === 'facialHair' ? { facialHairProbability: 100 } : {}),
            } as AvatarConfig;
            return (
              <div className="flex items-center gap-4 rounded-2xl border border-border/40 bg-gradient-to-br from-primary/5 via-muted/30 to-amber-500/5 p-4">
                <div className="relative h-28 w-28 sm:h-32 sm:w-32 shrink-0 overflow-hidden rounded-full bg-background ring-2 ring-primary/20 shadow-lg">
                  <AvatarPreview config={previewConfig} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                    {t('Pré-visualização')}
                  </p>
                  <p className="mt-0.5 truncate text-base font-semibold text-foreground">
                    {pendingPurchase.label}
                  </p>
                  <div className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-amber-500/10 px-2.5 py-1 ring-1 ring-amber-500/20">
                    <Coins className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                    <span className="text-sm font-bold text-amber-600 dark:text-amber-400 tabular-nums">
                      {formatCoin(pendingPurchase.item.price)}
                    </span>
                  </div>
                </div>
              </div>
            );
          })()}

          {!pendingHasEnoughBalance && (
            <div className="rounded-2xl border border-destructive/20 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive">
              {t('Saldo insuficiente para desbloquear este item.')}
            </div>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel>{t('Cancelar')}</AlertDialogCancel>
            <AlertDialogAction disabled={!pendingHasEnoughBalance} onClick={confirmPurchase}>
              {t('Desbloquear')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};

export { AvatarPreview };
export type { AvatarConfig };
export default AvatarCustomizer;
