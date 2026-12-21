import localSprites from './tw-local-sprites';

/* eslint-disable import/no-unresolved */
import tobiCostume1URL from './sprites-local/tobi-1.svg';
import tobiCostume2URL from './sprites-local/tobi-2.svg';
import roboCostume1URL from './sprites-local/robo-1.svg';
import roboCostume2URL from './sprites-local/robo-2.svg';
import mariaCostume1URL from './sprites-local/maria-1.svg';
import mariaCostume2URL from './sprites-local/maria-2.svg';
import joaoCostume1URL from './sprites-local/joao-1.svg';
import joaoCostume2URL from './sprites-local/joao-2.svg';
/* eslint-enable import/no-unresolved */

/**
 * Thumbnail por assetId. Os bytes desses mesmos assets já são pré-carregados no
 * cache de storage por tw-local-sprites (localSpriteAssets), então adicionar uma
 * fantasia daqui funciona offline, sem buscar em assets.scratch.mit.edu.
 */
const costumeThumbnails = {
    '4ca4221bb3f10705c81ddfd6c67b4802': tobiCostume1URL,
    '70d942804b49080742fe6018848eccd4': tobiCostume2URL,
    'c78d5f742b5925090bc805aeda82f261': roboCostume1URL,
    '226611c33e3b9ee48baf7d2a93b4f2e7': roboCostume2URL,
    '72414d0288b0e98ee3d0794e5d2fcce2': mariaCostume1URL,
    '055b33817515c0456f654658382266af': mariaCostume2URL,
    'c13601cab0da0ea6f58f4db0fcf32154': joaoCostume1URL,
    '1c1654da3fdf15762be2e72b3ac1aba5': joaoCostume2URL
};

/**
 * Biblioteca de fantasias: todas as fantasias de todos os personagens locais.
 * É derivada de tw-local-sprites para não duplicar assetId/rotationCenter — se
 * um personagem ganhar uma fantasia nova lá, ela aparece aqui automaticamente
 * (basta registrar o thumbnail em costumeThumbnails).
 */
const localCostumes = localSprites.reduce((all, sprite) => all.concat(
    sprite.costumes.map(costume => ({
        name: costume.name,
        assetId: costume.assetId,
        md5ext: costume.md5ext,
        bitmapResolution: costume.bitmapResolution,
        dataFormat: costume.dataFormat,
        rotationCenterX: costume.rotationCenterX,
        rotationCenterY: costume.rotationCenterY,
        tags: sprite.tags,
        rawURL: costumeThumbnails[costume.assetId]
    }))
), []);

export default localCostumes;
