import {defineMessages} from 'react-intl';

const messages = defineMessages({
    default: {
        defaultMessage: 'Default',
        description: 'Library filter for the extensions that ship with the editor by default',
        id: 'picode.extensionTags.default'
    }
});

// "PiCode" is a brand name, so it is intentionally not translatable.
export default [
    {tag: 'scratch', intlLabel: messages.default},
    {tag: 'picode', intlLabel: 'PiCode'}
];
