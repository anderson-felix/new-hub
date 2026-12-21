import {TextEncoder} from '../tw-text-encoder';

/* eslint-disable import/no-unresolved */
import tobiCostume1 from '!raw-loader!./sprites-local/tobi-1.svg';
import tobiCostume2 from '!raw-loader!./sprites-local/tobi-2.svg';
import roboCostume1 from '!raw-loader!./sprites-local/robo-1.svg';
import roboCostume2 from '!raw-loader!./sprites-local/robo-2.svg';
import mariaCostume1 from '!raw-loader!./sprites-local/maria-1.svg';
import mariaCostume2 from '!raw-loader!./sprites-local/maria-2.svg';
import joaoCostume1 from '!raw-loader!./sprites-local/joao-1.svg';
import joaoCostume2 from '!raw-loader!./sprites-local/joao-2.svg';

import tobiCostume1URL from './sprites-local/tobi-1.svg';
import tobiCostume2URL from './sprites-local/tobi-2.svg';
import roboCostume1URL from './sprites-local/robo-1.svg';
import roboCostume2URL from './sprites-local/robo-2.svg';
import mariaCostume1URL from './sprites-local/maria-1.svg';
import mariaCostume2URL from './sprites-local/maria-2.svg';
import joaoCostume1URL from './sprites-local/joao-1.svg';
import joaoCostume2URL from './sprites-local/joao-2.svg';
/* eslint-enable import/no-unresolved */

const encoder = new TextEncoder();

/**
 * Raw asset bytes to preload into storage's builtin (in-memory) asset cache,
 * the same mechanism used for the default project's assets. This lets
 * vm.addSprite() resolve these costumes without any network request.
 * @type {Array<{id: string, assetType: string, dataFormat: string, data: Uint8Array}>}
 */
const localSpriteAssets = [
    {id: '4ca4221bb3f10705c81ddfd6c67b4802', assetType: 'ImageVector', dataFormat: 'SVG', data: encoder.encode(tobiCostume1)},
    {id: '70d942804b49080742fe6018848eccd4', assetType: 'ImageVector', dataFormat: 'SVG', data: encoder.encode(tobiCostume2)},
    {id: 'c78d5f742b5925090bc805aeda82f261', assetType: 'ImageVector', dataFormat: 'SVG', data: encoder.encode(roboCostume1)},
    {id: '226611c33e3b9ee48baf7d2a93b4f2e7', assetType: 'ImageVector', dataFormat: 'SVG', data: encoder.encode(roboCostume2)},
    {id: '72414d0288b0e98ee3d0794e5d2fcce2', assetType: 'ImageVector', dataFormat: 'SVG', data: encoder.encode(mariaCostume1)},
    {id: '055b33817515c0456f654658382266af', assetType: 'ImageVector', dataFormat: 'SVG', data: encoder.encode(mariaCostume2)},
    {id: 'c13601cab0da0ea6f58f4db0fcf32154', assetType: 'ImageVector', dataFormat: 'SVG', data: encoder.encode(joaoCostume1)},
    {id: '1c1654da3fdf15762be2e72b3ac1aba5', assetType: 'ImageVector', dataFormat: 'SVG', data: encoder.encode(joaoCostume2)}
];

/**
 * Sprite library entries, in the same shape as sprites.json, plus a top-level
 * "rawURL" used by the library modal to render the browse thumbnail locally
 * instead of fetching it from assets.scratch.mit.edu (see library.jsx).
 */
const localSprites = [
    {
        name: 'Tobi',
        tags: ['animals'],
        isStage: false,
        rawURL: tobiCostume1URL,
        variables: {},
        costumes: [
            {
                assetId: '4ca4221bb3f10705c81ddfd6c67b4802',
                name: 'tobi_costume1',
                bitmapResolution: 1,
                md5ext: '4ca4221bb3f10705c81ddfd6c67b4802.svg',
                dataFormat: 'svg',
                rotationCenterX: 43.06521250187464,
                rotationCenterY: 71.88391633592335
            },
            {
                assetId: '70d942804b49080742fe6018848eccd4',
                name: 'tobi_costume2',
                bitmapResolution: 1,
                md5ext: '70d942804b49080742fe6018848eccd4.svg',
                dataFormat: 'svg',
                rotationCenterX: 53.12688635326626,
                rotationCenterY: 72.14004094148325
            }
        ],
        sounds: [
            {
                assetId: '726b76594a7627c26a4fb39008ba6ba1',
                name: 'tobi_sound',
                dataFormat: 'mp3',
                rate: 48000,
                sampleCount: 100310,
                md5ext: '726b76594a7627c26a4fb39008ba6ba1.mp3'
            }
        ],
        blocks: {}
    },
    {
        name: 'Robô',
        tags: ['robots'],
        isStage: false,
        rawURL: roboCostume1URL,
        variables: {},
        costumes: [
            {
                assetId: 'c78d5f742b5925090bc805aeda82f261',
                name: 'robo-a',
                bitmapResolution: 1,
                md5ext: 'c78d5f742b5925090bc805aeda82f261.svg',
                dataFormat: 'svg',
                rotationCenterX: 75,
                rotationCenterY: 75
            },
            {
                assetId: '226611c33e3b9ee48baf7d2a93b4f2e7',
                name: 'robo-b',
                bitmapResolution: 1,
                md5ext: '226611c33e3b9ee48baf7d2a93b4f2e7.svg',
                dataFormat: 'svg',
                rotationCenterX: 75,
                rotationCenterY: 75
            }
        ],
        sounds: [],
        blocks: {}
    },
    {
        name: 'Maria',
        tags: ['people'],
        isStage: false,
        rawURL: mariaCostume1URL,
        variables: {},
        costumes: [
            {
                assetId: '72414d0288b0e98ee3d0794e5d2fcce2',
                name: 'maria-a',
                bitmapResolution: 1,
                md5ext: '72414d0288b0e98ee3d0794e5d2fcce2.svg',
                dataFormat: 'svg',
                rotationCenterX: 75,
                rotationCenterY: 75
            },
            {
                assetId: '055b33817515c0456f654658382266af',
                name: 'maria-b',
                bitmapResolution: 1,
                md5ext: '055b33817515c0456f654658382266af.svg',
                dataFormat: 'svg',
                rotationCenterX: 75,
                rotationCenterY: 75
            }
        ],
        sounds: [],
        blocks: {}
    },
    {
        name: 'João',
        tags: ['people'],
        isStage: false,
        rawURL: joaoCostume1URL,
        variables: {},
        costumes: [
            {
                assetId: 'c13601cab0da0ea6f58f4db0fcf32154',
                name: 'joao-a',
                bitmapResolution: 1,
                md5ext: 'c13601cab0da0ea6f58f4db0fcf32154.svg',
                dataFormat: 'svg',
                rotationCenterX: 75,
                rotationCenterY: 75
            },
            {
                assetId: '1c1654da3fdf15762be2e72b3ac1aba5',
                name: 'joao-b',
                bitmapResolution: 1,
                md5ext: '1c1654da3fdf15762be2e72b3ac1aba5.svg',
                dataFormat: 'svg',
                rotationCenterX: 75,
                rotationCenterY: 75
            }
        ],
        sounds: [],
        blocks: {}
    }
];

export {
    localSpriteAssets,
    localSprites as default
};
