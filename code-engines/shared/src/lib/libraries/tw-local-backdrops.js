import {TextEncoder} from '../tw-text-encoder';

/* eslint-disable import/no-unresolved */

import jardimData from '!raw-loader!./backdrops-local/jardim.svg';
import pracaData from '!raw-loader!./backdrops-local/praca.svg';
import escolaData from '!raw-loader!./backdrops-local/escola.svg';


import jardimURL from './backdrops-local/jardim.svg';
import pracaURL from './backdrops-local/praca.svg';
import escolaURL from './backdrops-local/escola.svg';
/* eslint-enable import/no-unresolved */

const encoder = new TextEncoder();

/**
 * Raw asset bytes to preload into storage's builtin (in-memory) asset cache,
 * the same mechanism used for the default project's assets (see storage.js).
 */
const localBackdropAssets = [
    {id: 'ba8397887d6b4344256db341cc144309', assetType: 'ImageVector', dataFormat: 'SVG', data: encoder.encode(jardimData)},
    {id: 'cc9c0237df8c565b56a02de7d7f40108', assetType: 'ImageVector', dataFormat: 'SVG', data: encoder.encode(pracaData)},
    {id: '0a7e6a617096c8c43deea079b4cdcc56', assetType: 'ImageVector', dataFormat: 'SVG', data: encoder.encode(escolaData)}
];

/**
 * Binary (non-text) assets (e.g. JPG/PNG photos) can't go through raw-loader/
 * TextEncoder without corrupting their bytes, so they'd need to be fetched and
 * cached asynchronously instead (see storage.js's cacheLocalBackdropLibrary).
 * Empty for now since there are no bitmap backdrops in the local library.
 */
const localBackdropBinaryAssets = [];

/**
 * Backdrop library entries, in the same shape as backdrops.json, plus a
 * top-level "rawURL" used by the library modal to render the browse
 * thumbnail locally instead of fetching it from assets.scratch.mit.edu
 * (see library.jsx).
 */
const localBackdrops = [
    
    {
        name: 'Jardim',
        tags: ['outdoor', 'nature'],
        rawURL: jardimURL,
        assetId: 'ba8397887d6b4344256db341cc144309',
        bitmapResolution: 1,
        md5ext: 'ba8397887d6b4344256db341cc144309.svg',
        dataFormat: 'svg',
        rotationCenterX: 240,
        rotationCenterY: 175.5
    },
    {
        name: 'Praça',
        tags: ['outdoor'],
        rawURL: pracaURL,
        assetId: 'cc9c0237df8c565b56a02de7d7f40108',
        bitmapResolution: 1,
        md5ext: 'cc9c0237df8c565b56a02de7d7f40108.svg',
        dataFormat: 'svg',
        rotationCenterX: 240,
        rotationCenterY: 178.5
    },
    {
        name: 'Escola',
        tags: ['indoor'],
        rawURL: escolaURL,
        assetId: '0a7e6a617096c8c43deea079b4cdcc56',
        bitmapResolution: 1,
        md5ext: '0a7e6a617096c8c43deea079b4cdcc56.svg',
        dataFormat: 'svg',
        rotationCenterX: 240,
        rotationCenterY: 180
    },
    
];

export {
    localBackdropAssets,
    localBackdropBinaryAssets,
    localBackdrops as default
};
