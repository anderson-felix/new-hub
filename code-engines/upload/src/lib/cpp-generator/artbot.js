/**
 * Tradução C++ dos blocos do Artbot, em cima da biblioteca Otto.h.
 *
 * Porta do gerador do hub-web (src/_base/generators/board/artbot.ts): os
 * mesmos pinos, as mesmas chamadas da Otto e as mesmas coreografias, pra um
 * projeto feito lá gerar o mesmo sketch aqui.
 *
 * A Otto.h é uma das bibliotecas já instaladas no backend de compilação (ver
 * lib/popular-libraries.js), então o `#include <Otto.h>` compila sem a pessoa
 * precisar anexar .zip nenhum.
 */
import {cppGenerator} from './core';

// Pinagem fixa do kit (Otto DIY): as pernas e os pés em 2-5, o buzzer no 13 e
// o ultrassônico em 8/9. Não são escolhidos nos blocos porque são soldados
// assim na placa do robô.
const BUZZER = 13;
const LEFT_LEG = 2;
const RIGHT_LEG = 3;
const LEFT_FOOT = 4;
const RIGHT_FOOT = 5;
const TRIGGER = 8;
const ECHO = 9;

const OTTO_INIT = [
    'delay(2000);',
    'Otto.init(LeftLeg, RightLeg, LeftFoot, RightFoot, true, Buzzer);'
].join('\n  ');

/**
 * Registra tudo que todo bloco do Artbot precisa: o include, o objeto global,
 * os #defines da pinagem e o init dentro do setup(). Como as chaves são
 * sempre as mesmas, usar dez blocos do robô não duplica nada disso.
 * @param {object} generator - o cppGenerator.
 * @returns {void}
 */
const useOtto = function (generator) {
    generator.definitions_.include_otto = '#include <Otto.h>';
    generator.definitions_.var_otto = 'Otto Otto;';
    generator.definitions_.define_left_leg = `#define LeftLeg ${LEFT_LEG}`;
    generator.definitions_.define_right_leg = `#define RightLeg ${RIGHT_LEG}`;
    generator.definitions_.define_left_foot = `#define LeftFoot ${LEFT_FOOT}`;
    generator.definitions_.define_right_foot = `#define RightFoot ${RIGHT_FOOT}`;
    generator.definitions_.define_buzzer = `#define Buzzer ${BUZZER}`;
    generator.definitions_.setup_otto_init = OTTO_INIT;
};

// --- MOVIMENTO ---

cppGenerator.forBlock.artbot_artbot_move = (block, generator) => {
    useOtto(generator);
    const steps = generator.valueToCode(block, 'STEPS', '1');
    const direction = generator.getFieldValue(block, 'DIR', 'FORWARD');
    return `Otto.walk(${steps}, 1000, ${direction === 'FORWARD' ? '1' : '-1'});\ndelay(500);\n`;
};

cppGenerator.forBlock.artbot_artbot_turn = (block, generator) => {
    useOtto(generator);
    const steps = generator.valueToCode(block, 'STEPS', '1');
    const direction = generator.getFieldValue(block, 'DIR', 'LEFT');
    return `Otto.turn(${steps}, 1000, ${direction === 'LEFT' ? '1' : '-1'});\ndelay(500);\n`;
};

cppGenerator.forBlock.artbot_artbot_home = (block, generator) => {
    useOtto(generator);
    return 'Otto.home();\n';
};

// --- AÇÕES ---

// Sentar e levantar não existem na Otto.h: são os dois servos das pernas indo
// de 0 a 90 graus em sentidos opostos, um grau por vez.
const SIT = [
    'for (int grau = 0; grau <= 90; grau++) {',
    '  Otto._moveSingle(90 - grau, 2);',
    '  Otto._moveSingle(90 + grau, 3);',
    '  delay(20);',
    '}'
].join('\n');

const STAND_UP = [
    'for (int grau = 0; grau <= 90; grau++) {',
    '  Otto._moveSingle(grau, 2);',
    '  Otto._moveSingle(180 - grau, 3);',
    '  delay(20);',
    '}'
].join('\n');

const ACTIONS = {
    SIT: SIT,
    STANDUP: STAND_UP,
    BALANCE: 'Otto.shakeLeg(2, 1500, 1);'
};

cppGenerator.forBlock.artbot_artbot_action = (block, generator) => {
    useOtto(generator);
    const action = ACTIONS[generator.getFieldValue(block, 'ACTION', 'SIT')];
    return `${action ? `${action}\n` : ''}delay(500);\n`;
};

// --- DANÇAS ---

const DANCES = {
    BALLET: 'Otto.updown(2, 1500, 20);\nOtto.swing(2, 1000, 20);',
    MOONWALKER_LEFT: 'Otto.moonwalker(3, 1000, 25, 1);',
    MOONWALKER_RIGHT: 'Otto.moonwalker(3, 1000, 25, -1);',
    CROSSSTEP_LEFT: 'Otto.crusaito(2, 1000, 20, 1);',
    CROSSSTEP_RIGHT: 'Otto.crusaito(2, 1000, 20, -1);'
};

cppGenerator.forBlock.artbot_artbot_dance = (block, generator) => {
    useOtto(generator);
    const dance = DANCES[generator.getFieldValue(block, 'DANCE', 'BALLET')];
    return `${dance ? `${dance}\n` : ''}delay(500);\n`;
};

// --- SOM ---

// "Parabéns pra você" não está entre os sons da Otto: é uma melodia tocada
// nota a nota no buzzer.
const BIRTHDAY_NOTES = [
    '#define NOTE_C4  262',
    '#define NOTE_D4  294',
    '#define NOTE_E4  330',
    '#define NOTE_F4  349',
    '#define NOTE_G4  392',
    '#define NOTE_A4  440',
    '#define NOTE_AS4 466',
    '#define NOTE_C5  523',
    '#define REST      0'
].join('\n');

const BIRTHDAY_MELODY = [
    'NOTE_C4,4, NOTE_C4,8, NOTE_D4,-4, NOTE_C4,-4, NOTE_F4,-4, NOTE_E4,-2,',
    'NOTE_C4,4, NOTE_C4,8, NOTE_D4,-4, NOTE_C4,-4, NOTE_G4,-4, NOTE_F4,-2,',
    'NOTE_C4,4, NOTE_C4,8, NOTE_C5,-4, NOTE_A4,-4, NOTE_F4,-4, NOTE_E4,-4, NOTE_D4,-4,',
    'NOTE_AS4,4, NOTE_AS4,8, NOTE_A4,-4, NOTE_F4,-4, NOTE_G4,-4, NOTE_F4,-2'
].join('\n    ');

const BIRTHDAY_SONG = [
    '{',
    `  int melody[] = {\n    ${BIRTHDAY_MELODY}\n  };`,
    '  int notes = sizeof(melody) / sizeof(melody[0]) / 2;',
    '  int wholenote = (60000 * 4) / 140;',
    '  int divider = 0, noteDuration = 0;',
    '  for (int thisNote = 0; thisNote < notes * 2; thisNote = thisNote + 2) {',
    '    divider = melody[thisNote + 1];',
    '    if (divider > 0) noteDuration = (wholenote) / divider;',
    '    else if (divider < 0) noteDuration = (wholenote) / abs(divider) * 1.5;',
    '    tone(Buzzer, melody[thisNote], noteDuration * 0.9);',
    '    delay(noteDuration);',
    '    noTone(Buzzer);',
    '  }',
    '}'
].join('\n');

cppGenerator.forBlock.artbot_artbot_sing = (block, generator) => {
    useOtto(generator);
    const song = generator.getFieldValue(block, 'SONG', 'S_happy');
    if (song === 'SONG_BIRTHDAY') {
        generator.definitions_.define_notes = BIRTHDAY_NOTES;
        return `${BIRTHDAY_SONG}\n`;
    }
    return `Otto.sing(${song});\n`;
};

// --- SENSOR ---

const OTTO_GET_DISTANCE = [
    'float otto_get_distance() {',
    '  digitalWrite(Trigger, LOW);',
    '  delayMicroseconds(2);',
    '  digitalWrite(Trigger, HIGH);',
    '  delayMicroseconds(10);',
    '  digitalWrite(Trigger, LOW);',
    '  long duration = pulseIn(Echo, HIGH);',
    '  return duration * 0.034 / 2;',
    '}'
].join('\n');

const COMPARISONS = {
    LT: '<',
    LTE: '<=',
    EQ: '==',
    GT: '>',
    GTE: '>='
};

cppGenerator.forBlock.artbot_artbot_is_obstacle = (block, generator) => {
    useOtto(generator);
    generator.definitions_.define_trig = `#define Trigger ${TRIGGER}`;
    generator.definitions_.define_echo = `#define Echo ${ECHO}`;
    // A Otto.h não expõe leitura de distância: o ultrassônico é lido na mão.
    generator.definitions_.func_otto_get_distance = OTTO_GET_DISTANCE;
    generator.definitions_.setup_ultrasonic = 'pinMode(Trigger, OUTPUT);\n  pinMode(Echo, INPUT);';
    const operator = COMPARISONS[generator.getFieldValue(block, 'OP', 'LT')] || '<';
    const distance = generator.valueToCode(block, 'DISTANCE', '15');
    return `(otto_get_distance() ${operator} ${distance})`;
};
