/**
 * Tradução MicroPython das listas nativas do Scratch (data_*). Bem mais
 * simples que o cpp-generator: listas do Python já são dinâmicas, então não
 * precisa de array de tamanho fixo nem de funções auxiliares para a maioria
 * das operações.
 */
import {microPythonGenerator} from './core';

const resolveListName = (block, generator) => {
    const field = block.fields && block.fields.LIST;
    const rawName = field ? field.value : 'lista';
    return generator.sanitizeName(rawName);
};

const ensureList = (generator, listName) => {
    generator.definitions_[`var_list_${listName}`] = `${listName} = []`;
    return listName;
};

microPythonGenerator.forBlock.data_listcontents = (block, generator) => {
    const name = ensureList(generator, resolveListName(block, generator));
    return `' '.join(str(item) for item in ${name})`;
};

microPythonGenerator.forBlock.data_addtolist = (block, generator) => {
    const name = ensureList(generator, resolveListName(block, generator));
    const item = generator.valueToCode(block, 'ITEM', '""');
    return `${name}.append(${item})\n`;
};

microPythonGenerator.forBlock.data_deleteoflist = (block, generator) => {
    const name = ensureList(generator, resolveListName(block, generator));
    const index = generator.valueToCode(block, 'INDEX', '1');
    return generator.pyBlock(`if 1 <= (${index}) <= len(${name})`, `${name}.pop((${index}) - 1)\n`);
};

microPythonGenerator.forBlock.data_deletealloflist = (block, generator) => {
    const name = ensureList(generator, resolveListName(block, generator));
    return `${name}.clear()\n`;
};

microPythonGenerator.forBlock.data_insertatlist = (block, generator) => {
    const name = ensureList(generator, resolveListName(block, generator));
    const index = generator.valueToCode(block, 'INDEX', '1');
    const item = generator.valueToCode(block, 'ITEM', '""');
    return `${name}.insert((${index}) - 1, ${item})\n`;
};

microPythonGenerator.forBlock.data_replaceitemoflist = (block, generator) => {
    const name = ensureList(generator, resolveListName(block, generator));
    const index = generator.valueToCode(block, 'INDEX', '1');
    const item = generator.valueToCode(block, 'ITEM', '""');
    return generator.pyBlock(`if 1 <= (${index}) <= len(${name})`, `${name}[(${index}) - 1] = ${item}\n`);
};

microPythonGenerator.forBlock.data_itemoflist = (block, generator) => {
    const name = ensureList(generator, resolveListName(block, generator));
    const index = generator.valueToCode(block, 'INDEX', '1');
    return `(${name}[(${index}) - 1] if 1 <= (${index}) <= len(${name}) else "")`;
};

microPythonGenerator.forBlock.data_itemnumoflist = (block, generator) => {
    const name = ensureList(generator, resolveListName(block, generator));
    const item = generator.valueToCode(block, 'ITEM', '""');
    return `(${name}.index(${item}) + 1 if ${item} in ${name} else 0)`;
};

microPythonGenerator.forBlock.data_lengthoflist = (block, generator) => {
    const name = ensureList(generator, resolveListName(block, generator));
    return `len(${name})`;
};

microPythonGenerator.forBlock.data_listcontainsitem = (block, generator) => {
    const name = ensureList(generator, resolveListName(block, generator));
    const item = generator.valueToCode(block, 'ITEM', '""');
    return `(${item} in ${name})`;
};

microPythonGenerator.forBlock.data_showlist = () => '';
microPythonGenerator.forBlock.data_hidelist = () => '';
