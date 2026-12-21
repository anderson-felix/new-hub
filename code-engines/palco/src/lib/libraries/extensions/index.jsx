import React from 'react';
import {FormattedMessage} from 'react-intl';

import musicIconURL from './music/music.png';
import musicInsetIconURL from './music/music-small.svg';

import penIconURL from './pen/pen.png';
import penInsetIconURL from './pen/pen-small.svg';

import videoSensingIconURL from './videoSensing/video-sensing.png';
import videoSensingInsetIconURL from './videoSensing/video-sensing-small.svg';

import makeymakeyIconURL from './makeymakey/makeymakey.png';
import makeymakeyInsetIconURL from './makeymakey/makeymakey-small.svg';

import mlVisionIconURL from './mlVision/ml-vision-card.png';
import mlVisionInsetIconURL from './mlVision/cerebro.svg';

import piboardIconURL from './piboard/piboard-card.png';
import piboardInsetIconURL from './piboard/piboard-icon.svg';

import esp32IconURL from './esp32/esp32-card.jpg';
import esp32InsetIconURL from './esp32/esp32-icon.png';

export default [
    {
        name: (
            <FormattedMessage
                defaultMessage="Music"
                description="Name for the 'Music' extension"
                id="gui.extension.music.name"
            />
        ),
        extensionId: 'music',
        iconURL: musicIconURL,
        insetIconURL: musicInsetIconURL,
        description: (
            <FormattedMessage
                defaultMessage="Play instruments and drums."
                description="Description for the 'Music' extension"
                id="gui.extension.music.description"
            />
        ),
        tags: ['scratch'],
        featured: true
    },
    {
        name: (
            <FormattedMessage
                defaultMessage="Pen"
                description="Name for the 'Pen' extension"
                id="gui.extension.pen.name"
            />
        ),
        extensionId: 'pen',
        iconURL: penIconURL,
        insetIconURL: penInsetIconURL,
        description: (
            <FormattedMessage
                defaultMessage="Draw with your sprites."
                description="Description for the 'Pen' extension"
                id="gui.extension.pen.description"
            />
        ),
        tags: ['scratch'],
        featured: true
    },
    {
        name: (
            <FormattedMessage
                defaultMessage="Video Sensing"
                description="Name for the 'Video Sensing' extension"
                id="gui.extension.videosensing.name"
            />
        ),
        extensionId: 'videoSensing',
        iconURL: videoSensingIconURL,
        insetIconURL: videoSensingInsetIconURL,
        description: (
            <FormattedMessage
                defaultMessage="Sense motion with the camera."
                description="Description for the 'Video Sensing' extension"
                id="gui.extension.videosensing.description"
            />
        ),
        tags: ['scratch'],
        featured: true
    },
    {
        name: 'Makey Makey',
        extensionId: 'makeymakey',
        collaborator: 'JoyLabz',
        iconURL: makeymakeyIconURL,
        insetIconURL: makeymakeyInsetIconURL,
        description: (
            <FormattedMessage
                defaultMessage="Make anything into a key."
                description="Description for the 'Makey Makey' extension"
                id="gui.extension.makeymakey.description"
            />
        ),
        tags: ['scratch'],
        featured: true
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
                defaultMessage="Classify webcam video with your own trained model."
                description="Description for the 'Vision Lab' extension"
                id="gui.extension.mlvision.description"
            />
        ),
        collaborator: 'PiCode Education',
        tags: ['picode'],
        featured: true
    },
    {
        name: (
            <FormattedMessage
                defaultMessage="PiBoard"
                description="Name for the 'PiBoard' extension"
                id="gui.extension.piboard.name"
            />
        ),
        extensionId: 'piboard',
        iconURL: piboardIconURL,
        insetIconURL: piboardInsetIconURL,
        description: (
            <FormattedMessage
                defaultMessage="Use your board's blocks live on the stage."
                description="Description for the 'PiBoard' extension"
                id="gui.extension.piboard.description"
            />
        ),
        collaborator: 'PiCode Education',
        tags: ['picode'],
        featured: true
    },
    {
        name: (
            <FormattedMessage
                defaultMessage="ESP32"
                description="Name for the 'ESP32' extension"
                id="gui.extension.esp32.name"
            />
        ),
        extensionId: 'esp32',
        iconURL: esp32IconURL,
        insetIconURL: esp32InsetIconURL,
        description: (
            <FormattedMessage
                defaultMessage="Control an ESP32 board running MicroPython."
                description="Description for the 'ESP32' extension"
                id="gui.extension.esp32.description"
            />
        ),
        collaborator: 'PiCode Education',
        tags: ['picode'],
        featured: true
    }
];
