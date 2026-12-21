/**
 * Tradução C++ das listas nativas do Scratch (data_*). Sem precedente no
 * gerador de referência do hub-web (que não chegou a implementar listas) —
 * design original para este projeto.
 *
 * Cada lista vira um array `String` de tamanho fixo + um contador de
 * comprimento; um único conjunto de funções auxiliares (list_add,
 * list_delete...) é compartilhado por todas as listas do sketch, operando
 * sobre o array/contador de cada uma. Itens são sempre `String` (em vez de
 * `float`) porque listas do Scratch guardam texto e número livremente, e
 * `String` do Arduino aceita ambos via `String(valor)`.
 */
import {cppGenerator} from './core';

const LIST_CAPACITY = 20;

const LIST_HELPERS = [
    'void list_add(String arr[], int &len, int capacity, String item) {',
    '  if (len < capacity) { arr[len] = item; len++; }',
    '}',
    'void list_delete(String arr[], int &len, int index) {',
    '  if (index < 1 || index > len) return;',
    '  for (int i = index - 1; i < len - 1; i++) arr[i] = arr[i + 1];',
    '  len--;',
    '}',
    'void list_delete_all(int &len) {',
    '  len = 0;',
    '}',
    'void list_insert(String arr[], int &len, int capacity, int index, String item) {',
    '  if (len >= capacity) return;',
    '  if (index < 1) index = 1;',
    '  if (index > len + 1) index = len + 1;',
    '  for (int i = len; i >= index; i--) arr[i] = arr[i - 1];',
    '  arr[index - 1] = item;',
    '  len++;',
    '}',
    'void list_replace(String arr[], int len, int index, String item) {',
    '  if (index < 1 || index > len) return;',
    '  arr[index - 1] = item;',
    '}',
    'String list_item(String arr[], int len, int index) {',
    '  if (index < 1 || index > len) return "";',
    '  return arr[index - 1];',
    '}',
    'int list_itemnum(String arr[], int len, String item) {',
    '  for (int i = 0; i < len; i++) if (arr[i] == item) return i + 1;',
    '  return 0;',
    '}',
    'String list_join(String arr[], int len) {',
    '  String result = "";',
    '  for (int i = 0; i < len; i++) { if (i > 0) result += " "; result += arr[i]; }',
    '  return result;',
    '}'
].join('\n');

// Nome sanitizado da lista referenciada pelo campo LIST do bloco.
const resolveListName = (block, generator) => {
    const field = block.fields && block.fields.LIST;
    const rawName = field ? field.value : 'lista';
    return generator.sanitizeName(rawName);
};

// Garante a declaração global (array + contador) e as funções auxiliares da lista.
const ensureList = (generator, listName) => {
    generator.definitions_[`var_list_${listName}`] =
        `String list_${listName}[${LIST_CAPACITY}];\nint list_${listName}_len = 0;`;
    generator.definitions_.func_list_helpers = LIST_HELPERS;
    return listName;
};

cppGenerator.forBlock.data_listcontents = (block, generator) => {
    const name = ensureList(generator, resolveListName(block, generator));
    return `list_join(list_${name}, list_${name}_len)`;
};

cppGenerator.forBlock.data_addtolist = (block, generator) => {
    const name = ensureList(generator, resolveListName(block, generator));
    const item = generator.valueToCode(block, 'ITEM', '""');
    return `list_add(list_${name}, list_${name}_len, ${LIST_CAPACITY}, String(${item}));\n`;
};

cppGenerator.forBlock.data_deleteoflist = (block, generator) => {
    const name = ensureList(generator, resolveListName(block, generator));
    const index = generator.valueToCode(block, 'INDEX', '1');
    return `list_delete(list_${name}, list_${name}_len, ${index});\n`;
};

cppGenerator.forBlock.data_deletealloflist = (block, generator) => {
    const name = ensureList(generator, resolveListName(block, generator));
    return `list_delete_all(list_${name}_len);\n`;
};

cppGenerator.forBlock.data_insertatlist = (block, generator) => {
    const name = ensureList(generator, resolveListName(block, generator));
    const index = generator.valueToCode(block, 'INDEX', '1');
    const item = generator.valueToCode(block, 'ITEM', '""');
    return `list_insert(list_${name}, list_${name}_len, ${LIST_CAPACITY}, ${index}, String(${item}));\n`;
};

cppGenerator.forBlock.data_replaceitemoflist = (block, generator) => {
    const name = ensureList(generator, resolveListName(block, generator));
    const index = generator.valueToCode(block, 'INDEX', '1');
    const item = generator.valueToCode(block, 'ITEM', '""');
    return `list_replace(list_${name}, list_${name}_len, ${index}, String(${item}));\n`;
};

cppGenerator.forBlock.data_itemoflist = (block, generator) => {
    const name = ensureList(generator, resolveListName(block, generator));
    const index = generator.valueToCode(block, 'INDEX', '1');
    return `list_item(list_${name}, list_${name}_len, ${index})`;
};

cppGenerator.forBlock.data_itemnumoflist = (block, generator) => {
    const name = ensureList(generator, resolveListName(block, generator));
    const item = generator.valueToCode(block, 'ITEM', '""');
    return `list_itemnum(list_${name}, list_${name}_len, String(${item}))`;
};

cppGenerator.forBlock.data_lengthoflist = (block, generator) => {
    const name = ensureList(generator, resolveListName(block, generator));
    return `list_${name}_len`;
};

cppGenerator.forBlock.data_listcontainsitem = (block, generator) => {
    const name = ensureList(generator, resolveListName(block, generator));
    const item = generator.valueToCode(block, 'ITEM', '""');
    return `(list_itemnum(list_${name}, list_${name}_len, String(${item})) > 0)`;
};

// Mostrar/esconder lista no palco não tem efeito no firmware gerado.
cppGenerator.forBlock.data_showlist = () => '';
cppGenerator.forBlock.data_hidelist = () => '';
