import React from 'react';
import {FormattedMessage} from 'react-intl';

import artbotIconURL from './artbot/artbot-card.jpeg';
import artbotInsetIconURL from './artbot/artbot-icon.svg';

import mlVisionIconURL from './mlVision/ml-vision-card.png';
import mlVisionInsetIconURL from './mlVision/cerebro.svg';

/*
 * Biblioteca de extensões do Upload Mode.
 *
 * As extensões do Scratch que mexem com palco e atores (Música, Caneta,
 * Detecção de Vídeo, Makey Makey) ficaram de fora: aqui o projeto vira código
 * que roda sozinho na placa, sem palco pra desenhar nem ator pra tocar som.
 * Os arquivos de ícone continuam em ./music, ./pen, ./videoSensing e
 * ./makeymakey, então voltar qualquer uma é só reescrever a entrada dela.
 */
export default [
    {
        name: 'Artbot',
        extensionId: 'artbot',
        iconURL: artbotIconURL,
        insetIconURL: artbotInsetIconURL,
        description: (
            <FormattedMessage
                defaultMessage="Controle o robô Artbot."
                description="Description for the 'Artbot' extension"
                id="gui.extension.artbot.description"
            />
        ),
        collaborator: 'PiCode Education',
        tags: ['picode'],
        featured: true,
        // O Artbot é traduzido em cima da Otto.h, que é C++/Arduino (ver
        // lib/cpp-generator/artbot.js). Com o ESP32 escolhido ele não aparece
        // na biblioteca: seria oferecer blocos que não têm como virar código
        // pra aquela placa. Ver containers/extension-library.jsx.
        supportedFamilies: ['avr']
    },
    {
        name: (
            <FormattedMessage
                defaultMessage="Vision Lab"
                description="Name for the 'Vision Lab' extension"
                id="gui.extension.mlvision.name"
            />
        ),
        extensionId: 'mlVision',
        iconURL: mlVisionIconURL,
        insetIconURL: mlVisionInsetIconURL,
        description: (
            <FormattedMessage
                defaultMessage="Classify the camera video with your own trained model."
                description="Description for the 'Vision Lab' extension"
                id="gui.extension.mlvision.description"
            />
        ),
        collaborator: 'PiCode Education',
        tags: ['picode'],
        featured: true
        // Sem `supportedFamilies`: o reconhecimento roda no computador (câmera
        // + modelo), não na placa, então serve com qualquer uma.
    }
];
