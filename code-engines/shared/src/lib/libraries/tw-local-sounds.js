import md5 from 'js-md5';
import {SOUND_CATEGORIES, normalizeSoundTag} from './sound-tags';

/* eslint-disable import/no-unresolved */
import tobiSoundData from '!arraybuffer-loader!./sounds-local/tobi-sound.mp3';
// Para adicionar novos sons na biblioteca:
// 1. Coloque o arquivo (.mp3 ou .wav) na pasta ./sounds-local/
// 2. Importe acima com !arraybuffer-loader!, por exemplo:
//    import meuSomData from '!arraybuffer-loader!./sounds-local/meu-som.mp3';
// 3. Adicione uma entrada na lista SOUNDS abaixo vinculando às categorias
//    dos botões do topo (SOUND_CATEGORIES).
/* eslint-enable import/no-unresolved */

/**
 * Botões de filtro disponíveis no topo do modal "Selecione um Som"
 * (definidos em ./sound-tags.js):
 *
 * - SOUND_CATEGORIES.ANIMAIS   ("Animais"   / 'animais'   / 'animals')
 * - SOUND_CATEGORIES.EFEITOS   ("Efeitos"   / 'efeitos'   / 'effects')
 * - SOUND_CATEGORIES.LOOPS     ("Loops"     / 'loops')
 * - SOUND_CATEGORIES.NOTAS     ("Notas"     / 'notas'     / 'notes')
 * - SOUND_CATEGORIES.PERCUSSAO ("Percussão" / 'percussao' / 'percussion')
 * - SOUND_CATEGORIES.ESPACO    ("Espaço"    / 'espaco'    / 'space')
 * - SOUND_CATEGORIES.ESPORTES  ("Esportes"  / 'esportes'  / 'sports')
 * - SOUND_CATEGORIES.VOZ       ("Voz"       / 'voz'       / 'voice')
 * - SOUND_CATEGORIES.MALUCO    ("Maluco"    / 'maluco'    / 'wacky')
 *
 * Um som pode ter uma ou mais tags (ex.: [SOUND_CATEGORIES.ANIMAIS, SOUND_CATEGORIES.EFEITOS]).
 * Também funciona escrever em português ('animais', 'percussão', etc.) ou inglês ('animals').
 * Todos os sons aparecem automaticamente na aba "Tudo".
 */
const SOUNDS = [
    // --- Animais ---
    {
        name: 'tobi_sound',
        data: tobiSoundData,
        format: 'mp3',
        tags: [SOUND_CATEGORIES.ANIMAIS],
        rate: 48000,
        sampleCount: 100310
    }

    // --- Efeitos ---
    // {
    //     name: 'Meu Efeito',
    //     data: meuSomData,
    //     format: 'mp3',
    //     tags: [SOUND_CATEGORIES.EFEITOS]
    // },

    // --- Loops ---
    // {
    //     name: 'Meu Loop',
    //     data: meuLoopData,
    //     format: 'mp3',
    //     tags: [SOUND_CATEGORIES.LOOPS]
    // },

    // --- Notas ---
    // {
    //     name: 'Minha Nota',
    //     data: minhaNotaData,
    //     format: 'wav',
    //     tags: [SOUND_CATEGORIES.NOTAS]
    // },

    // --- Percussão ---
    // {
    //     name: 'Minha Percussão',
    //     data: minhaPercussaoData,
    //     format: 'wav',
    //     tags: [SOUND_CATEGORIES.PERCUSSAO]
    // },

    // --- Espaço ---
    // {
    //     name: 'Som Espacial',
    //     data: meuSomEspacoData,
    //     format: 'mp3',
    //     tags: [SOUND_CATEGORIES.ESPACO]
    // },

    // --- Esportes ---
    // {
    //     name: 'Apito',
    //     data: meuApitoData,
    //     format: 'mp3',
    //     tags: [SOUND_CATEGORIES.ESPORTES]
    // },

    // --- Voz ---
    // {
    //     name: 'Fala',
    //     data: minhaVozData,
    //     format: 'mp3',
    //     tags: [SOUND_CATEGORIES.VOZ]
    // },

    // --- Maluco ---
    // {
    //     name: 'Som Maluco',
    //     data: meuSomMalucoData,
    //     format: 'mp3',
    //     tags: [SOUND_CATEGORIES.MALUCO]
    // }
];

const localSoundAssets = [];
const localSounds = [];

SOUNDS.forEach(sound => {
    const bytes = new Uint8Array(sound.data);
    const format = (sound.format || 'mp3').toLowerCase();
    const assetId = sound.assetId || md5(bytes);
    const md5ext = `${assetId}.${format}`;
    const tags = (sound.tags || [])
        .map(normalizeSoundTag)
        .filter(Boolean);

    localSoundAssets.push({
        id: assetId,
        assetType: 'Sound',
        dataFormat: format.toUpperCase(),
        data: bytes
    });

    localSounds.push({
        name: sound.name,
        tags: tags,
        assetId: assetId,
        dataFormat: format,
        format: format,
        md5ext: md5ext,
        rate: sound.rate || 44100,
        sampleCount: sound.sampleCount || 0
    });
});

export {
    SOUND_CATEGORIES,
    localSoundAssets,
    localSounds as default
};
