import { language } from './index';
import en from './en-blocks';

/** Translates a text shown on a block or in the toolbox. Falls back to the original text. */
export const tb = (text: string): string => (language === 'en' ? en[text] ?? text : text);

type BlockJson = Record<string, unknown>;

const translateArg = (arg: BlockJson): BlockJson =>
  Array.isArray(arg.options)
    ? {
        ...arg,
        // Only the label changes: the value is saved in projects and read by the generators.
        options: arg.options.map((option: unknown) =>
          Array.isArray(option) && typeof option[0] === 'string' ? [en[`${option[0]}|${option[1]}`] ?? tb(option[0]), ...option.slice(1)] : option,
        ),
      }
    : arg;

/** Translates the messages, tooltip and dropdown labels of Blockly JSON definitions. */
export const translateBlocks = <T extends object>(definitions: T[]): T[] => {
  if (language !== 'en') return definitions;
  return definitions.map((definition) =>
    Object.fromEntries(
      Object.entries(definition).map(([key, value]) => {
        if (/^(message\d+|tooltip)$/.test(key) && typeof value === 'string') return [key, tb(value)];
        if (/^args\d+$/.test(key) && Array.isArray(value)) return [key, value.map(translateArg)];
        return [key, value];
      }),
    ) as T,
  );
};
