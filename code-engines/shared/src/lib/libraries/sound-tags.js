import messages from './tag-messages.js';

/**
 * Categorias da barra de filtros do modal "Selecione um Som".
 * Use estas constantes no campo `tags` de cada som em `tw-local-sounds.js`
 * para vincular o som ao botão correspondente.
 */
const SOUND_CATEGORIES = {
    ANIMAIS: 'animals', // Botão "Animais"
    EFEITOS: 'effects', // Botão "Efeitos"
    LOOPS: 'loops', // Botão "Loops"
    NOTAS: 'notes', // Botão "Notas"
    PERCUSSAO: 'percussion', // Botão "Percussão"
    ESPACO: 'space', // Botão "Espaço"
    ESPORTES: 'sports', // Botão "Esportes"
    VOZ: 'voice', // Botão "Voz"
    MALUCO: 'wacky' // Botão "Maluco"
};

/**
 * Aceita tanto a chave em inglês ('animals') quanto o nome do botão em
 * português ('animais', 'percussão', etc.) e devolve a tag oficial do filtro.
 */
const SOUND_TAG_ALIASES = {
    animals: SOUND_CATEGORIES.ANIMAIS,
    animais: SOUND_CATEGORIES.ANIMAIS,
    animal: SOUND_CATEGORIES.ANIMAIS,

    effects: SOUND_CATEGORIES.EFEITOS,
    efeitos: SOUND_CATEGORIES.EFEITOS,
    efeito: SOUND_CATEGORIES.EFEITOS,

    loops: SOUND_CATEGORIES.LOOPS,
    loop: SOUND_CATEGORIES.LOOPS,

    notes: SOUND_CATEGORIES.NOTAS,
    notas: SOUND_CATEGORIES.NOTAS,
    nota: SOUND_CATEGORIES.NOTAS,

    percussion: SOUND_CATEGORIES.PERCUSSAO,
    percussao: SOUND_CATEGORIES.PERCUSSAO,
    percussão: SOUND_CATEGORIES.PERCUSSAO,

    space: SOUND_CATEGORIES.ESPACO,
    espaco: SOUND_CATEGORIES.ESPACO,
    espaço: SOUND_CATEGORIES.ESPACO,

    sports: SOUND_CATEGORIES.ESPORTES,
    esportes: SOUND_CATEGORIES.ESPORTES,
    esporte: SOUND_CATEGORIES.ESPORTES,

    voice: SOUND_CATEGORIES.VOZ,
    voz: SOUND_CATEGORIES.VOZ,

    wacky: SOUND_CATEGORIES.MALUCO,
    maluco: SOUND_CATEGORIES.MALUCO
};

const normalizeSoundTag = tag => {
    if (!tag) return '';
    const key = String(tag).trim()
        .toLowerCase();
    return SOUND_TAG_ALIASES[key] || key;
};

const soundTags = [
    {tag: SOUND_CATEGORIES.ANIMAIS, intlLabel: messages.animals},
    {tag: SOUND_CATEGORIES.EFEITOS, intlLabel: messages.effects},
    {tag: SOUND_CATEGORIES.LOOPS, intlLabel: messages.loops},
    {tag: SOUND_CATEGORIES.NOTAS, intlLabel: messages.notes},
    {tag: SOUND_CATEGORIES.PERCUSSAO, intlLabel: messages.percussion},
    {tag: SOUND_CATEGORIES.ESPACO, intlLabel: messages.space},
    {tag: SOUND_CATEGORIES.ESPORTES, intlLabel: messages.sports},
    {tag: SOUND_CATEGORIES.VOZ, intlLabel: messages.voice},
    {tag: SOUND_CATEGORIES.MALUCO, intlLabel: messages.wacky}
];

export {
    SOUND_CATEGORIES,
    normalizeSoundTag,
    soundTags as default
};
