/**
 * Extensão Artbot — extensão separada, não auto-carregada.
 * O usuário precisa clicar em "Adicionar Extensão" para ativá-la.
 *
 * Blocos: artbot_move, artbot_turn, artbot_action, artbot_dance,
 *         artbot_sing, artbot_home, artbot_is_obstacle
 */

import formatMessage from 'format-message';
import BlockType from 'scratch-vm/src/extension-support/block-type';
import ArgumentType from 'scratch-vm/src/extension-support/argument-type';
// Mesmo desenho que a biblioteca de extensões usa no cartão (ver
// lib/libraries/extensions/index.jsx): sem isto a categoria aparecia com um
// círculo vazio na paleta.
import artbotIconURI from '../libraries/extensions/artbot/artbot-icon.svg';
import uiText from '../ui-text';

const EXTENSION_ID = 'artbot';
const ARTBOT_COLOR = '#bababa';

class ArtbotExtension {
    constructor (runtime) {
        this.runtime = runtime;
    }

    getInfo () {
        return {
            id: EXTENSION_ID,
            name: 'Artbot',
            blockIconURI: artbotIconURI,
            menuIconURI: artbotIconURI,
            color1: ARTBOT_COLOR,
            color2: '#9E9E9E',
            color3: '#757575',
            blocks: [
                {
                    opcode: 'artbot_move',
                    blockType: BlockType.COMMAND,
                    text: formatMessage({
                        id: 'artbot.move',
                        default: 'andar para [DIR] por [STEPS] passos'
                    }),
                    arguments: {
                        DIR: {
                            type: ArgumentType.STRING,
                            menu: 'moveDir',
                            defaultValue: 'FORWARD'
                        },
                        STEPS: {
                            type: ArgumentType.NUMBER,
                            defaultValue: 10
                        }
                    }
                },
                {
                    opcode: 'artbot_turn',
                    blockType: BlockType.COMMAND,
                    text: formatMessage({
                        id: 'artbot.turn',
                        default: 'virar para [DIR] por [STEPS] passos'
                    }),
                    arguments: {
                        DIR: {
                            type: ArgumentType.STRING,
                            menu: 'turnDir',
                            defaultValue: 'LEFT'
                        },
                        STEPS: {
                            type: ArgumentType.NUMBER,
                            defaultValue: 10
                        }
                    }
                },
                {
                    opcode: 'artbot_action',
                    blockType: BlockType.COMMAND,
                    text: '[ACTION]',
                    arguments: {
                        ACTION: {
                            type: ArgumentType.STRING,
                            menu: 'actionMenu',
                            defaultValue: 'SIT'
                        }
                    }
                },
                {
                    opcode: 'artbot_dance',
                    blockType: BlockType.COMMAND,
                    text: formatMessage({id: 'artbot.dance', default: 'dançar [DANCE]'}),
                    arguments: {
                        DANCE: {
                            type: ArgumentType.STRING,
                            menu: 'danceMenu',
                            defaultValue: 'BALLET'
                        }
                    }
                },
                {
                    opcode: 'artbot_sing',
                    blockType: BlockType.COMMAND,
                    text: formatMessage({id: 'artbot.sing', default: 'cantar [SONG]'}),
                    arguments: {
                        SONG: {
                            type: ArgumentType.STRING,
                            menu: 'songMenu',
                            defaultValue: 'S_happy'
                        }
                    }
                },
                {
                    opcode: 'artbot_home',
                    blockType: BlockType.COMMAND,
                    text: formatMessage({id: 'artbot.home', default: 'posicao inicial'}),
                    arguments: {}
                },
                {
                    opcode: 'artbot_is_obstacle',
                    blockType: BlockType.BOOLEAN,
                    text: formatMessage({id: 'artbot.isObstacle', default: 'distancia [OP] [DISTANCE] cm'}),
                    arguments: {
                        OP: {
                            type: ArgumentType.STRING,
                            menu: 'compareOp',
                            defaultValue: 'LT'
                        },
                        DISTANCE: {
                            type: ArgumentType.NUMBER,
                            defaultValue: 20
                        }
                    }
                }
            ],
            menus: {
                moveDir: {
                    acceptReporters: false,
                    items: [
                        {text: uiText('frente'), value: 'FORWARD'},
                        {text: uiText('trás'), value: 'BACKWARD'}
                    ]
                },
                turnDir: {
                    acceptReporters: false,
                    items: [
                        {text: uiText('esquerda'), value: 'LEFT'},
                        {text: uiText('direita'), value: 'RIGHT'}
                    ]
                },
                actionMenu: {
                    acceptReporters: false,
                    items: [
                        {text: uiText('sentar'), value: 'SIT'},
                        {text: uiText('levantar'), value: 'STANDUP'},
                        {text: uiText('equilibrar'), value: 'BALANCE'}
                    ]
                },
                danceMenu: {
                    acceptReporters: false,
                    items: [
                        {text: 'Ballet', value: 'BALLET'},
                        {text: uiText('Moonwalker para a esquerda'), value: 'MOONWALKER_LEFT'},
                        {text: uiText('Moonwalker para a direita'), value: 'MOONWALKER_RIGHT'},
                        {text: uiText('Passo cruzado para a esquerda'), value: 'CROSSSTEP_LEFT'},
                        {text: uiText('Passo cruzado para a direita'), value: 'CROSSSTEP_RIGHT'}
                    ]
                },
                songMenu: {
                    acceptReporters: false,
                    items: [
                        {text: uiText('fofinho'), value: 'S_cuddly'},
                        {text: 'oh-ooh', value: 'S_OhOoh'},
                        {text: 'oh-ooh 2', value: 'S_OhOoh2'},
                        {text: uiText('surpresa'), value: 'S_surprise'},
                        {text: uiText('botao pressionado'), value: 'S_buttonPushed'},
                        {text: uiText('modo 1'), value: 'S_mode1'},
                        {text: uiText('modo 2'), value: 'S_mode2'},
                        {text: uiText('modo 3'), value: 'S_mode3'},
                        {text: uiText('dormindo'), value: 'S_sleeping'},
                        {text: uiText('pum 1'), value: 'S_fart1'},
                        {text: uiText('pum 2'), value: 'S_fart2'},
                        {text: uiText('pum 3'), value: 'S_fart3'},
                        {text: uiText('feliz'), value: 'S_happy'},
                        {text: uiText('feliz curto'), value: 'S_happy_short'},
                        {text: uiText('super feliz'), value: 'S_superHappy'},
                        {text: uiText('triste'), value: 'S_sad'},
                        {text: uiText('confuso'), value: 'S_confused'},
                        {text: uiText('desconectado'), value: 'S_disconnection'},
                        {text: uiText('parabens'), value: 'SONG_BIRTHDAY'}
                    ]
                },
                compareOp: {
                    acceptReporters: false,
                    items: [
                        {text: '<', value: 'LT'},
                        {text: '<=', value: 'LTE'},
                        {text: '=', value: 'EQ'},
                        {text: '>', value: 'GT'},
                        {text: '>=', value: 'GTE'}
                    ]
                }
            }
        };
    }

    // stubs
    artbot_move () {}
    artbot_turn () {}
    artbot_action () {}
    artbot_dance () {}
    artbot_sing () {}
    artbot_home () {}
    artbot_is_obstacle () { return false; }
}

export default ArtbotExtension;
